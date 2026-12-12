// OneClass 官網互動。全部用 data 屬性掛載，沒有 JS 時內容仍可閱讀。
import { confetti } from './play.js';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get(k, d) {
    try {
      const v = sessionStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

/* ---------- 進場與數字 ---------- */
function countUp(n) {
  const end = parseInt(n.dataset.count, 10) || 0;
  if (reduce) return;
  const t0 = performance.now();
  const dur = 1300;
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    n.textContent = Math.round(end * e).toLocaleString('en-US');
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const io =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            e.target.classList.add('in');
            $$('[data-count]', e.target).forEach(countUp);
          }),
        { threshold: 0.12 },
      )
    : null;
$$('[data-rv]').forEach((n) => {
  if (n.dataset.rv) n.style.setProperty('--d', n.dataset.rv + 'ms');
  if (io) io.observe(n);
  else n.classList.add('in');
});

/* ---------- 行動版選單 ---------- */
const sheet = $('[data-sheet]');
if (sheet) {
  const openBtn = $('[data-menu-open]');
  const setOpen = (on) => {
    sheet.classList.toggle('is-open', on);
    openBtn.setAttribute('aria-expanded', String(on));
    document.body.style.overflow = on ? 'hidden' : '';
    if (on) $('[data-menu-close]', sheet).focus();
    else openBtn.focus();
  };
  openBtn.addEventListener('click', () => setOpen(true));
  $('[data-menu-close]', sheet).addEventListener('click', () => setOpen(false));
  $$('a', sheet).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) setOpen(false);
  });
}

/* ---------- 手機底部預約列：過了主視覺才出現，表單在畫面上時收起 ---------- */
const dock = $('[data-dock]');
function dockUpdate() {
  if (!dock) return;
  const page = $('main:not([hidden])');
  const hide = page && page.dataset.page === 'trial';
  const blockers = $$('[data-dock-hide]').some((n) => {
    if (n.closest('[hidden]')) return false;
    const r = n.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  });
  dock.classList.toggle('is-on', !hide && !blockers && window.scrollY > 520);
}
window.addEventListener('scroll', dockUpdate, { passive: true });
window.addEventListener('resize', dockUpdate);

/* ---------- 分頁 ---------- */
$$('[data-tabs]').forEach((root) => {
  const tabs = $$('[role="tab"]', root);
  const panels = $$('[role="tabpanel"]', root);
  let cur = 0;
  const pick = (i, focus) => {
    cur = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    panels.forEach((p, j) => {
      p.hidden = j !== i;
      p.classList.toggle('is-in', j === i);
    });
    if (focus) tabs[i].focus();
  };
  // 自動輪播：使用者一互動就停，離開畫面也停
  const every = +root.dataset.auto || 0;
  let timer = null;
  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
    root.classList.remove('is-auto');
  };
  if (every && !reduce && 'IntersectionObserver' in window) {
    root.style.setProperty('--auto', every + 'ms');
    let dead = false;
    const kill = () => {
      dead = true;
      stop();
    };
    ['pointerdown', 'keydown', 'focusin'].forEach((ev) => root.addEventListener(ev, kill, { once: true }));
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (dead) return;
          if (e.isIntersecting && !timer) {
            root.classList.add('is-auto');
            timer = setInterval(() => pick((cur + 1) % tabs.length), every);
          } else if (!e.isIntersecting) stop();
        }),
      { threshold: 0.4 },
    ).observe(root);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick((i + d + tabs.length) % tabs.length, true);
    });
  });
});

/* ---------- 選課器：首頁與預約頁共用同一份選擇 ---------- */
const pick = store.get('oc-pick', { g: 2, s: 2 });
const pickers = $$('[data-picker]');
function renderPick(animate) {
  pickers.forEach((root) => {
    const d = JSON.parse(root.dataset.picker);
    $$('[data-g]', root).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.g === pick.g)));
    $$('[data-s]', root).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s === pick.s)));
    const plan = $('.plan', root);
    if (!plan) return;
    $('[data-plan-head]', plan).textContent = d.grades[pick.g] + '｜' + d.subjects[pick.s];
    $('[data-plan-g]', plan).textContent = d.gradeTips[pick.g];
    $('[data-plan-s]', plan).textContent = d.subjectTips[pick.s];
    $$('[data-plan-m]', plan).forEach((m) => (m.hidden = m.dataset.planM !== d.mascots[pick.s]));
    if (animate && !reduce) {
      plan.classList.remove('pop');
      void plan.offsetWidth;
      plan.classList.add('pop');
    }
  });
  const first = pickers[0];
  if (first) {
    const d = JSON.parse(first.dataset.picker);
    $$('[data-pick-title]').forEach((n) => (n.textContent = d.grades[pick.g] + '｜' + d.subjects[pick.s] + ' 一對一體驗課'));
  }
}
pickers.forEach((root) => {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-g],[data-s]');
    if (!b) return;
    if (b.dataset.g != null) pick.g = +b.dataset.g;
    else pick.s = +b.dataset.s;
    store.set('oc-pick', pick);
    renderPick(true);
  });
});
renderPick(false);

/* ---------- 多選膠囊（可上課的日子、時段） ---------- */
$$('[data-multi]').forEach((root) => {
  const note = root.dataset.note ? $(root.dataset.note) : null;
  const update = () => {
    if (!note) return;
    const on = $$('[aria-pressed="true"]', root).map((b) => b.dataset.v);
    note.textContent = on.length ? root.dataset.fmt.replace('{}', on.join('、')) : root.dataset.empty;
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    update();
  });
  update();
});

/* ---------- 預約表單與步驟 ---------- */
function validate(form) {
  let ok = true;
  $$('[data-req]', form).forEach((inp) => {
    const v = inp.value.trim();
    const bad = inp.dataset.req === 'phone' ? !/^0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{3,4}$/.test(v) : v.length < 1;
    inp.setAttribute('aria-invalid', String(bad));
    const err = $('#' + inp.getAttribute('aria-describedby'));
    if (err) err.hidden = !bad;
    if (bad && ok) inp.focus();
    if (bad) ok = false;
  });
  return ok;
}
$$('[data-trial]').forEach((root) => {
  const form = $('form', root);
  const done = $('[data-done]', root);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    const name = $('[name="name"]', form).value.trim();
    $$('[data-done-name]', root).forEach((n) => (n.textContent = name));
    form.hidden = true;
    done.hidden = false;
    $$('[data-trial-hide]', root).forEach((n) => (n.hidden = true));
    // 先把「已收到」捲到畫面最上面，再放彩紙，確保家長看到的是結果而不是頁尾
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'start' });
    const m = $('[data-mascot]', done);
    requestAnimationFrame(() => {
      confetti(m || done, 34);
      if (m && !reduce) m.classList.add('hop');
    });
  });
  $$('[data-req]', form).forEach((inp) =>
    inp.addEventListener('input', () => {
      if (inp.getAttribute('aria-invalid') === 'true') validate(form);
    }),
  );
});
$$('[data-stepper]').forEach((root) => {
  const panels = $$('[data-step]', root);
  const marks = $$('[data-step-mark]', root);
  const go = (i) => {
    panels.forEach((p, j) => (p.hidden = j !== i));
    marks.forEach((m, j) => {
      m.classList.toggle('is-on', j === i);
      m.classList.toggle('is-done', j < i);
      if (j === i) m.setAttribute('aria-current', 'step');
      else m.removeAttribute('aria-current');
    });
    root.style.setProperty('--p', String(i / (panels.length - 1)));
    const h = $('h2', panels[i]);
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
    const r = root.getBoundingClientRect();
    if (r.top < 70) window.scrollTo({ top: window.scrollY + r.top - 90 });
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(+b.dataset.go);
  });
  go(0);
});

/* ---------- 篩選（老師、家長見證、常見問題） ---------- */
$$('[data-filter]').forEach((root) => {
  const items = $$('[data-tags]', root);
  const input = $('[data-filter-q]', root);
  const empty = $('[data-filter-empty]', root);
  const count = $('[data-filter-count]', root);
  let cat = '全部';
  const apply = () => {
    const q = input ? input.value.trim().toLowerCase() : '';
    let n = 0;
    items.forEach((it) => {
      const okCat = cat === '全部' || it.dataset.tags.split('|').includes(cat);
      const okQ = !q || it.textContent.toLowerCase().includes(q);
      it.hidden = !(okCat && okQ);
      if (okCat && okQ) n++;
    });
    if (empty) empty.hidden = n > 0;
    if (count) count.textContent = String(n);
  };
  $$('[data-cat]', root).forEach((b) =>
    b.addEventListener('click', () => {
      cat = b.dataset.cat;
      $$('[data-cat]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    }),
  );
  if (input) input.addEventListener('input', apply);
  apply();
});

/* ---------- 費用試算 ---------- */
$$('[data-calc]').forEach((root) => {
  const d = JSON.parse(root.dataset.calc);
  const st = { stage: '國中', per: 2, term: 1 };
  const fmt = (n) => 'NT$ ' + Math.round(n).toLocaleString('en-US');
  const out = {
    per: $('[data-out="per"]', root),
    month: $('[data-out="month"]', root),
    total: $('[data-out="total"]', root),
    weeks: $('[data-out="weeks"]', root),
    save: $('[data-out="save"]', root),
  };
  const render = () => {
    $$('[data-k]', root).forEach((b) => b.setAttribute('aria-pressed', String(String(st[b.dataset.k]) === b.dataset.v)));
    const t = d.terms[st.term];
    const unit = Math.round(d.base[st.stage] * (1 - t.off));
    out.per.textContent = fmt(unit);
    out.month.textContent = fmt(unit * st.per * 4);
    out.total.textContent = fmt(unit * t.lessons);
    out.weeks.textContent = String(Math.ceil(t.lessons / st.per));
    out.save.textContent = t.off ? '比體驗方案每堂省 ' + fmt(d.base[st.stage] * t.off).replace('NT$ ', 'NT$') : '不綁長約，先上一個月看看';
    if (!reduce) {
      out.per.classList.remove('pop');
      void out.per.offsetWidth;
      out.per.classList.add('pop');
    }
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    st[b.dataset.k] = b.dataset.k === 'stage' ? b.dataset.v : +b.dataset.v;
    render();
  });
  render();
});

/* ---------- 橫向課程列 ---------- */
$$('[data-rail-wrap]').forEach((root) => {
  const rail = $('[data-rail]', root);
  $$('[data-rail-go]', root).forEach((b) =>
    b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.railGo * (rail.firstElementChild.offsetWidth + 20), behavior: reduce ? 'auto' : 'smooth' })),
  );
});

/* ---------- 閱讀進度、視差、主視覺傾斜 ---------- */
const pars = $$('[data-par]');
let ticking = false;
function onScrollFx() {
  ticking = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  document.documentElement.style.setProperty('--read', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
  if (reduce) return;
  const vh = window.innerHeight;
  pars.forEach((n) => {
    const box = n.parentElement.getBoundingClientRect();
    if (box.bottom < -200 || box.top > vh + 200) return;
    const d = box.top + box.height / 2 - vh / 2;
    n.style.setProperty('--py', (d * +n.dataset.par).toFixed(1) + 'px');
  });
}
function requestFx() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(onScrollFx);
}
window.addEventListener('scroll', requestFx, { passive: true });
window.addEventListener('resize', requestFx);
requestFx();

const heroEl = $('.hero');
const stageEl = $('.live__stage');
if (heroEl && stageEl && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  heroEl.addEventListener('pointermove', (e) => {
    const r = stageEl.getBoundingClientRect();
    const x = clamp((e.clientX - (r.left + r.width / 2)) / r.width);
    const y = clamp((e.clientY - (r.top + r.height / 2)) / r.height);
    stageEl.style.setProperty('--ry', (x * 5).toFixed(2) + 'deg');
    stageEl.style.setProperty('--rx', (-y * 4).toFixed(2) + 'deg');
  });
  heroEl.addEventListener('pointerleave', () => {
    stageEl.style.setProperty('--ry', '0deg');
    stageEl.style.setProperty('--rx', '0deg');
  });
}

/* ---------- 展示用單頁路由：只在預覽版啟用（正式站是多頁） ---------- */
if (document.documentElement.dataset.preview) {
  const pages = $$('main[data-page]');
  const names = pages.map((p) => p.dataset.page);
  const show = (hash) => {
    const id = decodeURIComponent((hash || '').replace(/^#/, '')) || 'home';
    let page = pages.find((p) => p.dataset.page === id);
    let target = null;
    if (!page) {
      target = document.getElementById(id);
      page = target ? target.closest('main[data-page]') : pages[0];
    }
    pages.forEach((p) => (p.hidden = p !== page));
    document.title = page.dataset.title;
    const key = page.dataset.page;
    $$('[data-nav]').forEach((a) => {
      const on = key === a.dataset.nav || key.startsWith(a.dataset.nav + '-');
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
    dockUpdate();
    requestFx();
  };
  window.addEventListener('hashchange', () => show(location.hash));
  show(location.hash);
  void names;
}
dockUpdate();
