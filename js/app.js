// Router, sidebar, theme, countdown. Hash routes: #home, #list, #q-12, #ticket, #cards[-sec], #quiz[-sec], #diffs, #sources, #calc[-id], #prefs.
(function () {
  const el = VO.el;

  function sidebar(active) {
    const nav = document.getElementById('sidebar');
    nav.innerHTML = '';
    const link = (href, text) => el('a', { href, class: active === href ? 'active' : '' }, text);
    nav.append(el('h4', {}, 'Подготовка'),
      link('#home', 'Главная'),
      link('#ticket', 'Тянуть билет'),
      link('#cards', 'Карточки'),
      link('#quiz', 'Тест'),
      link('#diffs', 'Расхождения с учебниками'),
      ...(Object.keys(VO.calcs).length ? [link('#calc', 'Расчёты')] : []),
      link('#sources', 'Литература'),
      link('#prefs', 'Настройки и прогресс'));
    for (const sec of VO.meta.sections) {
      nav.append(el('h4', {}, sec.title));
      for (const no of sec.qs) {
        const q = VO.qs[no];
        if (!q) { nav.append(el('a', { class: 'todo' }, el('span', { class: 'num' }, no), el('span', {}, '(нет)'))); continue; }
        const href = '#q-' + no;
        const st = VO.status.get(no);
        nav.append(el('a', { href, class: active === href ? 'active' : '' },
          el('span', { class: 'num' }, no), el('span', {}, q.title),
          el('span', { class: 'sdot ' + VO.status.cls[st] })));
      }
    }
  }

  function render() {
    const raw = location.hash.replace(/^#/, '') || 'home';
    const m = raw.match(/^([a-z]+)(?:-(.+))?$/) || [];
    const route = m[1] || 'home', arg = m[2];
    const view = document.getElementById('view');
    let node, active = '#' + route;
    try {
      switch (route) {
        case 'home': node = VO.views.home(); break;
        case 'list': node = VO.views.list(); break;
        case 'q': node = VO.views.question(Number(arg)); active = '#q-' + arg; break;
        case 'ticket': node = VO.views.ticket(); break;
        case 'cards': node = VO.views.cards(arg); break;
        case 'quiz': node = VO.views.quiz(arg); break;
        case 'diffs': node = VO.views.diffs(); break;
        case 'sources': node = VO.views.sources(); break;
        case 'calc': node = VO.views.calc(arg); active = '#calc'; break;
        case 'prefs': node = VO.views.prefs(); break;
        default: node = el('div', { class: 'page' }, el('h1', {}, 'Страница не найдена'), el('a', { href: '#home' }, 'На главную'));
      }
    } catch (e) {
      console.error(e);
      node = el('div', { class: 'page' }, el('h1', {}, 'Ошибка'), el('pre', {}, e.stack || String(e)));
    }
    view.innerHTML = '';
    view.append(node);
    VO.math(view);
    sidebar(active);
    document.getElementById('sidebar').classList.remove('open');
    const days = VO.daysToExam();
    document.getElementById('examCountdown').textContent = days == null ? '' : (VO.exam('until') || 'до экзамена') + ' ' + days + ' дн.';
    window.scrollTo(0, 0);
  }

  VO.app = { render };

  // titles come from content/meta.js
  document.title = VO.meta.short || VO.meta.title;
  document.querySelector('.brand').textContent = VO.meta.brand || VO.meta.title;

  // theme
  const saved = VO.store.get('theme', null);
  if (saved) document.documentElement.dataset.theme = saved;
  document.getElementById('themeBtn').onclick = () => {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    VO.store.set('theme', document.documentElement.dataset.theme);
  };
  document.getElementById('menuBtn').onclick = () => document.getElementById('sidebar').classList.toggle('open');

  // offline mode on the public site (GitHub Pages) only
  if ('serviceWorker' in navigator && location.hostname.endsWith('.github.io')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* works online anyway */ });
  }

  window.addEventListener('hashchange', render);
  render();
})();
