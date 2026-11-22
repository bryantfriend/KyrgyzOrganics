const newsletterCopy = {
    en: {
        title: 'Email newsletter',
        email: 'Email address',
        phone: 'Phone number (optional)',
        consent: 'I want to receive news and offers from OA Kyrgyz Organic by email.',
        subscribe: 'Subscribe',
        sending: 'Sending…',
        received: 'Thank you. We received your request.',
        invalid: 'Please check your email address and phone number, then try again.',
        failed: 'We couldn’t submit your request. Please try again.',
    },
    ru: {
        title: 'Рассылка по электронной почте',
        email: 'Электронная почта',
        phone: 'Телефон (необязательно)',
        consent: 'Я хочу получать новости и предложения OA Kyrgyz Organic по электронной почте.',
        subscribe: 'Подписаться',
        sending: 'Отправка…',
        received: 'Спасибо. Мы получили вашу заявку.',
        invalid: 'Проверьте адрес электронной почты и номер телефона и попробуйте ещё раз.',
        failed: 'Не удалось отправить заявку. Попробуйте ещё раз.',
    },
    kg: {
        title: 'Электрондук почта аркылуу жаңылыктар',
        email: 'Электрондук почта',
        phone: 'Телефон номери (милдеттүү эмес)',
        consent: 'OA Kyrgyz Organic компаниясынын жаңылыктарын жана сунуштарын электрондук почта аркылуу алгым келет.',
        subscribe: 'Жазылуу',
        sending: 'Жөнөтүлүүдө…',
        received: 'Рахмат. Өтүнүчүңүздү алдык.',
        invalid: 'Электрондук почта дарегиңизди жана телефон номериңизди текшерип, кайра аракет кылыңыз.',
        failed: 'Өтүнүчүңүз жөнөтүлгөн жок. Кайра аракет кылыңыз.',
    },
};

export function setupNewsletterSignup(form, siteLanguage, subscribe) {
    const language = Object.hasOwn(newsletterCopy, siteLanguage) ? siteLanguage : 'ru';
    const copy = newsletterCopy[language];
    const fields = form.elements.fields;
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');

    form.lang = language === 'kg' ? 'ky' : language;
    form.querySelectorAll('[data-copy]').forEach(element => {
        element.textContent = copy[element.dataset.copy];
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (fields.disabled || !form.reportValidity()) return;
        const payload = {
            email: form.elements.email.value.trim(),
            phone: form.elements.phone.value.trim(),
            emailConsent: form.elements.emailConsent.checked,
            language,
        };
        fields.disabled = true;
        button.textContent = copy.sending;
        status.textContent = '';
        try {
            await subscribe(payload);
            form.reset();
            status.textContent = copy.received;
        } catch (error) {
            status.textContent = error.code === 'functions/invalid-argument' ? copy.invalid : copy.failed;
        } finally {
            fields.disabled = false;
            button.textContent = copy.subscribe;
        }
    });
    form.hidden = false;
}
