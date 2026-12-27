import { canManageSaael } from '../../../../../storefront/brands/saael/permissions.js';
export function authorizeSaaelSettings(intent) {
 var identity = intent.context.identity;
 var allowed = identity && identity.uid === intent.actor.id && canManageSaael(identity);
 return { ok: Boolean(allowed), errors: allowed ? [] : ['Sign in with an authorized admin account.'], intent: intent };
}
