// Run with FIRESTORE_EMULATOR_HOST set to a local Firestore emulator using firestore.rules.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const requireFromFunctions = createRequire(require.resolve('../functions/package.json'));
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host || '', /^(?:localhost|127\.0\.0\.1):\d+$/, 'Use a local Firestore emulator');
const admin = requireFromFunctions('firebase-admin');
const functions = requireFromFunctions('firebase-functions');
const projectId = 'demo-newsletter';
const app = admin.initializeApp({ projectId }, 'newsletter-tests');
const db = app.firestore();
const api = require('../functions/newsletter')({ db, functions, admin });
const collectionPath = 'stores/kyrgyz-organics/newsletterSubscribers';
const subscribers = db.collection(collectionPath);
const documentsUrl = `http://${host}/v1/projects/${projectId}/databases/(default)/documents`;
const staff = { uid: 'owner', token: { role: 'admin', companyId: 'kyrgyz-organics', permissionPreset: 'owner' } };
const email = 'reader@example.com';
const id = createHash('sha256').update(email).digest('hex');
const signup = data => api.subscribeNewsletter.run({ data: { email, emailConsent: true, ...data } });
const list = (auth = staff, data = {}) => api.listNewsletterSubscribers.run({ auth, data });
const unsubscribe = (auth = staff, subscriberId = id) =>
    api.unsubscribeNewsletterSubscriber.run({ auth, data: { id: subscriberId } });

before(async () => {
    const clear = await fetch(`http://${host}/emulator/v1/projects/${projectId}/databases/(default)/documents`, { method: 'DELETE' });
    assert.ok(clear.ok);
    await db.doc('users/owner').set({ companyId: 'kyrgyz-organics', role: 'admin', permissionPreset: 'owner' });
});
after(() => app.delete());

test('signup validates newsletter consent, email, phone and language', async () => {
    for (const data of [
        { emailConsent: false }, { emailConsent: 'true' }, { email: 'oops' }, { email: 'a'.repeat(255) + '@x.test' },
        { phone: '----' }, { phone: 'not a number' }, { phone: 123 }, { language: 'unsupported' }
    ]) {
        await assert.rejects(signup(data), { code: 'invalid-argument' });
    }
    assert.equal((await subscribers.get()).size, 0);
});

test('simultaneous and repeated signups preserve consent details and a recorded opt-out', async () => {
    const requests = await Promise.all([
        signup({ email: ' Reader@Example.COM ', phone: '0700 123 456', language: 'ru' }),
        signup({ email, phone: '+996 (700) 123-456', language: 'ru' })
    ]);
    assert.deepEqual(requests, [{ ok: true }, { ok: true }]);
    assert.equal((await subscribers.get()).size, 1);
    const before = (await subscribers.doc(id).get()).data();
    assert.equal(before.email, email);
    assert.equal(before.phone, '+996700123456');
    assert.equal(before.consentVersion, 1);
    assert.match(before.consentText, /по электронной почте/);
    assert.equal(before.status, 'subscribed');
    assert.equal(before.emailConsent, true);
    await signup({ phone: '+14155555555' });
    assert.deepEqual((await subscribers.doc(id).get()).data(), before);
    await unsubscribe();
    const stopped = (await subscribers.doc(id).get()).data();
    assert.equal(stopped.status, 'unsubscribed');
    assert.equal(stopped.emailConsent, false);
    assert.equal(stopped.unsubscribedBy, staff.uid);
    assert.ok(stopped.unsubscribedAt);
    await Promise.all([signup({}), unsubscribe()]);
    assert.deepEqual((await subscribers.doc(id).get()).data(), stopped);
});

test('staff permissions cover store, effective role, and suspension, and reject conflicting token claims', async () => {
    for (const [uid, profile] of Object.entries({
        wrongStore: { role: 'admin', companyId: 'other' },
        missingStore: { role: 'marketing' },
        fulfillment: { role: 'admin', companyId: 'kyrgyz-organics', permissionPreset: 'orders' },
        shopper: { role: 'customer', companyId: 'kyrgyz-organics', permissionPreset: 'marketing' },
        suspended: { role: 'superadmin', status: 'suspended' }
    })) {
        await db.doc('users/' + uid).set(profile);
        const token = uid === 'suspended' ? { role: 'superadmin' } : staff.token;
        await assert.rejects(list({ uid, token }), { code: 'permission-denied' });
        await assert.rejects(unsubscribe({ uid, token }), { code: 'permission-denied' });
    }
    for (const method of [list, unsubscribe]) {
        await assert.rejects(method(null), { code: 'unauthenticated' });
        await assert.rejects(method({ uid: 'missing', token: staff.token }), { code: 'permission-denied' });
        for (const token of [
            {}, { role: 'admin' }, { companyId: 'kyrgyz-organics' }, { companyId: 'other', role: 'admin' },
            { ...staff.token, permissionPreset: 'products' }, { role: 'superadmin' }
        ]) await assert.rejects(method({ ...staff, token }), { code: 'permission-denied' });
    }
    await db.doc('users/platform').set({ role: 'super_admin', companyId: 'other' });
    await db.doc('users/marketing').set({ role: 'admin', permissionPreset: 'marketing', companyId: 'kyrgyz-organics' });
    assert.equal((await list({ uid: 'platform', token: { role: 'superadmin' } })).subscribers.length, 1);
    assert.equal((await list({ uid: 'marketing', token: { ...staff.token, permissionPreset: 'marketing' } })).subscribers.length, 1);
    await assert.rejects(list(staff, { cursor: 'invalid' }), { code: 'invalid-argument' });
    await assert.rejects(unsubscribe(staff, 'bad/id'), { code: 'invalid-argument' });
});

test('the admin list pages all records exactly once and reports consent status and ISO dates', async () => {
    const batch = db.batch();
    for (let index = 0; index < 100; index++) {
        const address = 'page' + index + '@example.com';
        const cursor = createHash('sha256').update(address).digest('hex');
        batch.create(subscribers.doc(cursor), {
            email: address, phone: '', language: 'en', status: 'subscribed', emailConsent: true,
            subscribedAt: admin.firestore.FieldValue.serverTimestamp()
        });
    }
    await batch.commit();
    const first = await list();
    assert.equal(first.subscribers.length, 100);
    assert.equal(first.nextCursor, first.subscribers.at(-1).id);
    const second = await list(staff, { cursor: first.nextCursor });
    assert.equal(second.subscribers.length, 1);
    assert.equal(second.nextCursor, null);
    const rows = [...first.subscribers, ...second.subscribers];
    assert.equal(new Set(rows.map(row => row.id)).size, 101);
    const stopped = rows.find(row => row.id === id);
    assert.deepEqual(Object.keys(stopped).sort(), ['email', 'id', 'interests', 'language', 'name', 'phone', 'status', 'subscribedAt']);
    assert.equal(stopped.name, '');
    assert.deepEqual(stopped.interests, []);
    assert.equal(stopped.status, 'unsubscribed');
    assert.equal(stopped.subscribedAt, new Date(stopped.subscribedAt).toISOString());
});

test('public Firestore clients cannot read, list, or write subscriber records directly', async () => {
    const path = documentsUrl + '/' + collectionPath;
    assert.equal((await fetch(path)).status, 403);
    assert.equal((await fetch(path + '/' + id)).status, 403);
    const write = await fetch(path + '/' + id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { status: { stringValue: 'subscribed' } } })
    });
    assert.equal(write.status, 403);
});

test('interest form requires a name, valid interests, a contact channel and the matching email preference', async () => {
    const valid = { formVersion: 2, name: 'Aida', interests: ['art', 'culture'] };
    for (const fields of [
        { name: '' }, { name: 'n'.repeat(101) }, { interests: [] }, { interests: null },
        { interests: ['business', 'unknown'] }, { email: '', phone: '' }, { email: 123 },
        { emailConsent: false }, { email: '', phone: '0700123456', emailConsent: true },
        { formVersion: 3 }
    ]) {
        await assert.rejects(signup({ ...valid, ...fields }), { code: 'invalid-argument' });
    }
});

test('phone-only submissions and newsletter signups capture language and interests with independent consent', async () => {
    const preferences = {
        formVersion: 2, name: '  Айзада  ', language: 'ky',
        interests: ['ai-ict', 'wellness', 'science', 'culture', 'art', 'business']
    };
    const phoneData = { ...preferences, phone: '0701 234 567', email: '', emailConsent: false };
    const combined = { ...preferences, email: 'combined@example.com', phone: '+996701234567', emailConsent: true };
    await Promise.all([signup(phoneData), signup({ ...phoneData, phone: '+996 (701) 234-567' }), signup(combined)]);
    const phoneId = createHash('sha256').update('phone:+996701234567').digest('hex');
    const phoneRecord = (await subscribers.doc(phoneId).get()).data();
    assert.equal(phoneRecord.name, 'Айзада');
    assert.deepEqual(phoneRecord.interests, ['business', 'art', 'culture', 'science', 'wellness', 'ai-ict']);
    assert.equal(phoneRecord.language, 'kg');
    assert.equal(phoneRecord.status, 'contact-only');
    assert.equal(phoneRecord.emailConsent, false);
    assert.equal(phoneRecord.consentText, undefined);
    assert.equal((await subscribers.where('phone', '==', '+996701234567').get()).size, 2);

    // An anonymous resubmission cannot rewrite the original respondent's preferences or opt-out.
    await signup({ ...phoneData, name: 'Another visitor', interests: ['business'] });
    await unsubscribe(staff, phoneId);
    assert.deepEqual((await subscribers.doc(phoneId).get()).data(), phoneRecord);
    await signup({ ...preferences, email, phone: '+996701234567' });
    assert.equal((await subscribers.doc(id).get()).data().status, 'unsubscribed');
    assert.equal((await subscribers.doc(id).get()).data().name, undefined);

    const all = [];
    let cursor;
    do {
        const page = await list(staff, cursor ? { cursor } : {});
        all.push(...page.subscribers);
        cursor = page.nextCursor;
    } while (cursor);
    const contact = all.find(row => row.id === phoneId);
    assert.equal(contact.status, 'contact-only');
    assert.equal(contact.email, '');
    assert.deepEqual(contact.interests, phoneRecord.interests);
    const newsletterContact = all.find(row => row.email === combined.email);
    assert.equal(newsletterContact.status, 'subscribed');
    assert.equal(newsletterContact.name, 'Айзада');
    assert.deepEqual(newsletterContact.interests, phoneRecord.interests);
});
