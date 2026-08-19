/* =============================================================
   Отрисовка таблиц прайс-листа
   Зависит от assets/js/price-data.js
   ============================================================= */

(function (global) {
  'use strict';

  const money = (v) =>
    v === null || v === undefined
      ? '<span class="tag-ask">уточняйте</span>'
      : v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });

  const stockCell = (row) =>
    row.stock === 'нет'
      ? '<span class="tag-ask">нет в наличии</span>'
      : '<span style="color:var(--ok);font-weight:600;font-size:13px">в наличии</span>';

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* --------------------------------------------- Сетка сварная в картах */

  function sheets(filter) {
    filter = filter || {};
    let rows = PRICE_SHEETS.rows;

    if (filter.wire) rows = rows.filter((r) => r.wire === filter.wire);
    if (filter.cells) rows = rows.filter((r) => filter.cells.indexOf(r.cell) !== -1);
    if (filter.rows) rows = filter.rows(rows);

    if (!rows.length) return '';

    const body = rows
      .map((r) => {
        const sizes = r.sizes
          .map((s) => `${s[0]}×${s[1]}`)
          .join(', ');
        const std =
          r.std === 'общ'
            ? '<span style="color:var(--text-3)">—</span>'
            : esc(r.std);
        return (
          `<tr data-search="${esc(r.wire + ' ' + r.cell + ' ' + r.std + ' ' + sizes)}">` +
          `<td>из проволоки <strong>${esc(r.wire)}</strong></td>` +
          `<td class="n">${esc(r.cell)}</td>` +
          `<td class="n">${std}</td>` +
          `<td class="price-cell">${money(r.price)}</td>` +
          `<td class="n" style="font-size:13.5px;color:var(--text-2)">${esc(sizes)}</td>` +
          `</tr>`
        );
      })
      .join('');

    return (
      '<div class="table-wrap"><table class="price">' +
      `<caption>${esc(PRICE_SHEETS.title)} — ${esc(PRICE_SHEETS.standard)}</caption>` +
      '<thead><tr>' +
      '<th scope="col">Наименование</th>' +
      '<th scope="col">Ячейка, мм</th>' +
      '<th scope="col">Исполнение</th>' +
      '<th scope="col">Цена, ₽/м²</th>' +
      '<th scope="col">Размеры карт, мм</th>' +
      '</tr></thead>' +
      `<tbody>${body}</tbody>` +
      '</table></div>'
    );
  }

  /* ------------------------------------------ Нестандартные карты 4 ВР-1 */

  function sheetsCustom() {
    const c = PRICE_SHEETS.custom;
    const body = c.rows
      .map(
        (r) =>
          `<tr data-search="${esc(c.wire + ' ' + r.cell)}">` +
          `<td>из проволоки <strong>${esc(c.wire)}</strong></td>` +
          `<td class="n">${esc(r.cell)}</td>` +
          `<td class="price-cell">${money(r.price)}</td>` +
          `</tr>`
      )
      .join('');

    return (
      '<div class="table-wrap"><table class="price">' +
      `<caption>Нестандартные карты<br><span style="font-family:Inter,sans-serif;font-size:13.5px;font-weight:400;color:var(--text-2)">${esc(c.note)}</span></caption>` +
      '<thead><tr>' +
      '<th scope="col">Наименование</th>' +
      '<th scope="col">Ячейка, мм</th>' +
      '<th scope="col">Цена, ₽/м²</th>' +
      '</tr></thead>' +
      `<tbody>${body}</tbody>` +
      '</table></div>'
    );
  }

  /* ------------------------------------------------------- Сетка «Рабица» */

  function rabitsa(filter) {
    filter = filter || {};
    let html = '';

    PRICE_RABITSA.groups.forEach((g) => {
      let rows = g.rows;
      if (filter.coating && g.coating !== filter.coating) return;
      if (filter.cells) rows = rows.filter((r) => filter.cells.indexOf(r.cell) !== -1);
      if (!rows.length) return;

      html +=
        `<tr class="group"><td colspan="5">${esc(g.name)}</td></tr>` +
        rows
          .map(
            (r) =>
              `<tr data-search="${esc(g.name + ' ' + r.cell + ' ' + r.wire + ' ' + r.width)}">` +
              `<td class="n"><strong>${esc(r.cell)}</strong></td>` +
              `<td class="n">${esc(String(r.wire).replace('.', ','))}</td>` +
              `<td class="n">${String(r.width).replace('.', ',')} × ${r.len}</td>` +
              `<td class="price-cell">${money(r.m2)}</td>` +
              `<td class="price-cell">${money(r.roll)}</td>` +
              `</tr>`
          )
          .join('');
    });

    if (!html) return '';

    return (
      '<div class="table-wrap"><table class="price">' +
      `<caption>${esc(PRICE_RABITSA.title)} — ${esc(PRICE_RABITSA.standard)}</caption>` +
      '<thead><tr>' +
      '<th scope="col">Ячейка, мм</th>' +
      '<th scope="col">Ø проволоки, мм</th>' +
      '<th scope="col">Рулон, м</th>' +
      '<th scope="col">Цена, ₽/м²</th>' +
      '<th scope="col">Цена за рулон, ₽</th>' +
      '</tr></thead>' +
      `<tbody>${html}</tbody>` +
      '</table></div>'
    );
  }

  /* ------------------------------------- Рулонные сетки (сварная / тканая) */

  function rolls(source, filter) {
    filter = filter || {};
    let html = '';

    source.groups.forEach((g) => {
      let rows = g.rows;
      if (filter.group && g.name !== filter.group) return;
      if (!rows.length) return;

      html +=
        `<tr class="group"><td colspan="7">${esc(g.name)}</td></tr>` +
        rows
          .map(
            (r) =>
              `<tr data-search="${esc(g.name + ' ' + r.cell + ' ' + r.wire + ' ' + r.width)}">` +
              `<td class="n">Ø ${String(r.wire).replace('.', ',')}</td>` +
              `<td class="n"><strong>${esc(r.cell)}</strong></td>` +
              `<td class="n">${String(r.width).replace('.', ',')} × ${r.len}</td>` +
              `<td class="n">${formatNum(r.area)}</td>` +
              `<td class="price-cell">${money(r.m2)}</td>` +
              `<td class="price-cell">${money(r.roll)}</td>` +
              `<td>${stockCell(r)}</td>` +
              `</tr>`
          )
          .join('');
    });

    if (!html) return '';

    return (
      '<div class="table-wrap"><table class="price">' +
      `<caption>${esc(source.title)}${source.standard ? ' — ' + esc(source.standard) : ''}</caption>` +
      '<thead><tr>' +
      '<th scope="col">Ø проволоки, мм</th>' +
      '<th scope="col">Ячейка, мм</th>' +
      '<th scope="col">Рулон, м</th>' +
      '<th scope="col">м² в рулоне</th>' +
      '<th scope="col">Цена, ₽/м²</th>' +
      '<th scope="col">Цена за рулон, ₽</th>' +
      '<th scope="col">Наличие</th>' +
      '</tr></thead>' +
      `<tbody>${html}</tbody>` +
      '</table></div>'
    );
  }

  /* ------------------------------------------------------------- Столбы */

  function posts() {
    const body = PRICE_POSTS.rows
      .map(
        (r) =>
          `<tr data-search="столб ${r.d} ${r.h}">` +
          `<td class="n">Ø ${r.d} мм</td>` +
          `<td class="n">${String(r.wall).replace('.', ',')} мм</td>` +
          `<td class="n">${String(r.h).replace('.', ',')} м</td>` +
          `<td class="price-cell">${money(r.price)}</td>` +
          `<td>${stockCell(r)}</td>` +
          `</tr>`
      )
      .join('');

    return (
      '<div class="table-wrap"><table class="price">' +
      `<caption>${esc(PRICE_POSTS.title)}</caption>` +
      '<thead><tr>' +
      '<th scope="col">Диаметр</th>' +
      '<th scope="col">Толщина стенки</th>' +
      '<th scope="col">Высота</th>' +
      '<th scope="col">Цена, ₽/шт</th>' +
      '<th scope="col">Наличие</th>' +
      '</tr></thead>' +
      `<tbody>${body}</tbody>` +
      '</table></div>'
    );
  }

  function formatNum(v) {
    return v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
  }

  /* ------------------------------------------------- Примечание к прайсу */

  function note() {
    return (
      '<div class="price-note">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;color:var(--arc)"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01" stroke-linecap="round"/></svg>' +
      `<div><strong>${esc(PRICE_META.vat)}</strong> ${esc(PRICE_META.delivery)} <strong>${esc(PRICE_META.discount)}</strong><br>` +
      `<span style="font-size:13px;color:var(--text-3)">Прайс-лист от ${esc(PRICE_META.date)}. ` +
      'В графе «Исполнение»: ТУ — позиция, отмеченная в прайс-листе звёздочкой, ГОСТ — без звёздочки. ' +
      'Уточняйте исполнение у менеджера при заказе.</span></div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------ Поиск по строкам */

  function bindSearch(input, scope) {
    if (!input) return;

    const empty = document.createElement('p');
    empty.className = 'no-results';
    empty.textContent = 'Ничего не найдено. Попробуйте изменить запрос.';
    empty.hidden = true;
    scope.appendChild(empty);

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let visible = 0;

      scope.querySelectorAll('table.price').forEach((table) => {
        let shown = 0;

        table.querySelectorAll('tbody tr').forEach((tr) => {
          if (tr.classList.contains('group')) return;
          const hay = (tr.dataset.search || tr.textContent).toLowerCase();
          const match = !q || hay.indexOf(q) !== -1;
          tr.hidden = !match;
          if (match) shown++;
        });

        // Заголовки групп прячем, если в группе ничего не осталось
        let current = null;
        let countInGroup = 0;

        table.querySelectorAll('tbody tr').forEach((tr) => {
          if (tr.classList.contains('group')) {
            if (current) current.hidden = countInGroup === 0;
            current = tr;
            countInGroup = 0;
          } else if (!tr.hidden) {
            countInGroup++;
          }
        });

        if (current) current.hidden = countInGroup === 0;

        const wrap = table.closest('.table-wrap');
        if (wrap) wrap.hidden = shown === 0;
        visible += shown;
      });

      empty.hidden = visible > 0;
    });
  }

  /* ------------------------------------------------------ Фильтр разделов */

  function bindChips(chipWrap, scope) {
    if (!chipWrap) return;

    chipWrap.querySelectorAll('.chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        chipWrap.querySelectorAll('.chip').forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');

        const target = chip.dataset.filter;

        scope.querySelectorAll('[data-section]').forEach((sec) => {
          sec.hidden = target !== 'all' && sec.dataset.section !== target;
        });
      });
    });
  }

  global.PriceTables = {
    sheets: sheets,
    sheetsCustom: sheetsCustom,
    rabitsa: rabitsa,
    roll: (f) => rolls(PRICE_ROLL, f),
    woven: (f) => rolls(PRICE_WOVEN, f),
    posts: posts,
    note: note,
    bindSearch: bindSearch,
    bindChips: bindChips
  };
})(window);
