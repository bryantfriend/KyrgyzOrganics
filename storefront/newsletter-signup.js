const newsletterCopy = {
    en: {
        title: 'Newsletter signup',
        intro: 'Enter your name and either a phone number or an email address. You can add both.',
        name: 'Name', phone: 'Phone number', email: 'Email address',
        interests: 'What are you interested in?', chooseMany: 'Choose one or more.',
        business: 'Business', art: 'Art', culture: 'Culture', science: 'Science', wellness: 'Wellness', 'ai-ict': 'AI & Technology',
        consent: 'I want to receive news and offers from OA Kyrgyz Organic by email.',
        phoneNote: 'Your phone number will be saved with your interests.',
        save: 'Save my interests', subscribe: 'Subscribe', sending: 'Saving…',
        received: 'Thank you. We received your request.',
        missingName: 'Enter your name.', missingContact: 'Enter a phone number or an email address.',
        invalidPhone: 'Enter a Kyrgyz phone number or include your country code.',
        invalidEmail: 'Enter a valid email address.', missingInterest: 'Choose at least one interest.',
        missingConsent: 'Confirm you would like to receive the email newsletter.',
        invalid: 'Check the details on the form and try again.',
        failed: 'We couldn’t submit your request. Please try again.',
    },
    ru: {
        title: 'Подписка на рассылку',
        intro: 'Укажите имя и номер телефона или электронную почту. Можно указать и то и другое.',
        name: 'Имя', phone: 'Номер телефона', email: 'Электронная почта',
        interests: 'Что вам интересно?', chooseMany: 'Выберите одну или несколько тем.',
        business: 'Бизнес', art: 'Искусство', culture: 'Культура', science: 'Наука', wellness: 'Здоровье и благополучие', 'ai-ict': 'ИИ и технологии',
        consent: 'Я хочу получать новости и предложения OA Kyrgyz Organic по электронной почте.',
        phoneNote: 'Мы сохраним ваш номер телефона вместе с выбранными темами.',
        save: 'Сохранить интересы', subscribe: 'Подписаться', sending: 'Сохранение…',
        received: 'Спасибо. Мы получили вашу заявку.',
        missingName: 'Укажите имя.', missingContact: 'Укажите номер телефона или электронную почту.',
        invalidPhone: 'Введите кыргызстанский номер телефона или укажите код страны.',
        invalidEmail: 'Введите действительный адрес электронной почты.', missingInterest: 'Выберите хотя бы одну тему.',
        missingConsent: 'Подтвердите, что хотите получать рассылку по электронной почте.',
        invalid: 'Проверьте данные в форме и попробуйте ещё раз.',
        failed: 'Не удалось отправить заявку. Попробуйте ещё раз.',
    },
    kg: {
        title: 'Жаңылыктарга жазылуу',
        intro: 'Атыңызды жана телефон номериңизди же электрондук почта дарегиңизди жазыңыз. Экөөнү тең көрсөтсөңүз болот.',
        name: 'Аты-жөнүңүз', phone: 'Телефон номери', email: 'Электрондук почта',
        interests: 'Сизди эмне кызыктырат?', chooseMany: 'Бир же бир нече теманы тандаңыз.',
        business: 'Бизнес', art: 'Искусство', culture: 'Маданият', science: 'Илим', wellness: 'Ден соолук', 'ai-ict': 'Жасалма интеллект жана технологиялар',
        consent: 'OA Kyrgyz Organic компаниясынын жаңылыктарын жана сунуштарын электрондук почта аркылуу алгым келет.',
        phoneNote: 'Телефон номериңизди сиз тандаган темалар менен бирге сактайбыз.',
        save: 'Кызыкчылыктарымды сактоо', subscribe: 'Жазылуу', sending: 'Сакталууда…',
        received: 'Рахмат. Өтүнүчүңүздү алдык.',
        missingName: 'Атыңызды жазыңыз.', missingContact: 'Телефон номериңизди же электрондук почта дарегиңизди жазыңыз.',
        invalidPhone: 'Кыргызстандын телефон номерин жазыңыз же өлкө кодун кошуңуз.',
        invalidEmail: 'Электрондук почта дарегин туура жазыңыз.', missingInterest: 'Жок дегенде бир теманы тандаңыз.',
        missingConsent: 'Жаңылыктарды электрондук почта аркылуу алууга макул экениңизди ырастаңыз.',
        invalid: 'Формадагы маалыматтарды текшерип, кайра аракет кылыңыз.',
        failed: 'Өтүнүчүңүз жөнөтүлгөн жок. Кайра аракет кылыңыз.',
    },
};

export function savedStorefrontLanguage() {
    try {
        const saved = localStorage.getItem('site_lang');
        return Object.hasOwn(newsletterCopy, saved) ? saved : null;
    } catch {
        return null;
    }
}

export async function chooseNewsletterLanguage(dialog, force = false) {
    const saved = savedStorefrontLanguage();
    if (saved && !force) return saved;
    if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'newsletterLanguage';
        dialog.className = 'newsletter-language';
        dialog.setAttribute('aria-labelledby', 'newsletterLanguageTitle');
        document.body.append(dialog);
    }
    if (!dialog.querySelector('form')) {
        dialog.innerHTML = `
            <h2 id="newsletterLanguageTitle" lang="ru">Выберите язык</h2>
            <p><span lang="ky">Тил тандаңыз</span> · <span lang="en">Choose a language</span></p>
            <form method="dialog">
                <button type="submit" value="ru" lang="ru">Русский</button>
                <button type="submit" value="kg" lang="ky">Кыргызча</button>
                <button type="submit" value="en" lang="en">English</button>
            </form>`;
    }
    dialog.returnValue = '';
    const closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
    dialog.showModal();
    await closed;
    const selected = dialog.returnValue;
    if (!Object.hasOwn(newsletterCopy, selected)) return saved || 'ru';
    try {
        localStorage.setItem('site_lang', selected);
    } catch { /* The selection still applies to this visit when storage is unavailable. */ }
    return selected;
}

export function setupNewsletterSignup(form, siteLanguage, subscribe) {
    let language;
    let copy;
    const { fields, name, email, phone, emailConsent } = form.elements;
    const interests = Array.from(form.querySelectorAll('input[name="interests"]'));
    const consentLabel = emailConsent.closest('label');
    const phoneNote = form.querySelector('.newsletter-phone-note');
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');

    function updateContactOptions() {
        const hasEmail = Boolean(email.value.trim());
        consentLabel.hidden = !hasEmail;
        emailConsent.required = hasEmail;
        emailConsent.disabled = !hasEmail;
        if (!hasEmail) emailConsent.checked = false;
        phoneNote.hidden = !phone.value.trim();
        button.textContent = fields.disabled ? copy.sending : hasEmail ? copy.subscribe : copy.save;
    }

    function setLanguage(value) {
        language = Object.hasOwn(newsletterCopy, value) ? value : 'ru';
        copy = newsletterCopy[language];
        form.lang = language === 'kg' ? 'ky' : language;
        form.querySelectorAll('[data-copy]').forEach(element => {
            element.textContent = copy[element.dataset.copy];
        });
        status.textContent = '';
        updateContactOptions();
    }

    form.addEventListener('input', () => {
        for (const control of [name, phone, email, interests[0], emailConsent]) control.setCustomValidity('');
        status.textContent = '';
        updateContactOptions();
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (fields.disabled) return;
        updateContactOptions();
        const payload = {
            formVersion: 2,
            name: name.value.trim(), phone: phone.value.trim(), email: email.value.trim(),
            interests: interests.filter(input => input.checked).map(input => input.value),
            emailConsent: emailConsent.checked, language,
        };
        const compactPhone = payload.phone.replace(/[\s()-]/g, '');
        name.setCustomValidity(payload.name ? '' : copy.missingName);
        phone.setCustomValidity(!payload.phone && !payload.email ? copy.missingContact :
            payload.phone && !/^(?:\+[1-9]\d{7,14}|(?:996|0)?[1-9]\d{8})$/.test(compactPhone) ? copy.invalidPhone : '');
        email.setCustomValidity(payload.email && (email.validity.typeMismatch || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) ? copy.invalidEmail : '');
        interests[0].setCustomValidity(payload.interests.length ? '' : copy.missingInterest);
        emailConsent.setCustomValidity(payload.email && !payload.emailConsent ? copy.missingConsent : '');
        if (!form.reportValidity()) return;

        fields.disabled = true;
        status.textContent = '';
        button.textContent = copy.sending;
        try {
            await subscribe(payload);
            form.reset();
            status.textContent = copy.received;
        } catch (error) {
            status.textContent = error.code === 'functions/invalid-argument' ? copy.invalid : copy.failed;
        } finally {
            fields.disabled = false;
            updateContactOptions();
        }
    });
    setLanguage(siteLanguage);
    form.hidden = false;
    return setLanguage;
}
