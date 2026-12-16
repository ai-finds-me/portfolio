/* OO한식 v2 - 움직임 담당 파일 (외부 라이브러리 없음)
   문구는 index.html 에서 고칩니다. 이 파일은 고칠 일이 거의 없습니다.
   1) 준비: html에 js 표시 붙이기, 안전장치
   2) 머리글: 고정 위치, 스크롤하면 바탕색, 휴대폰 메뉴
   3) 샘플 안내: 예약 버튼은 외부로 연결하지 않음 (실제 사이트에서는 이 덩어리를 지움)
   4) 첫 화면 사진 넘김 (6초마다, 멈춤 버튼)
   5) 나타나기 (화면에 들어오면 떠오름, 코스 선 그리기)
   6) 휴대폰 예약 바로가기 */
(function () {
  'use strict';
  var root = document.documentElement;
  // 1) JS가 실제로 돌 때만 숨김 효과를 켠다. 이 파일을 못 불러오면 모든 글이 그대로 보인다.
  root.classList.add('js');

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function showAll() { $$('[data-rv]').forEach(function (el) { el.classList.add('in'); }); }

  try {
    /* 2) 머리글 */
    var head = $('.site-head');
    var bar = $('.sample-bar');
    var hero = $('#hero');
    var btn = $('.menu-btn');
    var dock = $('.dock');
    if (dock) dock.hidden = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      var barH = bar ? bar.offsetHeight : 0;
      root.style.setProperty('--bar-h', barH + 'px');
      head.style.setProperty('--head-top', Math.max(0, barH - y) + 'px');
      var heroEnd = hero ? hero.offsetTop + hero.offsetHeight - head.offsetHeight : 0;
      head.classList.toggle('is-solid', y > heroEnd - 40);
      if (dock) dock.classList.toggle('is-show', y > heroEnd);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    function closeMenu() { head.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = '메뉴'; }
    btn.addEventListener('click', function () {
      var open = !head.classList.contains('is-open');
      head.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? '닫기' : '메뉴';
    });
    $$('.gnb a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && head.classList.contains('is-open')) { closeMenu(); btn.focus(); } });

    /* 3) 샘플 안내 */
    var msg = $('.sample-msg');
    $$('[data-sample]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (msg) msg.textContent = '포트폴리오 샘플이라 예약이 연결되지 않습니다. 실제 사이트에서는 전화 또는 온라인 예약 화면으로 연결됩니다.';
      });
    });

    /* 4) 첫 화면 사진 넘김 */
    var INTERVAL = 3000; /* 12/16 대표 요청으로 6초 → 3초 */ // 밀리초. 바꾸면 아래 진행 막대도 같이 맞춰짐
    var slides = $$('.slide');
    var items = $$('.hs-item');
    var pauseBtn = $('.hs-pause');
    var cur = 0, timer = null, userPaused = false, heroVisible = true;
    hero.style.setProperty('--hs-time', INTERVAL + 'ms');

    function show(n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('is-on', i === cur); });
      items.forEach(function (it, i) {
        it.classList.remove('is-on');
        if (i === cur) { void it.offsetWidth; it.classList.add('is-on'); } // 진행 막대 처음부터
      });
    }
    function canPlay() { return !userPaused && !reduce.matches && heroVisible && !document.hidden; }
    function stop() { clearInterval(timer); timer = null; hero.classList.add('is-paused'); }
    function start() {
      clearInterval(timer); timer = null;
      if (!canPlay()) { hero.classList.add('is-paused'); return; }
      hero.classList.remove('is-paused');
      show(cur);
      timer = setInterval(function () { show(cur + 1); }, INTERVAL);
    }
    function applyReduce() { pauseBtn.hidden = reduce.matches; if (reduce.matches) { stop(); show(0); } else start(); }

    if (slides.length > 1) {
      pauseBtn.addEventListener('click', function () {
        userPaused = !userPaused;
        pauseBtn.textContent = userPaused ? '사진 넘김 다시 시작' : '사진 넘김 멈춤';
        if (userPaused) stop(); else start();
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) {
          heroVisible = en[0].isIntersecting;
          if (heroVisible) start(); else stop();
        }, { threshold: 0.2 }).observe(hero);
      }
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
      if (reduce.addEventListener) reduce.addEventListener('change', applyReduce);
      applyReduce();
    }

    /* 5) 나타나기 */
    var targets = $$('[data-rv]');
    if (reduce.matches || !('IntersectionObserver' in window)) {
      showAll();
    } else {
      var fired = false;
      var io = new IntersectionObserver(function (en) {
        fired = true;
        en.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
      targets.forEach(function (el) { io.observe(el); });
      // 안전장치: 3초가 지나도 관찰이 한 번도 동작하지 않았으면 전부 보이게
      setTimeout(function () { if (!fired) showAll(); }, 3000);
      window.addEventListener('beforeprint', showAll);
      // 주소에 #구역 이 붙어 바로 그 위치로 열렸을 때 위쪽 글이 숨은 채 남지 않게
      window.addEventListener('hashchange', function () { setTimeout(function () {
        targets.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
      }, 60); });
    }
  } catch (err) {
    // 어떤 오류가 나도 글이 숨겨진 채 남지 않게
    showAll();
    root.classList.remove('js');
    if (window.console) console.warn('OO한식 움직임 중지:', err);
  }
})();
