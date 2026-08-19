/* =============================================================
   Калькулятор стоимости сетки
   Считает по официальному прайс-листу от 07.08.2026
   ============================================================= */

(function () {
  'use strict';

  const root = document.getElementById('calc');
  if (!root || typeof PRICE_SHEETS === 'undefined') return;

  const el = (id) => root.querySelector('#' + id);

  const fType = el('calc-type');
  const f1 = el('calc-f1');
  const f2 = el('calc-f2');
  const f3 = el('calc-f3');
  const f4 = el('calc-f4');
  const fQty = el('calc-qty');

  const l1 = el('calc-l1');
  const l2 = el('calc-l2');
  const l3 = el('calc-l3');
  const l4 = el('calc-l4');

  const out = el('calc-out');

  const uniq = (arr) => arr.filter((v, i) => arr.indexOf(v) === i);

  const fmt = (v, max) =>
    v.toLocaleString('ru-RU', { maximumFractionDigits: max === undefined ? 2 : max });

  function fill(select, options, placeholder) {
    select.innerHTML =
      (placeholder ? `<option value="">${placeholder}</option>` : '') +
      options
        .map((o) =>
          typeof o === 'object'
            ? `<option value="${o.value}">${o.label}</option>`
            : `<option value="${o}">${o}</option>`
        )
        .join('');
    select.disabled = options.length === 0;
  }

  function setVisible(field, visible, labelText) {
    const wrap = field.closest('.field');
    if (wrap) wrap.hidden = !visible;
    if (visible && labelText) {
      const lbl = wrap.querySelector('label');
      if (lbl) lbl.textContent = labelText;
    }
  }

  /* ------------------------------------------------------ Режим: карты */

  function sheetsMode() {
    const wires = uniq(PRICE_SHEETS.rows.map((r) => r.wire));

    setVisible(f1, true, 'Проволока');
    setVisible(f2, true, 'Размер ячейки, мм');
    setVisible(f3, true, 'Исполнение');
    setVisible(f4, true, 'Размер карты, мм');
    l1.textContent = 'шт';

    fill(f1, wires, 'Выберите');
    fill(f2, [], 'Сначала выберите проволоку');
    fill(f3, [], '—');
    fill(f4, [], '—');

    f1.onchange = () => {
      const cells = uniq(
        PRICE_SHEETS.rows.filter((r) => r.wire === f1.value).map((r) => r.cell)
      );
      fill(f2, cells, 'Выберите');
      fill(f3, [], '—');
      fill(f4, [], '—');
      calc();
    };

    f2.onchange = () => {
      const stds = PRICE_SHEETS.rows
        .filter((r) => r.wire === f1.value && r.cell === f2.value)
        .map((r) => ({
          value: r.std,
          label:
            r.std === 'общ'
              ? `${fmt(r.price)} ₽/м²`
              : `${r.std} — ${fmt(r.price)} ₽/м²`
        }));
      fill(f3, stds, stds.length > 1 ? 'Выберите' : '');
      if (stds.length === 1) f3.value = stds[0].value;
      f3.onchange();
    };

    f3.onchange = () => {
      const row = currentSheetRow();
      if (!row) {
        fill(f4, [], '—');
        calc();
        return;
      }
      fill(
        f4,
        row.sizes.map((s) => ({
          value: s.join('x'),
          label: `${s[0]} × ${s[1]} мм — ${fmt((s[0] * s[1]) / 1e6, 3)} м²`
        })),
        'Выберите'
      );
      calc();
    };

    f4.onchange = calc;
  }

  function currentSheetRow() {
    return PRICE_SHEETS.rows.find(
      (r) => r.wire === f1.value && r.cell === f2.value && r.std === f3.value
    );
  }

  /* ---------------------------------------------------- Режим: рабица */

  function rabitsaMode() {
    setVisible(f1, true, 'Покрытие');
    setVisible(f2, true, 'Размер ячейки, мм');
    setVisible(f3, true, 'Ø проволоки, мм');
    setVisible(f4, true, 'Ширина рулона (длина 10 м)');
    l1.textContent = 'рулонов';

    fill(
      f1,
      PRICE_RABITSA.groups.map((g) => ({ value: g.coating, label: g.name })),
      'Выберите'
    );
    fill(f2, [], '—');
    fill(f3, [], '—');
    fill(f4, [], '—');

    const groupRows = () => {
      const g = PRICE_RABITSA.groups.find((x) => x.coating === f1.value);
      return g ? g.rows : [];
    };

    f1.onchange = () => {
      fill(f2, uniq(groupRows().map((r) => r.cell)), 'Выберите');
      fill(f3, [], '—');
      fill(f4, [], '—');
      calc();
    };

    f2.onchange = () => {
      const wires = uniq(
        groupRows()
          .filter((r) => r.cell === f2.value)
          .map((r) => r.wire)
      );
      fill(
        f3,
        wires.map((w) => ({ value: w, label: String(w).replace('.', ',') })),
        'Выберите'
      );
      fill(f4, [], '—');
      calc();
    };

    f3.onchange = () => {
      const rows = groupRows().filter(
        (r) => r.cell === f2.value && String(r.wire) === f3.value
      );
      fill(
        f4,
        rows.map((r) => ({
          value: String(r.width),
          label: `${String(r.width).replace('.', ',')} × ${r.len} м — ${fmt(
            r.width * r.len
          )} м²`
        })),
        'Выберите'
      );
      calc();
    };

    f4.onchange = calc;
  }

  function currentRabitsaRow() {
    const g = PRICE_RABITSA.groups.find((x) => x.coating === f1.value);
    if (!g) return null;
    return g.rows.find(
      (r) =>
        r.cell === f2.value &&
        String(r.wire) === f3.value &&
        String(r.width) === f4.value
    );
  }

  /* -------------------------------------------------- Режим: рулонная */

  function rollMode() {
    setVisible(f1, true, 'Тип покрытия');
    setVisible(f2, true, 'Ø проволоки, мм');
    setVisible(f3, true, 'Размер ячейки, мм');
    setVisible(f4, true, 'Размер рулона, м');
    l1.textContent = 'рулонов';

    fill(
      f1,
      PRICE_ROLL.groups.map((g, i) => ({ value: String(i), label: g.name })),
      'Выберите'
    );
    fill(f2, [], '—');
    fill(f3, [], '—');
    fill(f4, [], '—');

    const groupRows = () => {
      const g = PRICE_ROLL.groups[parseInt(f1.value, 10)];
      return g ? g.rows : [];
    };

    f1.onchange = () => {
      const wires = uniq(groupRows().map((r) => r.wire));
      fill(
        f2,
        wires.map((w) => ({ value: w, label: 'Ø ' + String(w).replace('.', ',') })),
        'Выберите'
      );
      fill(f3, [], '—');
      fill(f4, [], '—');
      calc();
    };

    f2.onchange = () => {
      const cells = uniq(
        groupRows()
          .filter((r) => String(r.wire) === f2.value)
          .map((r) => r.cell)
      );
      fill(f3, cells, 'Выберите');
      fill(f4, [], '—');
      calc();
    };

    f3.onchange = () => {
      const rows = groupRows().filter(
        (r) => String(r.wire) === f2.value && r.cell === f3.value
      );
      fill(
        f4,
        rows.map((r, i) => ({
          value: String(i),
          label: `${String(r.width).replace('.', ',')} × ${r.len} м — ${fmt(
            r.area
          )} м²`
        })),
        'Выберите'
      );
      calc();
    };

    f4.onchange = calc;
  }

  function currentRollRow() {
    const rows = (PRICE_ROLL.groups[parseInt(f1.value, 10)] || { rows: [] }).rows.filter(
      (r) => String(r.wire) === f2.value && r.cell === f3.value
    );
    return rows[parseInt(f4.value, 10)];
  }

  /* --------------------------------------------------------- Подсчёт */

  function renderEmpty(msg) {
    out.innerHTML = `<p class="calc__empty">${msg}</p>`;
  }

  function renderAsk(row) {
    out.innerHTML =
      '<div class="calc__result">' +
      '<div class="calc__total">' +
      '<dt>Цена</dt>' +
      '<dd style="font-size:26px;color:#fff">Уточняйте</dd>' +
      '</div>' +
      '<p class="calc__hint">На эту позицию цена в прайс-листе от ' +
      PRICE_META.date +
      ' не указана' +
      (row && row.stock === 'нет' ? ', позиция отмечена как «нет в наличии»' : '') +
      '. Позвоните +7 (495) 787-11-70 — менеджер рассчитает стоимость.</p>' +
      '</div>';
  }

  function renderResult(lines, total, hint) {
    out.innerHTML =
      '<div class="calc__result">' +
      '<dl class="calc__lines">' +
      lines
        .map(
          (l) =>
            `<div class="calc__line"><dt>${l[0]}</dt><dd>${l[1]}</dd></div>`
        )
        .join('') +
      '</dl>' +
      '<dl class="calc__total">' +
      '<dt>Итого с НДС</dt>' +
      `<dd>${fmt(total)} ₽</dd>` +
      '</dl>' +
      `<p class="calc__hint">${hint}</p>` +
      '</div>';
  }

  function calc() {
    const qty = Math.max(1, parseInt(fQty.value, 10) || 0);
    const type = fType.value;

    if (type === 'sheets') {
      const row = currentSheetRow();
      if (!row || !f4.value) {
        renderEmpty('Выберите параметры сетки — расчёт появится здесь.');
        return;
      }

      const [w, l] = f4.value.split('x').map(Number);
      const areaOne = (w * l) / 1e6;
      const areaAll = areaOne * qty;
      const total = areaAll * row.price;

      renderResult(
        [
          ['Площадь одной карты', `${fmt(areaOne, 3)} м²`],
          ['Количество', `${qty} шт`],
          ['Общая площадь', `${fmt(areaAll, 3)} м²`],
          ['Цена', `${fmt(row.price)} ₽/м²`]
        ],
        total,
        `Сетка сварная ${row.cell} мм из проволоки ${row.wire}, карта ${w}×${l} мм. Цена по прайс-листу от ${PRICE_META.date}. Скидка от объёма — уточняйте у менеджера.`
      );
      return;
    }

    if (type === 'rabitsa') {
      const row = currentRabitsaRow();
      if (!row) {
        renderEmpty('Выберите параметры сетки — расчёт появится здесь.');
        return;
      }

      const areaOne = row.width * row.len;
      const areaAll = areaOne * qty;
      const total = row.roll * qty;

      renderResult(
        [
          ['Площадь рулона', `${fmt(areaOne)} м²`],
          ['Количество', `${qty} рул.`],
          ['Общая площадь', `${fmt(areaAll)} м²`],
          ['Цена', `${fmt(row.m2)} ₽/м²`],
          ['Цена рулона', `${fmt(row.roll)} ₽`]
        ],
        total,
        `Сетка «Рабица» ${row.cell} мм, проволока Ø ${String(row.wire).replace('.', ',')} мм, рулон ${String(row.width).replace('.', ',')}×${row.len} м. ГОСТ 5336-80. Цена по прайс-листу от ${PRICE_META.date}.`
      );
      return;
    }

    // рулонная сварная
    const row = currentRollRow();
    if (!row) {
      renderEmpty('Выберите параметры сетки — расчёт появится здесь.');
      return;
    }

    if (row.m2 === null || row.roll === null) {
      renderAsk(row);
      return;
    }

    const areaAll = row.area * qty;
    const total = row.roll * qty;

    renderResult(
      [
        ['Площадь рулона', `${fmt(row.area)} м²`],
        ['Количество', `${qty} рул.`],
        ['Общая площадь', `${fmt(areaAll)} м²`],
        ['Цена', `${fmt(row.m2)} ₽/м²`],
        ['Цена рулона', `${fmt(row.roll)} ₽`]
      ],
      total,
      `Сетка сварная рулонная ${row.cell} мм, проволока Ø ${String(row.wire).replace('.', ',')} мм, рулон ${String(row.width).replace('.', ',')}×${row.len} м.${row.stock === 'нет' ? ' Внимание: позиция отмечена «нет в наличии».' : ''} Цена по прайс-листу от ${PRICE_META.date}.`
    );
  }

  /* ------------------------------------------------------ Инициализация */

  function switchMode() {
    if (fType.value === 'sheets') sheetsMode();
    else if (fType.value === 'rabitsa') rabitsaMode();
    else rollMode();
    renderEmpty('Выберите параметры сетки — расчёт появится здесь.');
  }

  fType.addEventListener('change', switchMode);
  fQty.addEventListener('input', calc);

  switchMode();
})();
