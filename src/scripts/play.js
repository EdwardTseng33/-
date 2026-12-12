// 招牌互動：可以親手回答的課堂、班級人數滑桿、見證卡堆、角色反應、粉筆灰、彩紙。
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

/* ---------- 彩紙 ---------- */
const COLORS = ['#ffc53d', '#4aa3ff', '#4ccb58', '#c98bf2', '#e56d58', '#ffffff'];
export function confetti(target, n = 26) {
  if (reduce || !target) return;
  const r = target.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'confetti';
  box.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const a = Math.random() * Math.PI * 2;
    const d = 90 + Math.random() * 170;
    p.style.background = COLORS[i % COLORS.length];
    p.style.borderRadius = ['50%', '3px', '60% 40% 55% 45%'][i % 3];
    p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px');
    p.style.setProperty('--y', (Math.sin(a) * d - 60).toFixed(0) + 'px');
    p.style.setProperty('--r', (Math.random() * 540 - 270).toFixed(0) + 'deg');
    p.style.setProperty('--t', (0.8 + Math.random() * 0.6).toFixed(2) + 's');
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1700);
}

/* ---------- 角色：點一下會跳 ---------- */
document.addEventListener('click', (e) => {
  const m = e.target.closest && e.target.closest('[data-mascot]');
  if (!m || reduce) return;
  m.classList.remove('hop');
  void m.offsetWidth;
  m.classList.add('hop');
});

/* ---------- 粉筆灰：游標每走一小段，掉一粒粉 ---------- */
if (fine && !reduce) {
  const layer = document.createElement('div');
  layer.className = 'dust';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const TINTS = ['#f0bea6', '#fbe0d2', '#e8735c', '#fdede4'];
  let lx = null;
  let ly = null;
  let live = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (lx == null) {
        lx = e.clientX;
        ly = e.clientY;
        return;
      }
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      if (dx * dx + dy * dy < 169 || live > 26) return;
      lx = e.clientX;
      ly = e.clientY;
      const n = document.createElement('span');
      const s = 2 + Math.random() * 3.4;
      n.style.cssText = `left:${e.clientX - 4 + Math.random() * 8 - 4}px;top:${e.clientY - 2 + Math.random() * 8 - 4}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;background:${TINTS[(Math.random() * 4) | 0]};--dx:${(Math.random() * 16 - 8).toFixed(1)}px;--dy:${(10 + Math.random() * 16).toFixed(1)}px;animation-duration:${(520 + Math.random() * 420).toFixed(0)}ms`;
      live++;
      n.addEventListener('animationend', () => {
        n.remove();
        live--;
      });
      layer.appendChild(n);
    },
    { passive: true },
  );
}

/* ---------- 主視覺：換你回答的一堂課 ---------- */
const LESSON = [
  {
    ask: '先不急著算。你覺得下一步要做什麼？',
    opts: [
      { t: '兩邊同時減 6', ok: true, say: '對！等號兩邊要保持一樣重，所以 6 要一起拿走。' },
      { t: '兩邊同時除以 2', say: '可以，但 6 也要一起除。有沒有更省事的做法？', note: '除法的時機' },
      { t: '我卡住了', say: '沒關係，換個方式看。把 6 元的筆記本先拿走，兩邊還一樣重嗎？', note: '讀題找已知數', hint: true },
    ],
  },
  {
    ask: '2 枝筆一共 8 元。那一枝呢？',
    opts: [
      { t: 'x = 4', ok: true, say: '答對了！代回去檢查：2 × 4 + 6 = 14。' },
      { t: 'x = 6', say: '代回去看看：2 × 6 + 6 = 18，不是 14。再想一下？', note: '驗算的習慣' },
      { t: 'x = 16', say: '16 是 8 的兩倍。現在是要把 8 元分給 2 枝筆喔。', note: '乘除的方向' },
    ],
  },
];

$$('[data-lesson]').forEach((root) => {
  const lines = $$('[data-lines] > div', root);
  const sayBox = $('[data-say]', root);
  const say = $('span', sayBox);
  const ans = $('[data-ans]', root);
  const opts = $('[data-opts]', root);
  const ta = $('[data-ta]', root);
  const rep = $('[data-report]', root);
  const repText = $('[data-report-text]', root);
  const eq = $('[data-eq]', root);
  const tot = $('[data-eq-tot]', root);
  const clock = $('[data-clock]', root);
  const you = $('[data-you]', root);
  const board = $('.board', root);
  let step = 0;
  let notes = [];
  let busy = false;
  let user = false;
  let demo = 0;
  let since = Date.now();
  let typing = 0;

  root.classList.add('is-live');
  ans.hidden = false;

  // 課堂時鐘與「停在這一步」計時
  let sec = 24 * 60 + 18;
  setInterval(() => {
    sec++;
    clock.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    if (step < LESSON.length && !busy) {
      const s = Math.floor((Date.now() - since) / 1000);
      ta.textContent = '停在這一步 0:' + String(Math.min(s, 59)).padStart(2, '0');
    }
  }, 1000);

  const type = async (text) => {
    const my = ++typing;
    sayBox.classList.remove('pop');
    void sayBox.offsetWidth;
    sayBox.classList.add('pop');
    if (reduce) {
      say.textContent = text;
      return;
    }
    // 老師講話時，旁邊的畫面先退後，視線只留在黑板
    root.classList.add('is-typing');
    say.textContent = '';
    for (let i = 1; i <= text.length; i++) {
      if (my !== typing) return;
      say.textContent = text.slice(0, i);
      await wait(26);
    }
    root.classList.remove('is-typing');
  };
  const show = (n) => lines.forEach((l, i) => l.classList.toggle('is-on', i <= n));

  const renderOpts = (list) => {
    opts.textContent = '';
    list.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ans__b';
      b.textContent = o.t;
      b.dataset.i = String(i);
      if (o.used) b.disabled = true;
      opts.appendChild(b);
    });
  };
  const renderDone = () => {
    opts.textContent = '';
    const a = document.createElement('a');
    a.className = 'ans__b ans__b--go';
    a.href = '#book';
    a.textContent = '預約一堂真的體驗課';
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'ans__b';
    again.dataset.again = '1';
    again.textContent = '再玩一次';
    opts.append(a, again);
  };

  const start = async () => {
    step = 0;
    notes = [];
    LESSON.forEach((s) => s.opts.forEach((o) => (o.used = false)));
    show(0);
    eq.classList.remove('is-cut', 'is-hint', 'is-done');
    tot.textContent = '14 元';
    rep.classList.remove('is-on');
    root.classList.remove('is-done');
    $('.ans__k', ans).textContent = '換你當小安';
    busy = true;
    renderOpts(LESSON[0].opts);
    opts.classList.add('is-busy');
    await type(LESSON[0].ask);
    opts.classList.remove('is-busy');
    busy = false;
    since = Date.now();
  };

  const choose = async (i) => {
    if (busy || step >= LESSON.length) return;
    const o = LESSON[step].opts[i];
    if (!o || o.used) return;
    busy = true;
    opts.classList.add('is-busy');
    const btn = $(`[data-i="${i}"]`, opts);
    if (o.ok) {
      btn.classList.add('is-ok');
      const pal = $('[data-mascot]', root);
      if (pal && !reduce) {
        pal.classList.remove('hop');
        void pal.offsetWidth;
        pal.classList.add('hop');
      }
      ta.textContent = step === 0 ? '第 1 步：自己想到了' : '第 2 步：答對了';
      if (step === 0) {
        show(1);
        eq.classList.remove('is-hint');
        eq.classList.add('is-cut');
        await type(o.say);
        await wait(500);
        tot.textContent = '8 元';
        show(2);
        await wait(700);
        step = 1;
        renderOpts(LESSON[1].opts);
        await type(LESSON[1].ask);
      } else {
        show(3);
        eq.classList.add('is-done');
        confetti(board);
        await type(o.say);
        step = 2;
        root.classList.add('is-done');
        repText.textContent = notes.length ? '卡過：' + notes.join('、') + '。下堂課從這裡開始。' : '一次就解出來了。下堂課挑戰應用題列式。';
        rep.classList.add('is-on');
        ta.textContent = '已寫進課後報告';
        $('.ans__k', ans).textContent = '這就是一對一';
        renderDone();
      }
    } else {
      btn.classList.add('is-no');
      const pal = $('[data-mascot]', root);
      if (pal && !reduce) {
        pal.classList.remove('think');
        void pal.offsetWidth;
        pal.classList.add('think');
      }
      o.used = true;
      if (o.note && !notes.includes(o.note)) notes.push(o.note);
      ta.textContent = '記下：' + o.note;
      if (o.hint) eq.classList.add('is-hint');
      await type(o.say);
      btn.disabled = true;
    }
    opts.classList.remove('is-busy');
    busy = false;
    since = Date.now();
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('.ans__b');
    if (!b) return;
    user = true;
    demo++;
    you.textContent = '你（小安）';
    if (b.dataset.again) start();
    else if (b.dataset.i != null) choose(+b.dataset.i);
  });

  // 示範模式：沒有人動手時，自己走一遍「卡住 → 換個講法 → 懂了」
  const runDemo = async () => {
    const my = ++demo;
    const alive = () => my === demo && !user;
    const press = async (i) => {
      const b = $(`[data-i="${i}"]`, opts);
      if (!b) return;
      b.classList.add('is-auto');
      await wait(900);
      if (!alive()) {
        b.classList.remove('is-auto');
        return;
      }
      await choose(i);
    };
    while (alive()) {
      await wait(3800);
      if (!alive()) return;
      await press(2);
      await wait(1600);
      if (!alive()) return;
      await press(0);
      await wait(1400);
      if (!alive()) return;
      await press(0);
      await wait(6500);
      if (!alive()) return;
      await start();
    }
  };

  start().then(() => {
    if (reduce) return;
    if (!('IntersectionObserver' in window)) return runDemo();
    let on = false;
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        if (e.isIntersecting && !on && !user) {
          on = true;
          runDemo();
        } else if (!e.isIntersecting && on) {
          on = false;
          demo++;
        }
      }),
    ).observe(root);
  });
});

/* ---------- 班級人數滑桿：50 分鐘 ÷ 人數 ---------- */
$$('[data-att]').forEach((root) => {
  const range = $('[data-att-range]', root);
  const out = $('[data-att-out]', root);
  const sub = $('[data-att-sub]', root);
  const num = $('[data-att-n]', root);
  const kids = $$('.att__kids i', root);
  const say = $('[data-att-say]', root);
  const MAX = +range.max;
  let touched = false;
  let cur = MAX;
  let gi = 0;
  let gazing = false;
  let gt = 0;
  // 老師的視線：6 秒看完全班一輪，每個人被看到 6 ÷ 人數 秒；一對一時一直停在孩子身上
  const gaze = () => {
    clearTimeout(gt);
    if (!gazing) return;
    kids.forEach((k) => k.classList.remove('is-lit'));
    gi = cur === 1 ? 0 : (gi + 1) % cur;
    kids[gi].classList.add('is-lit');
    gt = setTimeout(gaze, Math.max(140, 6000 / cur));
  };
  const fmt = (n) => {
    if (n === 1) return '50 分鐘';
    const s = Math.round(3000 / n);
    const m = Math.floor(s / 60);
    return (m ? m + ' 分 ' : '') + (s % 60 ? (s % 60) + ' 秒' : m ? '' : '0 秒');
  };
  const set = (n) => {
    n = Math.max(1, Math.min(MAX, Math.round(n)));
    cur = n;
    range.value = String(n);
    num.textContent = String(n);
    out.textContent = fmt(n).trim();
    sub.textContent =
      n === 1
        ? '一對一，50 分鐘全部是他的。卡在哪一步，老師當下就看見。'
        : n <= 10
          ? `小班 ${n} 人，老師輪一圈回來，他可能已經卡住好幾分鐘。`
          : `${n} 個人的教室，老師的 50 分鐘要分給 ${n} 個人。`;
    const line = n === 1 ? '我看到你停在第 3 題了，我們一起看。' : n <= 10 ? '等我一下，老師馬上過去你那邊。' : '有問題的同學，下課再來問老師。';
    if (say && say.textContent !== line) {
      say.textContent = line;
      say.classList.remove('pop');
      void say.offsetWidth;
      say.classList.add('pop');
    }
    kids.forEach((k, i) => k.classList.toggle('is-off', i >= n));
    root.style.setProperty('--f', (1 / n).toFixed(4));
    root.style.setProperty('--s', (1 + Math.pow(1 - (n - 1) / (MAX - 1), 2) * 2.2).toFixed(3));
    root.style.setProperty('--p', (((n - 1) / (MAX - 1)) * 100).toFixed(1) + '%');
    root.classList.toggle('is-one', n === 1);
    $$('[data-att-set]', root).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.attSet === n)));
  };
  range.addEventListener('input', () => {
    touched = true;
    set(+range.value);
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-att-set]');
    if (!b) return;
    touched = true;
    sweep(+range.value, +b.dataset.attSet, 600);
  });
  const sweep = (from, to, dur) => {
    if (reduce) return set(to);
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      set(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  set(MAX);
  if (reduce) {
    set(1);
    kids[0].classList.add('is-lit');
  } else if ('IntersectionObserver' in window) {
    let first = true;
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          gazing = e.isIntersecting;
          if (!gazing) return;
          gaze();
          if (!first) return;
          first = false;
          // 先讓視線在 30 人的教室掃過一段，再自己拉到一對一
          setTimeout(() => !touched && sweep(MAX, 1, 2600), 3200);
        }),
      { threshold: 0.45 },
    ).observe(root);
  }
});

/* ---------- 見證卡堆：拖走最上面那張，或用箭頭換 ---------- */
$$('[data-deck]').forEach((root) => {
  const cards = $$('.deck__card', root);
  const count = $('[data-deck-n]', root);
  const ROT = [0, -3.2, 2.6, -2, 3, -1.4];
  let order = cards.map((_, i) => i);
  const layout = () => {
    order.forEach((ci, r) => {
      const c = cards[ci];
      c.style.setProperty('--r', String(Math.min(r, 3)));
      c.style.setProperty('--rot', ROT[r % ROT.length] + 'deg');
      c.style.zIndex = String(20 - r);
      c.classList.toggle('is-top', r === 0);
      c.classList.toggle('is-deep', r > 3);
      c.setAttribute('aria-hidden', r === 0 ? 'false' : 'true');
      c.style.transform = '';
      c.style.opacity = '';
    });
    count.textContent = String(order[0] + 1);
  };
  const next = (dir = 1) => {
    const c = cards[order[0]];
    if (reduce) {
      order.push(order.shift());
      return layout();
    }
    c.style.transition = 'transform .32s cubic-bezier(.4,0,.2,1), opacity .32s';
    c.style.transform = `translate(${dir * 130}%, -6%) rotate(${dir * 18}deg)`;
    c.style.opacity = '0';
    setTimeout(() => {
      c.style.transition = 'none';
      order.push(order.shift());
      layout();
      void c.offsetWidth;
      c.style.transition = '';
    }, 300);
  };
  const prev = () => {
    order.unshift(order.pop());
    layout();
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-deck-go]');
    if (!b) return;
    if (+b.dataset.deckGo > 0) next(1);
    else prev();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') next(1);
    if (e.key === 'ArrowLeft') prev();
  });
  let drag = null;
  root.addEventListener('pointerdown', (e) => {
    const c = e.target.closest('.deck__card.is-top');
    if (!c || e.button) return;
    drag = { c, x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(drag.dx) < 8) return;
    if (!drag.moved) {
      // 直向滑動讓給頁面捲動
      if (Math.abs(drag.dy) > Math.abs(drag.dx)) {
        drag = null;
        return;
      }
      drag.moved = true;
      drag.c.setPointerCapture(drag.id);
      drag.c.style.transition = 'none';
    }
    drag.c.style.transform = `translate(${drag.dx}px, ${drag.dy * 0.3}px) rotate(${drag.dx * 0.05}deg)`;
  });
  const end = () => {
    if (!drag) return;
    const { c, dx, moved } = drag;
    drag = null;
    if (!moved) return;
    c.style.transition = '';
    if (Math.abs(dx) > 90) next(dx > 0 ? 1 : -1);
    else c.style.transform = '';
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  layout();
});

/* ---------- 時間軸：線跟著捲動往前畫，畫到哪一格，哪一格才亮起來 ---------- */
$$('.tl').forEach((root) => {
  const cards = $$('.tl__c', root);
  if (reduce || !cards.length) return;
  root.classList.add('is-scrub');
  const wide = window.matchMedia('(min-width: 1001px)');
  const rail = window.matchMedia('(max-width: 640px)');
  const upd = () => {
    const r = root.getBoundingClientRect();
    const vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    if (wide.matches) {
      // 桌機：整條線的進度由捲動位置決定
      const p = Math.max(0, Math.min(1, (vh * 0.86 - r.top) / (vh * 0.56)));
      root.style.setProperty('--tl', p.toFixed(3));
      cards.forEach((c, i) => c.classList.toggle('is-at', p >= ((i + 0.5) / cards.length) * 0.94));
    } else if (rail.matches) {
      // 手機：滑到哪一張，就亮到哪一張
      const mid = r.left + r.width / 2;
      let at = 0;
      cards.forEach((c, i) => {
        const b = c.getBoundingClientRect();
        if (b.left < mid) at = i;
      });
      cards.forEach((c, i) => c.classList.toggle('is-at', i <= at));
    } else {
      // 平板：兩欄，各自進到畫面才亮
      cards.forEach((c) => c.classList.toggle('is-at', c.getBoundingClientRect().top < vh * 0.78));
    }
  };
  window.addEventListener('scroll', upd, { passive: true });
  window.addEventListener('resize', upd);
  root.addEventListener('scroll', upd, { passive: true });
  upd();
});

/* ---------- 黑板粉筆線：固定種子的流場，游標靠近時線會繞開 ---------- */
$$('[data-chalk]').forEach((sec) => {
  if (reduce || !('IntersectionObserver' in window)) return;
  const cv = document.createElement('canvas');
  cv.className = 'chalk';
  cv.setAttribute('aria-hidden', 'true');
  sec.prepend(cv);
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  // 固定種子：每次進來，線的走向都一樣，是這個品牌自己的紋理
  let seed = 5030;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const TINT = ['255,255,255', '255,255,255', '251,224,210', '255,197,61'];
  let W = 0;
  let H = 0;
  let pts = [];
  let mx = -9999;
  let my = -9999;
  let on = false;
  let raf = 0;
  const spawn = (p) => {
    p.x = rnd() * W;
    p.y = rnd() * H;
    p.life = 60 + rnd() * 160;
    p.c = TINT[(rnd() * TINT.length) | 0];
    return p;
  };
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = sec.clientWidth;
    H = sec.clientHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 手機少畫一點
    const n = W < 760 ? 50 : 180;
    pts = Array.from({ length: n }, () => spawn({}));
  };
  const frame = (t) => {
    // 用「擦掉」的方式讓舊線變淡，底色交給區塊自己
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    for (const p of pts) {
      let a = Math.sin(p.x * 0.0042 + t * 0.00018) * 1.3 + Math.cos(p.y * 0.0061 - t * 0.00013) * 1.3;
      const dx = p.x - mx;
      const dy = p.y - my;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 170) a = a + (Math.atan2(dy, dx) - a) * (1 - d / 170);
      const nx = p.x + Math.cos(a) * 1.5;
      const ny = p.y + Math.sin(a) * 1.5;
      const al = 0.08 + (Math.min(p.life, 40) / 40) * 0.16;
      ctx.strokeStyle = 'rgba(' + p.c + ',' + al.toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      p.x = nx;
      p.y = ny;
      p.life -= 1;
      if (p.life < 0 || nx < -10 || ny < -10 || nx > W + 10 || ny > H + 10) spawn(p);
    }
    if (on) raf = requestAnimationFrame(frame);
  };
  size();
  window.addEventListener('resize', size);
  sec.addEventListener('pointermove', (e) => {
    const r = sec.getBoundingClientRect();
    mx = e.clientX - r.left;
    my = e.clientY - r.top;
  });
  sec.addEventListener('pointerleave', () => {
    mx = -9999;
    my = -9999;
  });
  // 只在看得到的時候跑
  new IntersectionObserver((es) =>
    es.forEach((e) => {
      if (e.isIntersecting && !on) {
        if (sec.clientHeight !== H || sec.clientWidth !== W) size();
        on = true;
        raf = requestAnimationFrame(frame);
      } else if (!e.isIntersecting && on) {
        on = false;
        cancelAnimationFrame(raf);
      }
    }),
  ).observe(sec);
});
