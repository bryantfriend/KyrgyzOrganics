import { BaseTab } from './BaseTab.js';
import { functions, httpsCallable } from '../../firebase-config.js';
import { COMPANY_ID } from '../../company-config.js';

const storeRoles = new Set(['admin', 'owner', 'manager', 'marketing']);
const platformRoles = new Set(['superadmin', 'super_admin']);
const languages = { en: 'English', ru: 'Русский', kg: 'Кыргызча', ky: 'Кыргызча' };
const interestLabels = { business: 'Business', art: 'Art', culture: 'Culture', science: 'Science', wellness: 'Wellness', 'ai-ict': 'AI & Technology' };

function roleName(value) {
  return String(value || '').trim().toLowerCase();
}

function newsletterAccess(identity) {
  const role = roleName(identity?.role);
  const preset = roleName(identity?.permissionPreset || identity?.staffRole || role);
  if (platformRoles.has(role) && platformRoles.has(preset)) return 'platform';
  if (identity?.companyId === COMPANY_ID && storeRoles.has(role) && storeRoles.has(preset)) return 'store';
  return null;
}

export function canManageNewsletter(profile, claims) {
  if (!profile || profile.active === false || (profile.status ? profile.status !== 'active' : profile.suspendedAt)) return false;
  const access = newsletterAccess(claims);
  return !!access && newsletterAccess(profile) === access;
}

function downloadEmails(emails) {
  const rows = ['Email'];
  for (const email of emails) {
    rows.push('"' + email.replace(/"/g, '""') + '"');
  }
  const url = URL.createObjectURL(new Blob([rows.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kyrgyz-organics-newsletter-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export class NewsletterTab extends BaseTab {
  constructor() {
    super('newsletter');
    this.rows = document.getElementById('newsletterRows');
    this.table = document.getElementById('newsletterTable');
    this.status = document.getElementById('newsletterStatus');
    this.manual = document.getElementById('newsletterManual');
    this.manualSummary = document.getElementById('newsletterManualSummary');
    this.manualEmails = document.getElementById('newsletterManualEmails');
    this.refreshButton = document.getElementById('newsletterRefresh');
    this.moreButton = document.getElementById('newsletterMore');
    this.exportButton = document.getElementById('newsletterExport');
    this.subscribers = new Map();
    this.cursor = null;
    this.busy = false;
  }

  init() {
    this.refreshButton.addEventListener('click', () => this.load());
    this.moreButton.addEventListener('click', () => this.load(this.cursor));
    this.exportButton.addEventListener('click', () => this.exportEmails());
    this.rows.addEventListener('click', event => {
      const button = event.target.closest('button[data-subscriber-id]');
      if (button) this.optOut(button.dataset.subscriberId);
    });
    return this.load();
  }

  onShow() { return this.load(); }

  onHide() {
    this.busy = false;
    this.clearList();
    this.clearManualEmails();
    this.status.textContent = '';
    this.updateControls();
  }

  clearList() {
    this.subscribers.clear();
    this.cursor = null;
    this.rows.replaceChildren();
    this.table.hidden = true;
  }

  clearManualEmails() {
    this.manual.hidden = true;
    this.manual.open = false;
    this.manualEmails.replaceChildren();
  }

  updateControls() {
    this.refreshButton.disabled = this.busy;
    this.exportButton.disabled = this.busy || this.subscribers.size === 0;
    this.moreButton.hidden = !this.cursor;
    this.moreButton.disabled = this.busy;
    this.rows.querySelectorAll('button').forEach(button => { button.disabled = this.busy; });
  }

  async run(progress, operation) {
    if (this.busy || !this.isActive) return;
    const token = this.getActivityToken();
    this.busy = true;
    this.updateControls();
    this.clearManualEmails();
    this.status.textContent = progress;
    try {
      await operation(token);
    } catch (error) {
      if (!this.isActivityCurrent(token)) return;
      if (['functions/permission-denied', 'functions/unauthenticated'].includes(error.code)) this.clearList();
      this.status.textContent = error.message || 'The request failed. Please try again.';
    } finally {
      if (this.isActivityCurrent(token)) {
        this.busy = false;
        this.updateControls();
      }
    }
  }

  async page(cursor) {
    const list = httpsCallable(functions, 'listNewsletterSubscribers');
    const { data } = await list(cursor ? { cursor } : {});
    return data;
  }

  load(cursor = null) {
    return this.run('Loading subscribers…', async token => {
      const page = await this.page(cursor);
      if (!this.isActivityCurrent(token)) return;
      if (!cursor) this.subscribers.clear();
      for (const subscriber of page.subscribers) this.subscribers.set(subscriber.id, subscriber);
      this.cursor = page.nextCursor;
      this.renderRows();
      const count = this.subscribers.size;
      this.status.textContent = count ? count + (count === 1 ? ' contact shown.' : ' contacts shown.') : 'No newsletter signups yet.';
    });
  }

  renderRows() {
    const fragment = document.createDocumentFragment();
    for (const subscriber of this.subscribers.values()) {
      const row = document.createElement('tr');
      const subscribed = subscriber.status === 'subscribed';
      const date = subscriber.subscribedAt && new Date(subscriber.subscribedAt);
      const emailStatus = subscriber.email ? (subscribed ? 'Subscribed' : 'Unsubscribed') : 'Phone only';
      const interests = (subscriber.interests || []).map(id => interestLabels[id]).filter(Boolean).join(', ');
      for (const value of [subscriber.name || '—', subscriber.email || '—', subscriber.phone || '—', interests || '—', emailStatus,
        date && Number.isFinite(date.getTime()) ? date.toLocaleDateString() : '—', languages[subscriber.language] || '—']) {
        row.insertCell().textContent = value;
      }
      const action = row.insertCell();
      if (subscribed) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn-secondary';
        button.textContent = 'Unsubscribe';
        button.setAttribute('aria-label', 'Unsubscribe ' + subscriber.email);
        button.dataset.subscriberId = subscriber.id;
        action.append(button);
      }
      fragment.append(row);
    }
    this.rows.replaceChildren(fragment);
    this.table.hidden = !this.subscribers.size;
  }

  optOut(id) {
    const subscriber = this.subscribers.get(id);
    if (this.busy || subscriber?.status !== 'subscribed') return;
    if (!window.confirm('Unsubscribe ' + subscriber.email + ' from the newsletter? Future exports will exclude this address.')) return;
    return this.run('Updating subscription…', async token => {
      await httpsCallable(functions, 'unsubscribeNewsletterSubscriber')({ id });
      if (!this.isActivityCurrent(token)) return;
      subscriber.status = 'unsubscribed';
      this.renderRows();
      this.status.textContent = subscriber.email + ' has been unsubscribed.';
    });
  }

  exportEmails() {
    return this.run('Preparing the mailing list…', async token => {
      const emails = new Set();
      const manualEmails = new Set();
      let cursor = null;
      do {
        const page = await this.page(cursor);
        if (!this.isActivityCurrent(token)) return;
        for (const subscriber of page.subscribers) {
          const email = subscriber.email?.trim().toLowerCase();
          if (subscriber.status !== 'subscribed' || !email) continue;
          if (/^[=+@\-\t\r\n]/.test(email)) manualEmails.add(email);
          else emails.add(email);
        }
        cursor = page.nextCursor;
      } while (cursor);
      if (manualEmails.size) {
        for (const email of manualEmails) {
          const item = document.createElement('li');
          item.textContent = email;
          this.manualEmails.append(item);
        }
        this.manualSummary.textContent = manualEmails.size + (manualEmails.size === 1 ? ' address requires' : ' addresses require') + ' manual entry';
        this.manual.hidden = false;
      }
      if (!emails.size && manualEmails.size) {
        this.status.textContent = 'All subscribed addresses require manual entry.';
        return;
      }
      if (!emails.size) {
        this.status.textContent = 'There are no subscribed email addresses to export.';
        return;
      }
      downloadEmails(emails);
      this.status.textContent = emails.size + (emails.size === 1 ? ' subscribed email exported.' : ' subscribed emails exported.');
    });
  }
}
