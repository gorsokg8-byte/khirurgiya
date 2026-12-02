// Pages: home, list, question, ticket, cards, quiz, diffs, sources, calc, prefs.
(function () {
  const el = VO.el, md = VO.md;
  const V = VO.views = {};

  // ---------- source chips and blocks ----------
  function chips(srcs) {
    if (!srcs || !srcs.length) return null;
    return el('span', { class: 'srcs' }, srcs.map(VO.srcChip));
  }
  function litLabel(srcs) {
    return VO.isLit(srcs) ? el('span', { class: 'lit-label' }, 'из литературы') : null;
  }
  const asArr = s => (s == null ? [] : Array.isArray(s) ? s : [s]);

  function itemNode(it, tag) {
    if (typeof it === 'string') return VO.mdEl(tag, it);
    const n = VO.mdEl(tag, it.text);
    const s = asArr(it.src);
    if (s.length) n.append(' ', chips(s));
    if (VO.isLit(s)) n.classList.add('li-lit');
    return n;
  }

  function figNode(id, caption, srcs) {
    const f = VO.figs[id];
    if (!f) return el('div', { class: 'note warn' }, 'Нет рисунка: ' + id);
    const fig = el('figure', { class: 'vofig' });
    fig.innerHTML = f.svg();
    const cap = el('figcaption', { html: md(caption || f.caption || '') });
    const s = asArr(srcs || f.src);
    if (s.length) cap.append(' ', chips(s));
    fig.append(cap);
    return fig;
  }

  function diffNode(b, q) {
    const box = el('div', { class: 'note diff' });
    box.append(el('div', { class: 'n-title' }, 'Расхождение' + (b.title ? ': ' + b.title : '')));
    if (b.lec) {
      const p = el('p', { html: '<b>В конспекте:</b> ' + md(b.lec) });
      const s = asArr(b.lecSrc); if (s.length) p.append(' ', chips(s));
      box.append(p);
    }
    if (b.lit) {
      const p = el('p', { html: '<b>В учебнике:</b> ' + md(b.lit) });
      const s = asArr(b.litSrc); if (s.length) p.append(' ', chips(s));
      box.append(p);
    }
    if (b.how) box.append(el('p', { html: '<b>Как отвечать:</b> ' + md(b.how) }));
    if (q) box.append(el('p', { class: 'small' }, el('a', { href: '#q-' + q.no }, 'Вопрос ' + q.no + '. ' + q.title)));
    return box;
  }

  // Formula with an optional step-by-step derivation (for STEM courses; needs KaTeX).
  // { t: 'f', name, no, tex, where, deriv: ['text with $tex$' | { text, tex, fig, why }], fig, src, diff }
  function formulaNode(b) {
    const s = asArr(b.src);
    const box = el('div', { class: 'formula' + (b.diff ? ' has-diff' : '') + (VO.isLit(s) ? ' lit' : ''), id: b.id || null });
    box.append(el('div', { class: 'f-head' },
      b.name ? VO.mdEl('span', b.name, { class: 'f-name' }) : null,
      b.no ? el('span', { class: 'f-no' }, '(' + b.no + ')') : null));
    box.append(el('div', { class: 'f-body', html: VO.tex(b.tex, true) }));
    if (b.where) box.append(VO.mdEl('div', b.where, { class: 'small muted' }));
    const tools = el('div', { class: 'f-tools' });
    let deriv = null;
    if (b.deriv) {
      deriv = el('div', { class: 'deriv hidden' });
      for (const id of asArr(b.fig)) deriv.append(figNode(id));
      const ol = el('ol');
      for (const st of asArr(b.deriv)) {
        const li = el('li');
        if (typeof st === 'string') li.append(VO.mdEl('div', st));
        else {
          if (st.text) li.append(VO.mdEl('div', st.text));
          if (st.tex) li.append(el('div', { html: VO.tex(st.tex, true) }));
          if (st.fig) li.append(figNode(st.fig));
          if (st.why) li.append(VO.mdEl('div', st.why, { class: 'why' }));
        }
        ol.append(li);
      }
      deriv.append(ol);
      const btn = el('button', { class: 'btn small' }, 'Вывод ▸');
      btn.onclick = () => {
        const open = !deriv.classList.toggle('hidden');
        btn.textContent = open ? 'Скрыть вывод ▾' : 'Вывод ▸';
        if (open && !deriv.dataset.rendered) { VO.math(deriv); deriv.dataset.rendered = 1; }
      };
      tools.append(btn);
    }
    if (s.length) tools.append(litLabel(s) || '', chips(s));
    box.append(tools);
    if (b.diff) box.append(el('div', { class: 'note diff' }, el('div', { class: 'n-title' }, 'Лекция и литература расходятся'), VO.mdEl('p', b.diff)));
    if (deriv) box.append(deriv);
    return box;
  }

  function block(b, q) {
    const s = asArr(b.src);
    const wrap = cls => el('div', { class: 'blk ' + (cls || '') + (VO.isLit(s) ? ' lit' : '') });
    switch (b.t) {
      case 'f': return formulaNode(b);
      case 'h': return el('h3', { id: b.id || null }, b.text);
      case 'p': {
        const w = wrap();
        const p = VO.mdEl('p', b.text);
        if (s.length) p.append(' ', litLabel(s) || '', ' ', chips(s));
        w.append(p);
        return w;
      }
      case 'ul': case 'ol': {
        const w = wrap();
        if (b.title) w.append(VO.mdEl('p', '**' + b.title + '**'));
        w.append(el(b.t, {}, b.items.map(it => itemNode(it, 'li'))));
        if (s.length) w.append(el('p', { class: 'blk-src' }, litLabel(s), ' ', chips(s)));
        return w;
      }
      case 'table': {
        const w = wrap('tbl');
        if (b.title) w.append(VO.mdEl('p', '**' + b.title + '**'));
        const t = el('table', {},
          el('thead', {}, el('tr', {}, b.head.map(h => el('th', { html: md(h) })))),
          el('tbody', {}, b.rows.map(r => el('tr', {}, r.map(c => el('td', { html: md(String(c)) }))))));
        w.append(el('div', { class: 'tbl-wrap' }, t));
        if (b.note || s.length) {
          const n = el('p', { class: 'blk-src' });
          if (b.note) n.append(el('span', { html: md(b.note) }), ' ');
          n.append(litLabel(s) || '', ' ', chips(s) || '');
          w.append(n);
        }
        return w;
      }
      case 'fig': return figNode(b.id, b.caption, b.src);
      case 'diff': return diffNode(b);
      case 'note': {
        const n = el('div', { class: 'note ' + (b.kind || 'tip') });
        if (b.title) n.append(el('div', { class: 'n-title' }, b.title));
        n.append(VO.mdEl('p', b.text));
        if (s.length) n.append(el('p', { class: 'blk-src' }, litLabel(s), ' ', chips(s)));
        return n;
      }
      default: return el('pre', {}, JSON.stringify(b));
    }
  }
  V.block = block;

  function shortBox(q, hidden) {
    const box = el('div', { class: 'short' + (hidden ? ' closed' : '') });
    const list = el('ul', {}, (q.short || []).map(it => itemNode(it, 'li')));
    const toggle = el('button', { class: 'btn small', onclick: () => {
      box.classList.toggle('closed');
      toggle.textContent = box.classList.contains('closed') ? 'Показать' : 'Скрыть, чтобы проверить себя';
    } }, hidden ? 'Показать' : 'Скрыть, чтобы проверить себя');
    box.append(el('div', { class: 'short-head' }, el('b', {}, 'Ответ за минуту'), toggle), list);
    return box;
  }

  function statusDot(no) {
    const s = VO.status.get(no);
    return el('span', { class: 'sdot ' + VO.status.cls[s], title: VO.status.label[s] });
  }

  function progressCounts() {
    const c = [0, 0, 0, 0];
    for (const q of VO.qList()) c[VO.status.get(q.no)]++;
    return c;
  }

  // ---------- home ----------
  V.home = function () {
    const page = el('div', { class: 'page' });
    const days = VO.daysToExam();
    const total = VO.qList().length;
    const [n0, n1, n2, n3] = progressCounts();
    const cards = VO.allCards();
    const due = cards.filter(c => VO.sr.isDue(c.id)).length;
    page.append(
      el('h1', {}, VO.meta.title),
      el('p', { class: 'lead' }, VO.meta.lead || (total + ' вопросов: ответ за минуту, подробный разбор, схемы, сверка конспекта с учебниками, билеты, тесты и карточки.')),
      el('div', { class: 'grid' },
        el('div', { class: 'card' }, el('div', { class: 'muted small' }, VO.cap(VO.exam('until') || 'до экзамена')),
          el('div', { class: 'stat' }, days == null ? '—' : days + ' дн.'),
          el('div', { class: 'muted small' }, new Date(VO.store.get('examDate', VO.meta.examDate) + 'T09:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }))),
        el('div', { class: 'card' }, el('div', { class: 'muted small' }, 'Знаю'),
          el('div', { class: 'stat' }, n3 + ' из ' + total),
          el('div', { class: 'bar' }, el('i', { style: 'width:' + Math.round(100 * n3 / Math.max(1, total)) + '%' })),
          el('div', { class: 'muted small' }, 'повторить: ' + n2 + ' · прочитано: ' + n1 + ' · не начато: ' + n0)),
        el('div', { class: 'card' }, el('div', { class: 'muted small' }, 'Карточки на сегодня'),
          el('div', { class: 'stat' }, String(due)),
          el('a', { class: 'btn small', href: '#cards' }, 'Повторять')),
      ),
      el('div', { class: 'btn-row' },
        el('a', { class: 'btn primary', href: '#ticket' }, 'Тянуть билет'),
        el('a', { class: 'btn', href: '#list' }, 'Все вопросы'),
        el('a', { class: 'btn', href: '#quiz' }, 'Тест'),
        el('a', { class: 'btn', href: '#diffs' }, 'Расхождения с учебниками')),
    );

    const next = VO.qList().find(q => VO.status.get(q.no) === 0) || VO.qList().find(q => VO.status.get(q.no) === 2);
    if (next) page.append(el('div', { class: 'note tip' }, el('div', { class: 'n-title' }, 'Дальше по плану'),
      el('p', {}, el('a', { href: '#q-' + next.no }, 'Вопрос ' + next.no + '. ' + next.title))));

    page.append(el('h2', {}, 'Как пользоваться'),
      el('ul', {},
        el('li', { html: 'Блоки с <span class="lit-label">из литературы</span> и номерами вида <span class="chip lit">[1, с. 27]</span> взяты из учебников (список — на странице <a href="#sources">«Литература»</a>). Остальное — по материалам курса.' }),
        el('li', { html: 'Фиолетовые плашки «Расхождение» — места, где материалы курса расходятся с учебником. ' + VO.cap(VO.exam('at') || 'на экзамене') + ' основа — как на лекции, а книжный вариант полезно знать.' }),
        el('li', { html: '«Билет» — случайный вопрос: сначала ответь вслух, потом сверься с ответом и отметь результат. Вопросы, которые не получились, будут выпадать чаще.' }),
        el('li', { html: 'Прогресс хранится только в этом браузере. Перенести на другое устройство — в <a href="#prefs">настройках</a>.' }),
      ));
    return page;
  };

  // ---------- list ----------
  V.list = function () {
    const page = el('div', { class: 'page' });
    const search = el('input', { class: 'search', type: 'search', placeholder: 'Поиск по вопросам и ответам…' });
    const box = el('div', {});
    function textOf(q) {
      const parts = [q.title];
      for (const s of q.short || []) parts.push(typeof s === 'string' ? s : s.text);
      for (const b of q.blocks || []) {
        if (b.text) parts.push(b.text);
        if (b.name) parts.push(b.name);
        if (b.items) for (const it of b.items) parts.push(typeof it === 'string' ? it : it.text);
        if (b.rows) parts.push(b.rows.flat().join(' '));
        if (b.lec) parts.push(b.lec); if (b.lit) parts.push(b.lit);
      }
      return parts.join(' ').toLowerCase();
    }
    function draw() {
      const term = search.value.trim().toLowerCase();
      box.innerHTML = '';
      for (const sec of VO.meta.sections) {
        const qs = sec.qs.map(n => VO.qs[n]).filter(q => q && (!term || textOf(q).includes(term)));
        if (!qs.length) continue;
        box.append(el('h3', { class: 'part-title' }, sec.title));
        box.append(el('div', { class: 'card list-card' }, qs.map(q =>
          el('div', { class: 'topic-row' }, statusDot(q.no),
            el('span', { class: 'qno' }, q.no),
            el('span', { class: 't' }, el('a', { href: '#q-' + q.no }, q.title)),
            (q.blocks || []).some(b => b.t === 'diff') ? el('span', { class: 'badge diff', title: 'есть расхождения' }, 'расхожд.') : null))));
      }
      if (!box.children.length) box.append(el('p', { class: 'muted' }, 'Ничего не найдено.'));
    }
    search.addEventListener('input', draw);
    page.append(el('h1', {}, VO.meta.listTitle || 'Вопросы'),
      el('p', { class: 'lead' }, VO.meta.listLead || 'Сгруппированы по темам; номер — как в списке вопросов кафедры.'),
      el('div', { class: 'legend-row small muted' },
        statusDot(-1), ' не начат  ', el('span', { class: 'sdot read' }), ' прочитан  ',
        el('span', { class: 'sdot again' }), ' повторить  ', el('span', { class: 'sdot know' }), ' знаю'),
      search, box);
    draw();
    return page;
  };

  // ---------- question ----------
  V.question = function (no) {
    const q = VO.qs[no];
    const page = el('div', { class: 'page' });
    if (!q) { page.append(el('h1', {}, 'Вопрос не найден')); return page; }
    if (VO.status.get(no) === 0) VO.status.set(no, 1);
    const sec = VO.sectionOf(no);
    const order = VO.meta.sections.flatMap(s => s.qs).filter(n => VO.qs[n]);
    const i = order.indexOf(no), prev = order[i - 1], next = order[i + 1];

    const statusRow = el('div', { class: 'btn-row status-row' });
    function drawStatus() {
      statusRow.innerHTML = '';
      const cur = VO.status.get(no);
      statusRow.append(el('span', { class: 'muted small' }, 'Статус: '));
      [[3, 'Знаю'], [2, 'Повторить']].forEach(([v, label]) => statusRow.append(
        el('button', { class: 'btn small' + (cur === v ? ' on ' + VO.status.cls[v] : ''), onclick: () => { VO.status.set(no, cur === v ? 1 : v); drawStatus(); } }, label)));
    }
    drawStatus();

    page.append(
      el('div', { class: 'crumbs small muted' }, el('a', { href: '#list' }, 'Вопросы'), ' / ', sec ? sec.title : ''),
      el('h1', {}, el('span', { class: 'qno big' }, no), ' ', q.title),
      statusRow,
      shortBox(q, false));

    if (q.blocks && q.blocks.length) {
      page.append(el('h2', {}, 'Подробно'));
      for (const b of q.blocks) page.append(block(b, q));
    }
    if (q.quiz && q.quiz.length) {
      page.append(el('h2', {}, 'Проверь себя'));
      q.quiz.forEach((t, k) => page.append(quizItem(Object.assign({ id: 't' + no + '-' + k, qn: no }, t), false)));
    }
    // sources used on the page
    const used = {};
    const add = s => asArr(s).forEach(x => { const p = VO.parseSrc(x); if (!p.src) return; (used[p.key] = used[p.key] || new Set()); if (p.page) used[p.key].add(p.page); });
    (q.short || []).forEach(it => typeof it === 'object' && add(it.src));
    (q.blocks || []).forEach(b => { add(b.src); add(b.lecSrc); add(b.litSrc); (b.items || []).forEach(it => typeof it === 'object' && add(it.src)); if (b.t === 'fig' && VO.figs[b.id]) add(b.src || VO.figs[b.id].src); });
    const keys = Object.keys(used).sort((a, b) => (VO.meta.sources[a].n || 0) - (VO.meta.sources[b].n || 0));
    if (keys.length) {
      page.append(el('h2', {}, 'Источники к вопросу'));
      page.append(el('ul', { class: 'src-list small' }, keys.map(k => {
        const s = VO.meta.sources[k];
        const pages = [...used[k]].map(Number).sort((a, b) => a - b);
        const pg = pages.length ? ' — с. ' + pages.join(', ') : '';
        return el('li', {}, s.lit ? '[' + s.n + '] ' + s.short + pg : s.full.split('.')[0] + pg);
      })));
    }
    page.append(el('div', { class: 'pager' },
      prev ? el('a', { class: 'btn', href: '#q-' + prev }, '← ' + prev + '. ' + VO.qs[prev].title) : el('span'),
      next ? el('a', { class: 'btn', href: '#q-' + next }, next + '. ' + VO.qs[next].title + ' →') : el('span')));
    return page;
  };

  // ---------- quiz ----------
  function quizItem(t, showLink) {
    const box = el('div', { class: 'q card' });
    box.append(VO.mdEl('p', '**' + t.q + '**'));
    const opts = el('div', { class: 'opts' });
    const explain = el('div', { class: 'explain hidden' });
    const order = t.keep ? t.opts.map((_, i) => i) : VO.shuffle(t.opts.map((_, i) => i));
    let done = false;
    order.forEach(i => {
      const b = el('button', { class: 'btn opt', html: md(t.opts[i]) });
      b.onclick = () => {
        if (done) return;
        done = true;
        b.classList.add(i === t.a ? 'right' : 'wrong');
        opts.querySelectorAll('button')[order.indexOf(t.a)].classList.add('right');
        explain.classList.remove('hidden');
        const st = VO.store.get('quiz', {});
        st[t.id] = i === t.a ? 1 : 0;
        VO.store.set('quiz', st);
        box.dispatchEvent(new CustomEvent('answered', { bubbles: true, detail: i === t.a }));
      };
      opts.append(b);
    });
    if (t.why) explain.append(VO.mdEl('span', t.why));
    const s = asArr(t.src); if (s.length) explain.append(' ', chips(s));
    if (showLink) explain.append(' ', el('a', { href: '#q-' + t.qn, class: 'small' }, '→ вопрос ' + t.qn));
    box.append(opts, explain);
    return box;
  }

  function sectionSelect(value, onchange) {
    const sel = el('select', { class: 'select' }, el('option', { value: '' }, 'Все темы'),
      VO.meta.sections.map(s => el('option', { value: s.id, selected: s.id === value ? true : null }, s.title)));
    sel.onchange = () => onchange(sel.value);
    return sel;
  }

  V.quiz = function (secId) {
    const page = el('div', { class: 'page' });
    const sec = VO.meta.sections.find(s => s.id === secId);
    const pool = VO.allQuiz().filter(t => !sec || sec.qs.includes(t.qn));
    const items = VO.shuffle(pool).slice(0, 15);
    let right = 0, answered = 0;
    const score = el('div', { class: 'score' });
    const draw = () => { score.textContent = answered ? 'Правильно ' + right + ' из ' + answered + ' (всего в тесте ' + items.length + ')' : 'В тесте ' + items.length + ' вопросов из ' + pool.length; };
    page.append(el('h1', {}, 'Тест'),
      el('div', { class: 'btn-row' }, sectionSelect(secId, v => { location.hash = v ? '#quiz-' + v : '#quiz'; }),
        el('button', { class: 'btn', onclick: () => VO.app.render() }, 'Новый набор')),
      score);
    const list = el('div', {});
    list.addEventListener('answered', e => { answered++; if (e.detail) right++; draw(); });
    items.forEach(t => list.append(quizItem(t, true)));
    page.append(list);
    draw();
    return page;
  };

  // ---------- cards (spaced repetition) ----------
  V.cards = function (secId) {
    const page = el('div', { class: 'page' });
    const sec = VO.meta.sections.find(s => s.id === secId);
    const all = VO.allCards().filter(c => !sec || sec.qs.includes(c.q));
    const due = VO.shuffle(all.filter(c => VO.sr.isDue(c.id)));
    const info = el('p', { class: 'muted' });
    page.append(el('h1', {}, 'Карточки'),
      el('div', { class: 'btn-row' }, sectionSelect(secId, v => { location.hash = v ? '#cards-' + v : '#cards'; })),
      info);
    const stage = el('div', {});
    page.append(stage);
    let k = 0;
    function show() {
      stage.innerHTML = '';
      info.textContent = 'Всего карточек: ' + all.length + '. На сегодня осталось: ' + (due.length - k) + '.';
      if (k >= due.length) {
        stage.append(el('div', { class: 'flash' }, el('div', {}, 'На сегодня всё.'),
          el('div', { class: 'muted small' }, 'Следующие карточки появятся по расписанию повторения.')));
        return;
      }
      const c = due[k];
      const back = el('div', { class: 'back hidden' }, VO.mdEl('div', c.b));
      const s = asArr(c.src); if (s.length) back.append(el('div', { class: 'small' }, chips(s)));
      back.append(el('div', { class: 'small' }, el('a', { href: '#q-' + c.q }, '→ вопрос ' + c.q)));
      const grades = el('div', { class: 'btn-row hidden' },
        [['Снова', 0], ['Трудно', 1], ['Хорошо', 2], ['Легко', 3]].map(([l, g]) =>
          el('button', { class: 'btn' + (g === 2 ? ' primary' : ''), onclick: () => { VO.sr.review(c.id, g); k++; show(); } }, l)));
      const showBtn = el('button', { class: 'btn primary', onclick: () => { back.classList.remove('hidden'); grades.classList.remove('hidden'); showBtn.classList.add('hidden'); } }, 'Показать ответ');
      stage.append(el('div', { class: 'flash' }, VO.mdEl('div', c.f), back), el('div', { class: 'btn-row center' }, showBtn), grades);
      VO.math(stage);
    }
    show();
    return page;
  };

  // ---------- ticket: random question, answer aloud, then self-check ----------
  V.ticket = function () {
    const page = el('div', { class: 'page' });
    const qs = VO.qList();
    // weight: not known and due questions come up more often
    const weight = q => {
      const st = VO.status.get(q.no);
      let w = st === 3 ? 1 : st === 2 ? 4 : 3;
      if (VO.sr.isDue('q:' + q.no)) w *= 2;
      return w;
    };
    const last = VO.store.get('lastTicket', null);
    const pool = qs.filter(q => q.no !== last);
    let r = Math.random() * pool.reduce((a, q) => a + weight(q), 0);
    let q = pool[0];
    for (const x of pool) { r -= weight(x); if (r <= 0) { q = x; break; } }
    VO.store.set('lastTicket', q.no);

    const timer = el('span', { class: 'timer' });
    let left = 180, tm = null;
    const tick = () => { timer.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); if (left > 0) left--; else clearInterval(tm); };
    tick(); tm = setInterval(() => { if (!document.body.contains(timer)) return clearInterval(tm); tick(); }, 1000);

    const answer = el('div', { class: 'hidden' });
    const grade = el('div', { class: 'btn-row hidden' },
      [['Ответила полностью', 3, 3], ['Частично', 1, 2], ['Не ответила', 0, 2]].map(([l, g, st]) =>
        el('button', { class: 'btn' + (g === 3 ? ' primary' : ''), onclick: () => { VO.sr.review('q:' + q.no, g); VO.status.set(q.no, st); VO.app.render(); } }, l)));
    const reveal = el('button', { class: 'btn primary', onclick: () => {
      answer.classList.remove('hidden'); grade.classList.remove('hidden'); reveal.classList.add('hidden'); clearInterval(tm);
    } }, 'Показать ответ');
    answer.append(shortBox(q, false), el('p', {}, el('a', { href: '#q-' + q.no }, 'Подробный разбор вопроса →')));
    page.append(el('h1', {}, 'Билет'),
      el('p', { class: 'muted' }, 'Ответь вслух, как ' + (VO.exam('at') || 'на экзамене') + ' (на подготовку — 3 минуты), потом открой ответ и честно отметь результат.'),
      el('div', { class: 'ticket card' }, el('div', { class: 'muted small' }, 'Вопрос ' + q.no + ' · ' + (VO.sectionOf(q.no) || {}).title), el('div', { class: 'ticket-q' }, q.title), el('div', { class: 'muted small' }, 'Время на подготовку: ', timer)),
      el('div', { class: 'btn-row' }, reveal, el('button', { class: 'btn', onclick: () => VO.app.render() }, 'Другой билет')),
      answer, grade);
    return page;
  };

  // ---------- diffs ----------
  V.diffs = function () {
    const page = el('div', { class: 'page' });
    page.append(el('h1', {}, 'Расхождения конспекта и учебников'),
      el('p', { class: 'lead' }, 'Где запись лекции или другие материалы курса расходятся с учебниками. Основа ответа ' + (VO.exam('at') || 'на экзамене') + ' — лекция, но книжный вариант надо знать: преподаватель может переспросить.'));
    let n = 0;
    for (const sec of VO.meta.sections) for (const no of sec.qs) {
      const q = VO.qs[no]; if (!q) continue;
      for (const b of q.blocks || []) if (b.t === 'diff') { page.append(diffNode(b, q)); n++; }
    }
    if (!n) page.append(el('p', { class: 'muted' }, 'Пока нет.'));
    return page;
  };

  // ---------- sources ----------
  V.sources = function () {
    const page = el('div', { class: 'page' });
    const usedIn = {};
    for (const q of VO.qList()) {
      const s = new Set();
      const add = x => asArr(x).forEach(y => s.add(VO.parseSrc(y).key));
      (q.short || []).forEach(it => typeof it === 'object' && add(it.src));
      (q.blocks || []).forEach(b => { add(b.src); add(b.lecSrc); add(b.litSrc); (b.items || []).forEach(it => typeof it === 'object' && add(it.src)); });
      (q.quiz || []).forEach(t => add(t.src)); (q.cards || []).forEach(c => add(c.src));
      s.forEach(k => (usedIn[k] = usedIn[k] || []).push(q.no));
    }
    page.append(el('h1', {}, 'Литература'),
      el('p', { class: 'lead' }, VO.meta.sourcesIntro || 'В тексте сайта ссылка [номер, с. страница] указывает на страницу этого издания.'));
    if (VO.meta.sourcesNote) page.append(el('p', { class: 'small muted' }, VO.meta.sourcesNote));
    const ol = el('ol', { class: 'refs' });
    Object.entries(VO.meta.sources).filter(([, s]) => s.lit).sort((a, b) => a[1].n - b[1].n).forEach(([k, s]) => {
      ol.append(el('li', {}, s.full, ' ', el('a', { href: s.url, target: '_blank', rel: 'noopener' }, 'Открыть в ЭБС'),
        usedIn[k] ? el('div', { class: 'small muted' }, 'Используется в вопросах: ', usedIn[k].map((n, i) => [i ? ', ' : '', el('a', { href: '#q-' + n }, n)])) : null));
    });
    const own = Object.entries(VO.meta.sources).filter(([, s]) => !s.lit);
    page.append(ol);
    if (own.length) page.append(el('h2', {}, 'Материалы курса'),
      el('ul', {}, own.map(([k, s]) => el('li', {}, s.full, usedIn[k] ? el('span', { class: 'small muted' }, ' — вопросы: ' + usedIn[k].join(', ')) : null))));
    return page;
  };

  // ---------- calculators ----------
  V.calc = function (id) {
    const page = el('div', { class: 'page' });
    const c = VO.calcs[id];
    if (!c) {
      page.append(el('h1', {}, 'Расчёты'), el('ul', {}, Object.values(VO.calcs).map(x => el('li', {}, el('a', { href: '#calc-' + x.id }, x.title), x.note ? el('span', { class: 'muted small' }, ' — ' + x.note) : null))));
      return page;
    }
    page.append(el('h1', {}, c.title));
    const root = el('div', {});
    page.append(root);
    c.render(root);
    return page;
  };

  // ---------- settings ----------
  V.prefs = function () {
    const page = el('div', { class: 'page' });
    const date = el('input', { type: 'date', class: 'answer-input', value: VO.store.get('examDate', VO.meta.examDate) });
    date.onchange = () => { VO.store.set('examDate', date.value); VO.app.render(); };
    const area = el('textarea', { class: 'answer-input', rows: 5, placeholder: 'Сюда вставляется текст прогресса с другого устройства' });
    const msg = el('p', { class: 'small muted' });
    page.append(el('h1', {}, 'Настройки и прогресс'),
      el('h3', {}, 'Дата: ' + (VO.exam('name') || 'экзамен')), date,
      el('h3', {}, 'Перенос прогресса на другое устройство'),
      el('p', { class: 'small' }, 'Нажми «Скопировать прогресс», перешли текст себе, на другом устройстве вставь его в поле и нажми «Загрузить».'),
      el('div', { class: 'btn-row' },
        el('button', { class: 'btn', onclick: () => { const t = JSON.stringify(VO.store.exportAll()); area.value = t; try { navigator.clipboard.writeText(t); msg.textContent = 'Скопировано.'; } catch (e) { msg.textContent = 'Текст в поле ниже — скопируй вручную.'; } } }, 'Скопировать прогресс'),
        el('button', { class: 'btn', onclick: () => { try { VO.store.importAll(JSON.parse(area.value)); msg.textContent = 'Загружено.'; VO.app.render(); } catch (e) { msg.textContent = 'Не получилось прочитать текст.'; } } }, 'Загрузить из вставленного текста')),
      area, msg,
      el('h3', {}, 'Сброс'),
      el('button', { class: 'btn', onclick: () => {
        if (!confirm('Сбросить статусы вопросов, карточки и результаты тестов?')) return;
        ['status', 'sr', 'quiz', 'lastTicket'].forEach(k => VO.store.set(k, k === 'lastTicket' ? null : {}));
        VO.app.render();
      } }, 'Сбросить прогресс'));
    return page;
  };
})();
