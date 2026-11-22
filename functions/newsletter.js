'use strict';

const { createHash } = require('node:crypto');

const COMPANY_ID = 'kyrgyz-organics';
const PAGE_SIZE = 100;
const ID_PATTERN = /^[a-f0-9]{64}$/;
const STORE_ROLES = new Set(['admin', 'manager', 'owner', 'marketing']);
const PLATFORM_ROLES = new Set(['super_admin', 'superadmin']);
const INTERESTS = ['business', 'art', 'culture', 'science', 'wellness', 'ai-ict'];
const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const CONSENT_NOTICE = new Map([
    ['en', 'I want to receive news and offers from OA Kyrgyz Organic by email.'],
    ['ru', 'Я хочу получать новости и предложения OA Kyrgyz Organic по электронной почте.'],
    ['kg', 'OA Kyrgyz Organic компаниясынын жаңылыктарын жана сунуштарын электрондук почта аркылуу алгым келет.']
]);

module.exports = function createNewsletterFunctions({ db, functions, admin }) {
    // Firestore's default-deny rule keeps contact details accessible only via these callables.
    const subscribers = db.collection(`stores/${COMPANY_ID}/newsletterSubscribers`);
    const { HttpsError, onCall } = functions.https;
    const { FieldValue, FieldPath } = admin.firestore;

    function normalizeSignup(data) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new HttpsError('invalid-argument', 'Enter your contact details.');
        }
        // Existing storefront tabs can continue submitting the original email-only form.
        const hasPreferences = 'formVersion' in data || 'name' in data || 'interests' in data;
        if ('formVersion' in data && data.formVersion !== 2) {
            throw new HttpsError('invalid-argument', 'Unsupported signup form version.');
        }
        if (data.email != null && typeof data.email !== 'string') {
            throw new HttpsError('invalid-argument', 'Enter a valid email address.');
        }
        const email = (data.email || '').trim().toLowerCase();
        if (email && (email.length > 254 || !EMAIL_PATTERN.test(email) || email.indexOf('@') > 64)) {
            throw new HttpsError('invalid-argument', 'Enter a valid email address.');
        }
        if (data.phone != null && (typeof data.phone !== 'string' || data.phone.length > 40)) {
            throw new HttpsError('invalid-argument', 'Enter a valid phone number.');
        }
        const rawPhone = (data.phone || '').trim();
        let phone = rawPhone.replace(/[\s()-]/g, '');
        if (/^0[1-9]\d{8}$/.test(phone)) phone = '+996' + phone.slice(1);
        else if (/^[1-9]\d{8}$/.test(phone)) phone = '+996' + phone;
        else if (/^996[1-9]\d{8}$/.test(phone)) phone = '+' + phone;
        if (rawPhone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
            throw new HttpsError('invalid-argument', 'Enter a Kyrgyz number or include your country code.');
        }
        if (!email && (!hasPreferences || !phone)) {
            throw new HttpsError('invalid-argument', 'Enter an email address or phone number.');
        }
        const emailConsent = data.emailConsent === true;
        if (email ? !emailConsent : (data.emailConsent != null && data.emailConsent !== false)) {
            throw new HttpsError('invalid-argument', 'Email newsletter consent requires an email address and an explicit opt-in.');
        }
        const language = data.language === 'ky' ? 'kg' : data.language ?? 'en';
        if (!CONSENT_NOTICE.has(language)) {
            throw new HttpsError('invalid-argument', 'Unsupported newsletter language.');
        }
        const contact = { email, phone, language, emailConsent };
        if (!hasPreferences) return contact;
        const name = typeof data.name === 'string' ? data.name.trim() : '';
        if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)) {
            throw new HttpsError('invalid-argument', 'Enter a name of up to 100 characters.');
        }
        if (!Array.isArray(data.interests) || !data.interests.length || data.interests.length > INTERESTS.length ||
            !data.interests.every(interest => INTERESTS.includes(interest))) {
            throw new HttpsError('invalid-argument', 'Choose one or more of the listed interests.');
        }
        return { ...contact, formVersion: 2, name, interests: INTERESTS.filter(interest => data.interests.includes(interest)) };
    }

    function newsletterAccess(identity) {
        const role = String(identity?.role || '').trim().toLowerCase();
        const preset = String(identity?.permissionPreset || identity?.staffRole || role).trim().toLowerCase();
        if (PLATFORM_ROLES.has(role) && PLATFORM_ROLES.has(preset)) return 'platform';
        if (identity?.companyId === COMPANY_ID && STORE_ROLES.has(role) && STORE_ROLES.has(preset)) return 'store';
        return null;
    }

    async function requireNewsletterStaff(request) {
        const uid = request.auth?.uid;
        if (!uid) throw new HttpsError('unauthenticated', 'Sign in to manage the newsletter.');
        // Other store admins can edit legacy staff profiles. Signed Auth claims establish
        // the maximum access; the current profile can revoke it immediately.
        const access = newsletterAccess(request.auth.token);
        const denied = () => new HttpsError('permission-denied', 'Newsletter staff access is required.');
        if (!access) throw denied();
        const profile = (await db.doc(`users/${uid}`).get()).data();
        if (newsletterAccess(profile) !== access || profile.active === false ||
            (profile.status ? profile.status !== 'active' : profile.suspendedAt)) {
            throw denied();
        }
        return uid;
    }

    const subscribeNewsletter = onCall(async request => {
        const contact = normalizeSignup(request.data);
        // Email IDs stay compatible with existing records and opt-outs. A shared phone
        // number is never evidence that someone owns a previously supplied email.
        const identity = contact.email || 'phone:' + contact.phone;
        const id = createHash('sha256').update(identity).digest('hex');
        const ref = subscribers.doc(id);
        await db.runTransaction(async transaction => {
            // A retry or another person submitting this address must never overwrite its original
            // details or reverse an opt-out. Return the same acknowledgement in all three cases.
            if ((await transaction.get(ref)).exists) return;
            transaction.create(ref, {
                ...contact,
                status: contact.emailConsent ? 'subscribed' : 'contact-only',
                ...(contact.emailConsent ? { consentVersion: 1, consentText: CONSENT_NOTICE.get(contact.language) } : {}),
                subscribedAt: FieldValue.serverTimestamp()
            });
        });
        return { ok: true };
    });

    const listNewsletterSubscribers = onCall(async request => {
        await requireNewsletterStaff(request);
        let query = subscribers.orderBy(FieldPath.documentId());
        const cursor = request.data?.cursor;
        if (cursor != null) {
            if (typeof cursor !== 'string' || !ID_PATTERN.test(cursor)) {
                throw new HttpsError('invalid-argument', 'Invalid subscriber list cursor.');
            }
            query = query.startAfter(cursor);
        }
        const snapshot = await query.limit(PAGE_SIZE + 1).get();
        const page = snapshot.docs.slice(0, PAGE_SIZE).map(doc => {
            const { email, phone, status, emailConsent, subscribedAt, language, name, interests } = doc.data();
            return {
                id: doc.id, email: email || '', phone: phone || '', language, name: name || '',
                interests: Array.isArray(interests) ? INTERESTS.filter(interest => interests.includes(interest)) : [],
                status: !email ? 'contact-only' : status === 'subscribed' && emailConsent === true ? 'subscribed' : 'unsubscribed',
                subscribedAt: subscribedAt.toDate().toISOString()
            };
        });
        return {
            subscribers: page,
            nextCursor: snapshot.size > PAGE_SIZE ? page[page.length - 1].id : null
        };
    });

    const unsubscribeNewsletterSubscriber = onCall(async request => {
        const actor = await requireNewsletterStaff(request);
        const id = request.data?.id;
        if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
            throw new HttpsError('invalid-argument', 'Invalid subscriber.');
        }
        const ref = subscribers.doc(id);
        await db.runTransaction(async transaction => {
            const snapshot = await transaction.get(ref);
            if (!snapshot.exists) throw new HttpsError('not-found', 'Subscriber was not found.');
            if (!snapshot.data().email || snapshot.data().status === 'unsubscribed') return;
            transaction.update(ref, {
                status: 'unsubscribed',
                emailConsent: false,
                unsubscribedAt: FieldValue.serverTimestamp(),
                unsubscribedBy: actor
            });
        });
        return { ok: true };
    });

    return { subscribeNewsletter, listNewsletterSubscribers, unsubscribeNewsletterSubscriber };
};
