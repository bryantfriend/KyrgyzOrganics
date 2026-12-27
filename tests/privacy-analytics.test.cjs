const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

// Execute the real tracking entry points without loading Firebase or making network requests.
function loadFunction(file, name, globals) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const start = source.search(new RegExp(`(?:async )?function ${name}\\(`));
  assert.ok(start >= 0, `${name} exists`);
  const end = source.indexOf('\n}', start) + 2;
  return vm.runInNewContext(`(${source.slice(start, end)})`, globals);
}

for (const [file, name, args] of [
  ['home.js', 'trackStoreEvent', ['page_view']],
  ['collection-page.js', 'trackCollectionEvent', ['collection_view']],
  ['prime-mun/script.js', 'logEvent', ['page_view']],
  ['product-external-links.service.js', 'trackProductExternalLinkClickIntent', [{}]],
  ['product-external-links.service.js', 'processProductExternalLinkClick', [{ context: {} }]]
]) {
  test(`${name}: no storage, pipeline or network access without consent`, async () => {
    for (const window of [{}, { OakoPrivacy: { hasAnalyticsConsent: () => false } }]) {
      const forbidden = () => { throw new Error('Tracking reached a side effect without consent'); };
      const fn = loadFunction(file, name, {
        window, Promise, console: { warn: forbidden, error: forbidden },
        addDoc: forbidden, collection: forbidden, getSessionId: forbidden,
        getStorefrontSessionId: forbidden, getCollectionSessionId: forbidden,
        runProductExternalLinkIntent: forbidden
      });
      await fn(...args);
    }
  });
}

test('QR tracking does not create identifiers or send requests when consent is unavailable', async () => {
  const window = { QR_ANALYTICS_CONFIG: { projectId: 'test', apiKey: 'test' } };
  const forbidden = () => { throw new Error('Optional tracking side effect'); };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'url-converter/analytics.js'), 'utf8'), {
    window, Promise, fetch: forbidden, sessionStorage: { getItem: forbidden, setItem: forbidden }
  });
  assert.equal(await window.QRAnalytics.trackClick({ linkId: 'test' }), false);
});
