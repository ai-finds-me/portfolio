/* OO수학교습소 v5 (포트폴리오 샘플) - 움직임과 버튼
   이 파일을 못 불러와도 모든 글은 보입니다. (글을 숨기는 .js 표시를 이 파일이 직접 붙이기 때문)
   목차: 0 준비 1 머리글·전체 메뉴 2 탭(학년별 수업, 알림·관리) 3 성적 변화 학년 버튼
         4 수업 모습 화살표 5 나타나기 + 숫자 세기 6 첫 화면 한눈에 보기 선 7 점 메뉴·위로 버튼 8 페이지 안 링크 */
(function () {
  'use strict';

  /* 0 준비 ------------------------------------------------------------ */
  var root = document.documentElement;
  window.mainReady = true;  // index.html 맨 앞의 안전장치에 알림
  root.classList.add('js');  // 글을 숨기는 rv-armed는 index.html 맨 앞에서만 붙임(늦게 와도 다시 숨기지 않게)
  // 안전장치: 2.5초 뒤에는 글을 숨기는 표시(rv-armed)를 떼어, 아직 안 나타난 글도 모두 보이게 함 (빈 공간 방지).
  // 이 줄은 맨 앞에 있어서 아래 코드에 오류가 나도 실행됩니다. 이후에는 글이 보이는 채로 살짝 떠오르는 움직임만 남습니다.
  setTimeout(function () { root.classList.remove('rv-armed'); }, 2500);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  /* 1 머리글·전체 메뉴 -------------------------------------------------- */
  var hd = document.querySelector('.hd');
  var menuBtn = document.querySelector('.menu-btn');
  var kv = document.querySelector('.kv');
  function setMenu(open) {
    hd.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.querySelector('.sr').textContent = open ? '전체 메뉴 닫기' : '전체 메뉴 열기';
  }
  if (hd && menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!hd.classList.contains('open')); });
    $$('.allmenu a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  }
  function onScroll() {
    if (!hd) return;
    var y = window.scrollY || window.pageYOffset;
    var kvBottom = kv ? kv.getBoundingClientRect().bottom : 0;
    hd.classList.toggle('on-kv', kvBottom > hd.offsetHeight + 10);
    hd.classList.toggle('scrolled', y > 10);
    if (toTop) toTop.classList.toggle('show', y > 600);
  }
  var toTop = document.querySelector('.to-top');
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* 2 탭: data-tabs 묶음의 버튼을 누르면 같은 묶음의 판 하나만 보임 ------- */
  $$('.tablist[data-tabs]').forEach(function (list) {
    var btns = $$('button[data-tab]', list);
    list.setAttribute('role', 'tablist');
    function select(i, focus) {
      btns.forEach(function (b, j) {
        var on = i === j;
        var panel = document.getElementById(b.getAttribute('data-tab'));
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        if (panel) panel.hidden = !on;
      });
      if (focus) btns[i].focus();
    }
    btns.forEach(function (b, i) {
      var panel = document.getElementById(b.getAttribute('data-tab'));
      b.setAttribute('role', 'tab');
      if (!b.id) b.id = 'tab-' + b.getAttribute('data-tab');
      b.setAttribute('aria-controls', b.getAttribute('data-tab'));
      if (panel) { panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', b.id); }
      b.addEventListener('click', function () { select(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % btns.length, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select((i - 1 + btns.length) % btns.length, true); }
      });
    });
    select(0);
  });

  /* 3 성적 변화 학년 버튼 ------------------------------------------------ */
  var fBtns = $$('.filter button');
  fBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      fBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $$('.ba').forEach(function (card) { card.hidden = !(f === 'all' || card.getAttribute('data-grade') === f); });
    });
  });

  /* 4 수업 모습 화살표 (태블릿 폭에서만 보임) ------------------------------ */
  $$('.rail-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var rail = document.getElementById(btn.getAttribute('data-rail'));
      if (!rail) return;
      var card = rail.querySelector('li');
      var step = card ? card.getBoundingClientRect().width + 16 : rail.clientWidth;
      rail.scrollBy({ left: step * Number(btn.getAttribute('data-dir')), behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* 5 나타나기 + 숫자 세기 ---------------------------------------------- */
  var rvs = $$('.rv');
  // 같은 부모 안의 .rv 는 0.1초씩 차례로
  rvs.forEach(function (el) {
    var sibs = $$(':scope > .rv', el.parentNode);
    var n = sibs.indexOf(el);
    if (n > 0 && n < 4) el.classList.add('d' + n);
  });
  function countUp(el) {
    var to = Number(el.getAttribute('data-to'));
    if (!to || reduce || el.dataset.done) return;
    el.dataset.done = '1';
    var t0 = null, dur = 1100;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else el.textContent = to;
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  function show(el) {
    el.classList.add('in');
    $$('.cnt', el).forEach(countUp);
  }
  if (reduce || !hasIO) {
    rvs.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rvs.forEach(function (el) { io.observe(el); });
  }

  /* 6 첫 화면 한눈에 보기: 초록 선이 네 칸을 차례로 지나감 (글은 그대로) ---- */
  var facts = $$('.kv-facts li');
  if (facts.length && !reduce) {
    var fi = 0;
    var tick = function () {
      facts.forEach(function (li, j) { li.classList.toggle('now', j === fi); });
      fi = (fi + 1) % facts.length;
    };
    tick();
    setInterval(tick, 4000);
  }

  /* 7 점 메뉴 (data-dot 이 붙은 구역으로 만듦) --------------------------- */
  var dotsNav = document.getElementById('dots');
  var secs = $$('[data-dot]');
  if (dotsNav && secs.length) {
    secs.forEach(function (s) {
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.innerHTML = '<span></span>';
      a.firstChild.textContent = s.getAttribute('data-dot');
      dotsNav.appendChild(a);
    });
    var links = $$('a', dotsNav);
    if (hasIO) {
      var dio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var i = secs.indexOf(en.target);
          links.forEach(function (l, j) {
            l.classList.toggle('on', i === j);
            if (i === j) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secs.forEach(function (s) { dio.observe(s); });
    }
  }

  /* 8 페이지 안 링크: 화면만 내려가지 않고 키보드 위치도 그 구역으로 옮김 --- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var id = a && a.getAttribute('href').slice(1);
    var t = id === 'top' ? document.querySelector('.logo') : id && document.getElementById(id);  // #top은 브라우저가 맨 위로 올림
    if (!t) return;
    if (id !== 'top' && !t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  });

  onScroll();
})();
