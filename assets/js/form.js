/* =============================================================
   Отправка форм через Web3Forms
   -------------------------------------------------------------
   НАСТРОЙКА (один шаг):
   1. Откройте https://web3forms.com — введите sales@rabitsa.ru
   2. На почту придёт Access Key — вставьте его в строку ниже.
   3. Готово: заявки будут приходить на sales@rabitsa.ru.

   Пока ключ не вставлен, форма показывает подсказку и предлагает
   позвонить — никакие данные никуда не уходят.
   ============================================================= */

const WEB3FORMS_ACCESS_KEY = '';

/* ----------------------------------------------------------------------- */

(function () {
  'use strict';

  const forms = document.querySelectorAll('form[data-form]');
  if (!forms.length) return;

  const PHONE_RE = /^[\d\s+()\-]{6,20}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  forms.forEach((form) => {
    const msg = form.querySelector('.form-msg');
    const submit = form.querySelector('[type="submit"]');

    const showMsg = (text, kind) => {
      if (!msg) return;
      msg.textContent = text;
      msg.className = 'form-msg is-shown form-msg--' + kind;
      msg.setAttribute('role', kind === 'err' ? 'alert' : 'status');
      msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };

    const clearErrors = () => {
      form.querySelectorAll('.field-error').forEach((e) => e.remove());
      form.querySelectorAll('[aria-invalid]').forEach((i) =>
        i.removeAttribute('aria-invalid')
      );
    };

    const setError = (input, text) => {
      input.setAttribute('aria-invalid', 'true');
      const span = document.createElement('span');
      span.className = 'field-error';
      span.textContent = text;
      input.insertAdjacentElement('afterend', span);
    };

    const validate = () => {
      clearErrors();
      let ok = true;
      let first = null;

      const name = form.querySelector('[name="name"]');
      const phone = form.querySelector('[name="phone"]');
      const email = form.querySelector('[name="email"]');
      const consent = form.querySelector('[name="consent"]');

      if (name && !name.value.trim()) {
        setError(name, 'Укажите, как к вам обращаться');
        first = first || name;
        ok = false;
      }

      if (phone) {
        const v = phone.value.trim();
        if (!v) {
          setError(phone, 'Укажите телефон для связи');
          first = first || phone;
          ok = false;
        } else if (!PHONE_RE.test(v)) {
          setError(phone, 'Проверьте номер телефона');
          first = first || phone;
          ok = false;
        }
      }

      if (email && email.value.trim() && !EMAIL_RE.test(email.value.trim())) {
        setError(email, 'Проверьте адрес электронной почты');
        first = first || email;
        ok = false;
      }

      if (consent && !consent.checked) {
        setError(consent, 'Требуется согласие на обработку данных');
        first = first || consent;
        ok = false;
      }

      if (first) first.focus();
      return ok;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!validate()) return;

      if (!WEB3FORMS_ACCESS_KEY) {
        showMsg(
          'Форма ещё не подключена к почте: не указан Access Key в файле assets/js/form.js. ' +
            'Позвоните нам — +7 (495) 787-11-70 — или напишите на sales@rabitsa.ru.',
          'err'
        );
        return;
      }

      const data = new FormData(form);
      data.append('access_key', WEB3FORMS_ACCESS_KEY);
      data.append('from_name', 'Сайт rabitsa.ru');
      data.append(
        'subject',
        form.dataset.subject || 'Новая заявка с сайта rabitsa.ru'
      );

      submit.setAttribute('aria-busy', 'true');
      const original = submit.textContent;
      submit.textContent = 'Отправляем…';

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body: data
        });
        const json = await res.json();

        if (json.success) {
          form.reset();
          clearErrors();
          showMsg(
            'Спасибо! Заявка отправлена — менеджер свяжется с вами в рабочее время ' +
              '(пн–пт, 9:00–18:00, перерыв 12:30–13:30).',
            'ok'
          );
        } else {
          showMsg(
            'Не удалось отправить заявку. Позвоните нам: +7 (495) 787-11-70.',
            'err'
          );
        }
      } catch (err) {
        showMsg(
          'Нет связи с сервером. Проверьте интернет или позвоните: +7 (495) 787-11-70.',
          'err'
        );
      } finally {
        submit.removeAttribute('aria-busy');
        submit.textContent = original;
      }
    });
  });
})();
