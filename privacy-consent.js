/* Shared, fail-closed consent for optional first-party analytics. */
(function () {
    'use strict';
    if (window.OakoPrivacy) return;
    const KEY = 'oako_privacy_choice_v1';
    const VERSION = 1;
    const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
    let memoryChoice = null;
    let banner;
    let returnFocus;

    function readChoice() {
        let value = memoryChoice;
        try { value = JSON.parse(localStorage.getItem(KEY)) || memoryChoice; } catch (_) { /* Storage may be disabled. */ }
        if (!value || value.version !== VERSION || typeof value.analytics !== 'boolean' ||
            !Number.isFinite(value.savedAt) || value.savedAt > Date.now() || Date.now() - value.savedAt >= MAX_AGE) return null;
        return value;
    }

    function clearAnalyticsStorage() {
        for (const name of ['localStorage', 'sessionStorage']) {
            for (const key of ['oako_storefront_session', 'pmun_sid', 'product_external_link_session_id',
                'qr_analytics_session_id', 'product_link_hub_public_events_v1']) {
                try { window[name].removeItem(key); } catch (_) { /* Keep shopping available without storage. */ }
            }
        }
    }

    function hasAnalyticsConsent() {
        const allowed = readChoice()?.analytics === true;
        if (!allowed) clearAnalyticsStorage();
        return allowed;
    }

    function setChoice(analytics) {
        memoryChoice = { version: VERSION, analytics: analytics === true, savedAt: Date.now() };
        try { localStorage.setItem(KEY, JSON.stringify(memoryChoice)); } catch (_) { /* Choice lasts for this page only. */ }
        if (!analytics) clearAnalyticsStorage();
        if (banner) banner.hidden = true;
        window.dispatchEvent(new CustomEvent('oako:privacy-change', { detail: { analytics: analytics === true } }));
        if (returnFocus?.isConnected) returnFocus.focus();
    }

    const copy = {
        en: ['Your privacy choices', 'We use browser storage for your cart, language and sign-in. With your permission, we also measure page visits and product-link clicks. Optional analytics stays off until you accept.', 'Accept analytics', 'Reject analytics', 'Privacy policy', 'Cookies & browser storage', 'Privacy settings'],
        ru: ['Настройки конфиденциальности', 'Мы используем хранилище браузера для корзины, языка и входа. С вашего разрешения мы также учитываем посещения страниц и нажатия на ссылки товаров. Необязательная аналитика отключена до вашего согласия.', 'Разрешить аналитику', 'Отклонить аналитику', 'Политика конфиденциальности', 'Cookies и хранилище браузера', 'Настройки конфиденциальности'],
        kg: ['Купуялык жөндөөлөрү', 'Себет, тил жана аккаунтка кирүү үчүн браузердин сактагычын колдонобуз. Уруксатыңыз менен барактарга кирүүлөрдү жана товар шилтемелерин басууларды да эсептейбиз. Макулдук бергенге чейин кошумча аналитика өчүк болот.', 'Аналитикага уруксат берүү', 'Аналитикадан баш тартуу', 'Купуялык саясаты', 'Cookies жана браузердин сактагычы', 'Купуялык жөндөөлөрү']
    };

    function language() {
        let lang = document.documentElement.lang || 'en';
        try { lang = localStorage.getItem('site_lang') || lang; } catch (_) {}
        return copy[lang] ? lang : 'en';
    }

    function openSettings() {
        if (!banner) return;
        returnFocus = document.activeElement;
        banner.hidden = false;
        banner.querySelector('button').focus();
    }

    function mount() {
        const words = copy[language()];
        const links = `<a href="/privacy-policy.html">${words[4]}</a><a href="/cookies-policy.html">${words[5]}</a>`;
        const footer = document.createElement('nav');
        footer.className = 'oako-privacy-links';
        footer.setAttribute('aria-label', 'Privacy');
        footer.innerHTML = `${links}<button type="button">${words[6]}</button>`;
        footer.querySelector('button').addEventListener('click', openSettings);
        (document.querySelector('footer') || document.body).appendChild(footer);

        banner = document.createElement('section');
        banner.className = 'oako-consent';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-labelledby', 'oako-consent-title');
        banner.innerHTML = `<h2 id="oako-consent-title">${words[0]}</h2><p>${words[1]}</p><div class="oako-consent-actions"><button type="button" data-choice="accept">${words[2]}</button><button type="button" data-choice="reject">${words[3]}</button></div><div class="oako-consent-links">${links}</div>`;
        banner.querySelector('[data-choice="accept"]').addEventListener('click', () => setChoice(true));
        banner.querySelector('[data-choice="reject"]').addEventListener('click', () => setChoice(false));
        banner.hidden = readChoice() !== null;
        document.body.appendChild(banner);
        document.querySelectorAll('[data-privacy-settings]').forEach(button => button.addEventListener('click', openSettings));
    }

    window.OakoPrivacy = Object.freeze({ hasAnalyticsConsent, openSettings });
    window.addEventListener('storage', event => {
        if (event.key !== KEY && event.key !== null) return;
        memoryChoice = null;
        hasAnalyticsConsent();
        if (banner) banner.hidden = readChoice() !== null;
    });
    hasAnalyticsConsent();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
})();
