/* =============================================================
   Общие скрипты сайта ООО НПФ «СВАРКА-3»
   ============================================================= */

(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------ 1. Шапка при скролле */

  const header = document.querySelector('.header');

  if (header) {
    // Шапка светлеет, пока лежит на тёмном герое, и становится белой после него
    const hero = document.querySelector('.hero, .page-hero');
    let threshold = 20;

    const measure = () => {
      threshold = hero ? Math.max(hero.offsetHeight - header.offsetHeight - 20, 20) : 20;
    };

    const onScroll = () => {
      header.classList.toggle('is-solid', window.scrollY > threshold);
    };

    measure();
    onScroll();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
      measure();
      onScroll();
    });
  }

  /* ------------------------------------------------- 2. Мобильное меню */

  const burger = document.querySelector('.burger');
  const mobileNav = document.querySelector('.mobile-nav');

  if (burger && mobileNav) {
    const toggle = (open) => {
      burger.classList.toggle('is-open', open);
      mobileNav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };

    burger.addEventListener('click', () => {
      toggle(!mobileNav.classList.contains('is-open'));
    });

    mobileNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => toggle(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        toggle(false);
        burger.focus();
      }
    });
  }

  /* ----------------------------------------------- 3. Фоновое видео */

  document.querySelectorAll('video[data-autoplay]').forEach((video) => {
    if (reduceMotion) {
      video.removeAttribute('autoplay');
      video.pause();
      return;
    }

    const reveal = () => video.classList.add('is-ready');

    if (video.readyState >= 3) {
      reveal();
    } else {
      video.addEventListener('canplay', reveal, { once: true });
      video.addEventListener('loadeddata', reveal, { once: true });
    }

    // Некоторые браузеры блокируют автозапуск — пробуем ещё раз
    const tryPlay = () => {
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    tryPlay();
    document.addEventListener('click', tryPlay, { once: true });

    // Не тратим ресурсы, когда видео вне экрана
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) tryPlay();
            else video.pause();
          });
        },
        { threshold: 0.05 }
      ).observe(video);
    }
  });

  /* ---------------------------------------- 4. Появление блоков при скролле */

  const revealables = document.querySelectorAll('.reveal');

  if (revealables.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealables.forEach((el) => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
      );

      revealables.forEach((el) => io.observe(el));
    }
  }

  /* ------------------------------------------------ 5. Счётчики цифр */

  const counters = document.querySelectorAll('[data-count]');

  // Русское склонение: 21 год, 32 года, 35 лет
  const plural = (n, forms) => {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  };

  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      const forms = el.dataset.countWords ? el.dataset.countWords.split('|') : null;
      const duration = 1300;
      const start = performance.now();

      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const value = Math.round(target * eased);
        el.textContent = forms
          ? value.toLocaleString('ru-RU') + ' ' + plural(value, forms)
          : value.toLocaleString('ru-RU');
        if (p < 1) requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    };

    const co = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run(entry.target);
            co.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((el) => co.observe(el));
  }

  /* --------------------------------------------- 6. Лайтбокс сертификатов */

  const zoomables = document.querySelectorAll('[data-zoom]');

  if (zoomables.length) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Просмотр сертификата');
    box.innerHTML =
      '<button class="lightbox__close" type="button" aria-label="Закрыть">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button><img alt="">';
    document.body.appendChild(box);

    const img = box.querySelector('img');
    let lastFocus = null;

    const open = (src, alt) => {
      lastFocus = document.activeElement;
      img.src = src;
      img.alt = alt || '';
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      box.querySelector('.lightbox__close').focus();
    };

    const close = () => {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    zoomables.forEach((el) => {
      el.addEventListener('click', () => {
        const source = el.dataset.zoom || (el.querySelector('img') || {}).src;
        const alt = (el.querySelector('img') || {}).alt;
        if (source) open(source, alt);
      });

      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });
    });

    box.addEventListener('click', (e) => {
      if (e.target === box || e.target.closest('.lightbox__close')) close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && box.classList.contains('is-open')) close();
    });
  }

  /* ------------------------------------------------------- 7. Год в подвале */

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();

/* ------------------------------------------------------ Утилиты формата */

function formatMoney(value) {
  if (value === null || value === undefined) return null;
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function formatArea(value) {
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3
  });
}
