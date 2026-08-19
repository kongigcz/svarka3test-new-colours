/* =============================================================
   Индикатор «открыто / перерыв / закрыто» в шапке главной страницы

   Точка светится зелёным в рабочее время, янтарным во время
   обеденного перерыва и красным, когда завод закрыт.

   ВРЕМЯ ВСЕГДА МОСКОВСКОЕ (UTC+3), независимо от того, из какого
   часового пояса смотрит посетитель: завод в Домодедово, и клиенту
   из Владивостока важно знать, работает ли он ПРЯМО СЕЙЧАС.

   -------------------------------------------------------------
   ЧТОБЫ ПОМЕНЯТЬ ГРАФИК — правьте только блок SCHEDULE ниже.
   ============================================================= */

(function () {
  'use strict';

  var SCHEDULE = {
    openHour: 9,        // начало рабочего дня
    openMinute: 0,
    closeHour: 18,      // конец рабочего дня
    closeMinute: 0,
    lunchFrom: '12:30', // начало обеда
    lunchTo: '13:30',   // конец обеда
    workDays: [1, 2, 3, 4, 5]  // 0 — воскресенье, 1 — понедельник … 6 — суббота
  };

  var badge = document.querySelector('[data-workstatus]');
  if (!badge) return;

  var textEl = badge.querySelector('[data-workstatus-text]');
  if (!textEl) return;

  function toMinutes(hhmm) {
    var p = hhmm.split(':');
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }

  var OPEN = SCHEDULE.openHour * 60 + SCHEDULE.openMinute;
  var CLOSE = SCHEDULE.closeHour * 60 + SCHEDULE.closeMinute;
  var LUNCH_FROM = toMinutes(SCHEDULE.lunchFrom);
  var LUNCH_TO = toMinutes(SCHEDULE.lunchTo);

  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  var hhmm = function (mins) { return Math.floor(mins / 60) + ':' + pad(mins % 60); };

  // Московское время из UTC — не зависит от часового пояса посетителя
  function moscowNow() {
    var now = new Date();
    var utc = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utc + 3 * 3600000);
  }

  function isWorkDay(day) {
    return SCHEDULE.workDays.indexOf(day) !== -1;
  }

  function currentState(d) {
    var mins = d.getHours() * 60 + d.getMinutes();
    if (!isWorkDay(d.getDay())) return 'closed';
    if (mins < OPEN || mins >= CLOSE) return 'closed';
    if (mins >= LUNCH_FROM && mins < LUNCH_TO) return 'lunch';
    return 'open';
  }

  var DAY_NAMES = [
    'в воскресенье', 'в понедельник', 'во вторник', 'в среду',
    'в четверг', 'в пятницу', 'в субботу'
  ];

  // Когда завод откроется в следующий раз
  function nextOpening(d) {
    var day = d.getDay();
    var mins = d.getHours() * 60 + d.getMinutes();

    // сегодня рабочий день, но ещё не открылись
    if (isWorkDay(day) && mins < OPEN) return 'сегодня';

    for (var add = 1; add <= 7; add++) {
      var nd = (day + add) % 7;
      if (isWorkDay(nd)) {
        if (add === 1) return 'завтра';
        return DAY_NAMES[nd];
      }
    }
    return '';
  }

  function render() {
    var d = moscowNow();
    var state = currentState(d);

    badge.classList.remove('is-open', 'is-lunch', 'is-closed');
    badge.classList.add('is-' + state);

    var text;
    if (state === 'open') {
      text = 'Сейчас работаем · до ' + hhmm(CLOSE) + ' мск';
    } else if (state === 'lunch') {
      text = 'Обеденный перерыв · до ' + hhmm(LUNCH_TO) + ' мск';
    } else {
      text = 'Закрыто · откроемся ' + nextOpening(d) + ' в ' + hhmm(OPEN) + ' мск';
    }

    textEl.textContent = text;
    badge.setAttribute(
      'title',
      'Пн–Пт ' + hhmm(OPEN) + '–' + hhmm(CLOSE) +
      ', перерыв ' + SCHEDULE.lunchFrom + '–' + SCHEDULE.lunchTo +
      '. Время московское.'
    );
  }

  render();
  setInterval(render, 30000);
})();
