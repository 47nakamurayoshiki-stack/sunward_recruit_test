/* サンワード証券 採用サイト main.js */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- FV シーケンス: 1 背景のみ → 2 コンテンツ → 3 キャッチ → 4 写真ズーム ---------- */
  function startFV() {
    if (reduce) { doc.classList.add('is-fv-2', 'is-fv-3', 'is-splash-out'); return; }
    // PC: ロゴ演出(スプラッシュ) → FVシーケンス
    var base = 0;
    if (doc.classList.contains('has-splash')) {
      requestAnimationFrame(function () { doc.classList.add('is-splash-in'); });
      setTimeout(function () { doc.classList.add('is-splash-out'); }, 1900);
      base = 2300;
    }
    setTimeout(function () { doc.classList.add('is-fv-2'); }, base + 700);
    setTimeout(function () { doc.classList.add('is-fv-3'); }, base + 2300);
  }
  var fvStarted = false;
  function startOnce() { if (fvStarted) return; fvStarted = true; startFV(); }
  if (document.readyState === 'complete') startOnce();
  else window.addEventListener('load', startOnce);
  // 読み込みが遅い場合の保険
  setTimeout(startOnce, 3000);

  /* ---------- スクロール連動リビール ---------- */
  var targets = [].slice.call(document.querySelectorAll('.js-reveal'));
  targets.forEach(function (el) {
    var d = el.getAttribute('data-delay');
    if (d) el.style.setProperty('--d', (parseInt(d, 10) / 1000) + 's');
  });
  // clip-path で隠す要素は IntersectionObserver が交差を検出できないため、位置判定で統一
  var counters = [].slice.call(document.querySelectorAll('.js-count'));
  var pending = targets.concat(counters.filter(function (c) { return targets.indexOf(c) < 0; }));
  var ticking = false;
  function check() {
    ticking = false;
    var vh = window.innerHeight || doc.clientHeight, line = vh * 0.92;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < line && r.bottom > 0) {
        var im = el.tagName === 'IMG' ? el : el.querySelector('img');
        if (im && !im.complete) return true; // 画像読み込み完了後に表示(唐突な出現を防ぐ)
        el.classList.add('is-inview');
        if (el.classList.contains('js-count')) countUp(el);
        el.querySelectorAll('.js-count').forEach(countUp);
        return false;
      }
      return true;
    });
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(check); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  window.addEventListener('load', req);
  document.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', req); });
  req();

  /* ---------- カウントアップ ---------- */
  function countUp(el) {
    if (el.__counted) return;
    el.__counted = true;
    var to = parseFloat(el.getAttribute('data-count'));
    if (isNaN(to)) return;
    var dec = (String(el.getAttribute('data-count')).split('.')[1] || '').length;
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    var dur = 1600, t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- ヘッダー: スクロール中は隠す / 静止で表示 ---------- */
  var header = document.getElementById('header');
  var IDLE = 350;
  var idleTimer = null, rafId = 0, lastY = getY(), lastMoveAt = 0;
  function getY() {
    return window.pageYOffset || doc.scrollTop || (document.body && document.body.scrollTop) || 0;
  }
  function showHeader() { header.classList.remove('is-hide'); }
  function hideHeader() {
    if (doc.classList.contains('is-nav-open')) return;
    if (getY() > 10) header.classList.add('is-hide');
  }
  function onMove() {
    var y = getY();
    header.classList.toggle('is-solid', y > 80);
    hideHeader();
    lastMoveAt = Date.now();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (Date.now() - lastMoveAt >= IDLE - 20) { showHeader(); } }, IDLE);
    if (y <= 10) showHeader();
  }
  // iOS Safari はスクロール(慣性含む)中に scroll イベントが間引かれるため、
  // スクロール開始後は rAF でスクロール位置を監視して「動いている間」を判定する
  function poll() {
    var y = getY();
    if (Math.abs(y - lastY) > 0) { lastY = y; onMove(); }
    if (Date.now() - lastMoveAt < 1200) rafId = requestAnimationFrame(poll); else rafId = 0;
  }
  function startPoll() {
    lastMoveAt = Date.now();
    if (!rafId) { lastY = getY(); rafId = requestAnimationFrame(poll); }
  }
  window.addEventListener('scroll', function () { lastY = getY(); onMove(); startPoll(); }, { passive: true });
  document.addEventListener('scroll', function () { onMove(); startPoll(); }, { passive: true, capture: true });
  window.addEventListener('touchstart', startPoll, { passive: true });
  window.addEventListener('touchmove', function () { startPoll(); hideHeader(); }, { passive: true });
  window.addEventListener('wheel', startPoll, { passive: true });

  /* ---------- グローバルナビ ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var gnav = document.getElementById('gnav');
  function setNav(open) {
    doc.classList.toggle('is-nav-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    gnav.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) showHeader();
  }
  menuBtn.addEventListener('click', function () { setNav(!doc.classList.contains('is-nav-open')); });
  gnav.addEventListener('click', function (e) {
    if (e.target.closest('a[href^="#"]')) setNav(false);
    if (e.target.closest('[data-modal-open]')) setNav(false);
  });

  /* ---------- スムーススクロール ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    var t = id === '#top' ? document.body : document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    var y = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- モーダル ---------- */
  var openModal = null, lastFocus = null;
  var FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function lockScroll(lock) {
    if (lock) {
      var sbw = window.innerWidth - doc.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = sbw + 'px';
      doc.style.setProperty('--sbw', sbw + 'px');
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      doc.style.removeProperty('--sbw');
    }
  }
  function open(id) {
    var m = document.getElementById('modal-' + id);
    if (!m) return;
    if (openModal) close(true);
    lastFocus = document.activeElement;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    var sc = m.querySelector('.modal__scroll'); if (sc) sc.scrollTop = 0;
    lockScroll(true);
    openModal = m;
    setTimeout(function () { m.querySelector('.modal__panel').focus({ preventScroll: true }); }, 50);
  }
  function close(keepLock) {
    if (!openModal) return;
    openModal.classList.remove('is-open');
    openModal.setAttribute('aria-hidden', 'true');
    openModal = null;
    if (!keepLock) {
      lockScroll(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-modal-open]');
    if (o) { e.preventDefault(); open(o.getAttribute('data-modal-open')); return; }
    if (openModal && e.target.closest('[data-modal-close]')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (!openModal) { if (e.key === 'Escape' && doc.classList.contains('is-nav-open')) setNav(false); return; }
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      var f = [].slice.call(openModal.querySelectorAll(FOCUSABLE));
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === openModal.querySelector('.modal__panel'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- フォーム検証 (未記入時: 送信ボタン上に赤字で表示) ---------- */
  document.querySelectorAll('[data-form]').forEach(function (form) {
    var err = form.querySelector('.form__error');
    var done = form.querySelector('.form__done');
    function holder(el) { return el.closest('.f-row') || el.closest('.f-agree'); }
    function validate() {
      var ok = true;
      form.querySelectorAll('.is-error').forEach(function (h) { h.classList.remove('is-error'); });
      form.querySelectorAll('input,select,textarea').forEach(function (el) {
        if (!el.checkValidity()) { ok = false; var h = holder(el); if (h) h.classList.add('is-error'); }
      });
      return ok;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) {
        err.hidden = false;
        var first = form.querySelector('.is-error input,.is-error select,.is-error textarea');
        if (first) first.focus({ preventScroll: false });
        return;
      }
      err.hidden = true;
      // TODO: ここで実際の送信処理(fetch / フォームサービス)を実装してください
      done.hidden = false;
      form.querySelectorAll('.btn-pill, .f-row, .f-agree, .f-note').forEach(function (n) { n.style.display = 'none'; });
    });
    form.addEventListener('input', function (e) {
      var h = holder(e.target);
      if (h && h.classList.contains('is-error') && e.target.checkValidity()) h.classList.remove('is-error');
      if (!form.querySelector('.is-error')) err.hidden = true;
    });
    form.addEventListener('change', function (e) {
      var h = holder(e.target);
      if (h && h.classList.contains('is-error') && e.target.checkValidity()) h.classList.remove('is-error');
      if (!form.querySelector('.is-error')) err.hidden = true;
    });
  });
})();
