import { functions, httpsCallable } from '/firebase-config.js';
import { chooseNewsletterLanguage, setupNewsletterSignup } from '/storefront/newsletter-signup.js?v=5';

const languages = {
    en: { label: 'English', change: 'Change language', title: 'Newsletter signup' },
    ru: { label: 'Русский', change: 'Изменить язык', title: 'Подписка на рассылку' },
    kg: { label: 'Кыргызча', change: 'Тилди өзгөртүү', title: 'Жаңылыктарга жазылуу' },
};

const form = document.getElementById('newsletter');
const dialog = document.getElementById('newsletterLanguage');
const languageButton = document.getElementById('signupLanguage');
const initialLanguage = await chooseNewsletterLanguage(dialog);
const setFormLanguage = setupNewsletterSignup(form, initialLanguage, httpsCallable(functions, 'subscribeNewsletter'));

function renderLanguage(language) {
    const copy = languages[language];
    document.documentElement.lang = language === 'kg' ? 'ky' : language;
    document.title = 'OA Kyrgyz Organic · ' + copy.title;
    languageButton.textContent = copy.label;
    languageButton.setAttribute('aria-label', copy.change);
    setFormLanguage(language);
}

renderLanguage(initialLanguage);
languageButton.hidden = false;
languageButton.addEventListener('click', async () => {
    renderLanguage(await chooseNewsletterLanguage(dialog, true));
    languageButton.focus();
});
