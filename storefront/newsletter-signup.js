const newsletterCopy = {
    en: {
        title: 'Newsletter signup',
        intro: 'Enter your name and either a phone number or an email address. You can add both.',
        name: 'Name', phone: 'Phone number', email: 'Email address',
        countryCode: 'Country calling code', otherCountry: 'Other country', phoneExample: 'Example: {number}',
        interests: 'What are you interested in?', chooseMany: 'Choose one or more.',
        mobileInterests: 'Choose your interests', mobileTitle: 'Your details',
        next: 'Continue', back: 'Back', selected: 'Selected interests', removeInterest: 'Remove {interest}',
        business: 'Business', art: 'Art', culture: 'Culture', science: 'Science', wellness: 'Wellness', 'ai-ict': 'AI & Technology',
        consent: 'I want to receive news and offers from OA Kyrgyz Organic by email.',
        phoneNote: 'Your phone number will be saved with your interests.',
        save: 'Save my interests', subscribe: 'Subscribe', sending: 'Saving…',
        received: 'Thank you! Your form was submitted.',
        missingName: 'Enter your name.', missingContact: 'Enter a phone number or an email address.',
        invalidPhone: 'Enter a phone number like the example.',
        invalidEmail: 'Enter a valid email address.', missingInterest: 'Choose at least one interest.',
        missingConsent: 'Confirm you would like to receive the email newsletter.',
        invalid: 'Check the details on the form and try again.',
        failed: 'We couldn’t submit your request. Please try again.',
    },
    ru: {
        title: 'Подписка на рассылку',
        intro: 'Укажите имя и номер телефона или электронную почту. Можно указать и то и другое.',
        name: 'Имя', phone: 'Номер телефона', email: 'Электронная почта',
        countryCode: 'Телефонный код страны', otherCountry: 'Другая страна', phoneExample: 'Пример: {number}',
        interests: 'Что вам интересно?', chooseMany: 'Выберите одну или несколько тем.',
        mobileInterests: 'Выберите интересы', mobileTitle: 'Ваши данные',
        next: 'Далее', back: 'Назад', selected: 'Выбранные интересы', removeInterest: 'Убрать тему «{interest}»',
        business: 'Бизнес', art: 'Искусство', culture: 'Культура', science: 'Наука', wellness: 'Здоровье и благополучие', 'ai-ict': 'ИИ и технологии',
        consent: 'Я хочу получать новости и предложения OA Kyrgyz Organic по электронной почте.',
        phoneNote: 'Мы сохраним ваш номер телефона вместе с выбранными темами.',
        save: 'Сохранить интересы', subscribe: 'Подписаться', sending: 'Сохранение…',
        received: 'Спасибо! Ваша форма отправлена.',
        missingName: 'Укажите имя.', missingContact: 'Укажите номер телефона или электронную почту.',
        invalidPhone: 'Введите номер телефона по примеру.',
        invalidEmail: 'Введите действительный адрес электронной почты.', missingInterest: 'Выберите хотя бы одну тему.',
        missingConsent: 'Подтвердите, что хотите получать рассылку по электронной почте.',
        invalid: 'Проверьте данные в форме и попробуйте ещё раз.',
        failed: 'Не удалось отправить заявку. Попробуйте ещё раз.',
    },
    kg: {
        title: 'Жаңылыктарга жазылуу',
        intro: 'Атыңызды жана телефон номериңизди же электрондук почта дарегиңизди жазыңыз. Экөөнү тең көрсөтсөңүз болот.',
        name: 'Аты-жөнүңүз', phone: 'Телефон номери', email: 'Электрондук почта',
        countryCode: 'Өлкөнүн телефон коду', otherCountry: 'Башка өлкө', phoneExample: 'Мисалы: {number}',
        interests: 'Сизди эмне кызыктырат?', chooseMany: 'Бир же бир нече теманы тандаңыз.',
        mobileInterests: 'Кызыккан темаларыңызды тандаңыз', mobileTitle: 'Маалыматтарыңыз',
        next: 'Улантуу', back: 'Артка', selected: 'Тандалган темалар', removeInterest: '«{interest}» темасын алып салуу',
        business: 'Бизнес', art: 'Искусство', culture: 'Маданият', science: 'Илим', wellness: 'Ден соолук', 'ai-ict': 'Жасалма интеллект жана технологиялар',
        consent: 'OA Kyrgyz Organic компаниясынын жаңылыктарын жана сунуштарын электрондук почта аркылуу алгым келет.',
        phoneNote: 'Телефон номериңизди сиз тандаган темалар менен бирге сактайбыз.',
        save: 'Кызыкчылыктарымды сактоо', subscribe: 'Жазылуу', sending: 'Сакталууда…',
        received: 'Рахмат! Формаңыз жөнөтүлдү.',
        missingName: 'Атыңызды жазыңыз.', missingContact: 'Телефон номериңизди же электрондук почта дарегиңизди жазыңыз.',
        invalidPhone: 'Телефон номериңизди мисалдагыдай жазыңыз.',
        invalidEmail: 'Электрондук почта дарегин туура жазыңыз.', missingInterest: 'Жок дегенде бир теманы тандаңыз.',
        missingConsent: 'Жаңылыктарды электрондук почта аркылуу алууга макул экениңизди ырастаңыз.',
        invalid: 'Формадагы маалыматтарды текшерип, кайра аракет кылыңыз.',
        failed: 'Өтүнүчүңүз жөнөтүлгөн жок. Кайра аракет кылыңыз.',
    },
};

const phoneCountries = {
    KG: ['+996', '700 123 456'],
    KZ: ['+7', '701 123 4567'],
    UZ: ['+998', '90 123 45 67'],
    TJ: ['+992', '918 12 34 56'],
    TM: ['+993', '65 12 34 56'],
    RU: ['+7', '912 345 6789'],
    CN: ['+86', '131 2345 6789'],
    TR: ['+90', '532 123 45 67'],
    DE: ['+49', '151 23456789'],
    GB: ['+44', '7700 900123'],
    US: ['+1', '202 555 0143'],
    CA: ['+1', '416 555 0143'],
};

function normalizeNewsletterPhone(value, country) {
    const digits = value.replace(/[\s().-]/g, '');
    if (digits.startsWith('+') || !country) return digits;
    const [prefix] = phoneCountries[country];
    if (country === 'KG' && /^996[1-9]\d{8}$/.test(digits)) return '+' + digits;
    return prefix + digits.replace(/^0+/, '');
}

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
    const { fields, name, email, phone, phoneCountry, emailConsent } = form.elements;
    const interests = Array.from(form.querySelectorAll('input[name="interests"]'));
    const consentLabel = emailConsent.closest('label');
    const phoneNote = form.querySelector('.newsletter-phone-note');
    const phoneExample = form.querySelector('#newsletterPhoneExample');
    const phonePrefix = form.querySelector('[data-phone-prefix]');
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');
    const topicsPanel = form.querySelector('[data-panel="interests"]');
    const detailsPanel = form.querySelector('[data-panel="details"]');
    const topicsTitle = form.querySelector('#newsletterInterestsTitle');
    const detailsTitle = form.querySelector('#newsletterTitle');
    const next = form.querySelector('[data-next]');
    const back = form.querySelector('[data-back]');
    const summary = form.querySelector('[data-summary]');
    const chips = form.querySelector('[data-chips]');
    const narrow = window.matchMedia('(max-width: 700px)');
    let mobileStep = 'interests';
    let submitted = false;

    function renderPhoneCountries() {
        const selected = phoneCountry.value || 'KG';
        const regions = new Intl.DisplayNames(language === 'kg' ? 'ky' : language, { type: 'region' });
        const options = Object.entries(phoneCountries).map(([country, [prefix]]) =>
            new Option(prefix + ' · ' + regions.of(country), country));
        phoneCountry.replaceChildren(...options, new Option(copy.otherCountry, 'other'));
        phoneCountry.value = selected;
        phoneCountry.setAttribute('aria-label', copy.countryCode);
    }

    function showConfirmation(focus = false) {
        fields.hidden = true;
        form.dataset.step = 'submitted';
        form.setAttribute('aria-labelledby', status.id);
        status.textContent = copy.received;
        if (focus) status.focus();
    }

    function selectedInterests() {
        return interests.filter(input => input.checked);
    }

    function renderChips() {
        chips.replaceChildren();
        for (const input of selectedInterests()) {
            const chip = document.createElement('button');
            const label = copy[input.value];
            chip.type = 'button';
            chip.dataset.interest = input.value;
            chip.setAttribute('aria-label', copy.removeInterest.replace('{interest}', label));
            const cross = document.createElement('span');
            cross.setAttribute('aria-hidden', 'true');
            cross.textContent = '×';
            chip.append(label, cross);
            chips.append(chip);
        }
    }

    function showPanels(focusHeading = false) {
        if (submitted) return;
        if (mobileStep === 'details' && !selectedInterests().length) mobileStep = 'interests';
        const step = narrow.matches ? mobileStep : 'all';
        const focused = form.contains(document.activeElement) ? document.activeElement : null;
        form.dataset.step = step;
        topicsPanel.hidden = step === 'details';
        detailsPanel.hidden = step === 'interests';
        next.hidden = step !== 'interests';
        back.hidden = summary.hidden = step !== 'details';
        button.hidden = step === 'interests';
        topicsTitle.textContent = narrow.matches ? copy.mobileInterests : copy.interests;
        detailsTitle.textContent = narrow.matches ? copy.mobileTitle : copy.title;
        const heading = step === 'interests' ? topicsTitle : detailsTitle;
        form.setAttribute('aria-labelledby', heading.id);
        if (!summary.hidden) renderChips();
        if (focusHeading || focused?.closest('[hidden]')) heading.focus();
    }

    function validateInterests() {
        const valid = selectedInterests().length > 0;
        interests[0].setCustomValidity(valid ? '' : copy.missingInterest);
        if (!valid) {
            if (topicsPanel.hidden) {
                mobileStep = 'interests';
                showPanels(true);
            }
            interests[0].reportValidity();
        }
        return valid;
    }

    function goToDetails() {
        if (!validateInterests()) return;
        status.textContent = '';
        mobileStep = 'details';
        showPanels(true);
    }

    next.addEventListener('click', goToDetails);
    back.addEventListener('click', () => {
        status.textContent = '';
        mobileStep = 'interests';
        showPanels(true);
    });
    chips.addEventListener('click', event => {
        const chip = event.target.closest('button[data-interest]');
        if (!chip || fields.disabled) return;
        const index = Array.from(chips.children).indexOf(chip);
        interests.find(input => input.value === chip.dataset.interest).checked = false;
        status.textContent = '';
        if (selectedInterests().length) {
            renderChips();
            (chips.children[index] || chips.lastElementChild).focus();
        } else {
            mobileStep = 'interests';
            showPanels(true);
            status.textContent = copy.missingInterest;
        }
    });
    narrow.addEventListener('change', () => showPanels());

    function updateContactOptions() {
        const [prefix, example] = phoneCountries[phoneCountry.value] || ['+', '+33 6 12 34 56 78'];
        phonePrefix.textContent = prefix;
        phone.placeholder = example;
        phoneExample.textContent = copy.phoneExample.replace('{number}', example);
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
        if (submitted) {
            showConfirmation();
            return;
        }
        renderPhoneCountries();
        status.textContent = '';
        for (const control of [name, phone, email, interests[0], emailConsent]) control.setCustomValidity('');
        updateContactOptions();
        showPanels();
    }

    form.addEventListener('input', () => {
        for (const control of [name, phone, email, interests[0], emailConsent]) control.setCustomValidity('');
        status.textContent = '';
        updateContactOptions();
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (fields.disabled || submitted) return;
        if (narrow.matches && mobileStep === 'interests') {
            goToDetails();
            return;
        }
        if (!validateInterests()) return;
        updateContactOptions();
        const rawPhone = phone.value.trim();
        const normalizedPhone = rawPhone && normalizeNewsletterPhone(rawPhone,
            phoneCountry.value === 'other' ? '' : phoneCountry.value);
        const payload = {
            formVersion: 2,
            name: name.value.trim(), phone: normalizedPhone, email: email.value.trim(),
            interests: selectedInterests().map(input => input.value),
            emailConsent: emailConsent.checked, language,
        };
        const validPhone = /^\+[1-9]\d{7,14}$/.test(normalizedPhone) &&
            (!normalizedPhone.startsWith('+996') || /^\+996[1-9]\d{8}$/.test(normalizedPhone));
        name.setCustomValidity(payload.name ? '' : copy.missingName);
        phone.setCustomValidity(!rawPhone && !payload.email ? copy.missingContact :
            rawPhone && !validPhone ? copy.invalidPhone : '');
        email.setCustomValidity(payload.email && (email.validity.typeMismatch || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) ? copy.invalidEmail : '');
        emailConsent.setCustomValidity(payload.email && !payload.emailConsent ? copy.missingConsent : '');
        if (!form.reportValidity()) return;

        fields.disabled = true;
        status.textContent = '';
        button.textContent = copy.sending;
        try {
            await subscribe(payload);
            form.reset();
            submitted = true;
            showConfirmation(true);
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
