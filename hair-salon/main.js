/* OO헤어 v2 — 움직임
   외부 라이브러리 없음. JS가 꺼져 있거나 이 파일을 못 불러와도 모든 글이 보입니다.
   1 샘플 버튼 안내 / 2 휴대폰 메뉴 / 3 머리글 선 / 4 첫 화면 사진 넘김 / 5 시술 탭 / 6 스타일 카드 넘기기 / 7 나타나기 */
(function () {
  'use strict';
  /* 움직임 준비 표시는 이 파일이 실제로 실행될 때만 붙입니다. 이 파일을 못 불러오면 모든 글이 그대로 보입니다. */
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* 1 샘플 버튼 안내 (실제 고객 사이트에서는 이 덩어리를 지우고 버튼에 실제 주소를 넣습니다) */
  var toast = $('.toast'), toastTimer;
  $$('.js-sample').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      toast.textContent = '포트폴리오 샘플이라 실제 예약으로 연결되지 않습니다. 실제 사이트에서는 예약 페이지로 연결됩니다.';
      toast.classList.add('on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('on'); }, 3200);
    });
  });

  /* 2 휴대폰 메뉴 */
  var menuBtn = $('.menu-btn'), gnb = $('#gnb');
  function closeMenu() { gnb.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = '메뉴'; }
  menuBtn.addEventListener('click', function () {
    var open = !gnb.classList.contains('is-open');
    gnb.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '닫기' : '메뉴';
  });
  $$('a', gnb).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* 3 머리글 아래 얇은 선 (스크롤하면 나타남) */
  var head = $('.head');
  function onScroll() { head.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 4 첫 화면 사진 넘김: 7초마다 천천히 겹쳐 바뀜. 멈춤 버튼, 화면 밖·다른 탭에서는 쉼.
        움직임 줄이기 설정이면 첫 사진에서 멈추고 버튼을 숨깁니다. */
  var slides = $$('.slide'), now = $('.hero-count .now'), pauseBtn = $('.hero-pause'), ctrl = $('.hero-ctrl');
  var idx = 0, timer = null, paused = false, heroVisible = true, INTERVAL = 7000;
  function show(i) {
    slides[idx].classList.remove('is-on');
    idx = (i + slides.length) % slides.length;
    slides[idx].classList.add('is-on');
    now.textContent = ('0' + (idx + 1)).slice(-2);
  }
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    stop();
    if (paused || reduce.matches || !heroVisible || document.hidden) return;
    timer = setInterval(function () { show(idx + 1); }, INTERVAL);
  }
  function applyReduce() { ctrl.hidden = reduce.matches; if (reduce.matches) stop(); else start(); }
  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.textContent = paused ? '사진 넘김 다시 시작' : '사진 넘김 멈춤';
    start();
  });
  document.addEventListener('visibilitychange', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; start(); }).observe($('.hero'));
  }
  if (reduce.addEventListener) reduce.addEventListener('change', applyReduce);
  applyReduce();

  /* 5 시술 이야기 탭 (커트·펌·염색). 화살표 키로도 옮겨 다닙니다 */
  var tablist = $('.tabs'), tabs = $$('[role="tab"]'), panels = $$('.panel');
  panels.forEach(function (p) { p.setAttribute('role', 'tabpanel'); p.setAttribute('tabindex', '0'); });
  tablist.hidden = false;
  $('.panels').classList.add('is-tabbed');
  function selectTab(i, focus) {
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].classList.toggle('is-on', on);
      panels[k].setAttribute('aria-hidden', String(!on));
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); selectTab((i + 1) % tabs.length, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); selectTab((i - 1 + tabs.length) % tabs.length, true); }
    });
  });
  selectTab(0);

  /* 6 스타일 카드 넘기기: 화살표 버튼 + 지금 몇 번째인지 표시. 손가락·마우스 휠로도 넘어갑니다 */
  var track = $('.track'), cards = $$('.look', track), carCtrl = $('.car-ctrl');
  var prev = $('.car-prev'), next = $('.car-next'), carNow = $('.car-count .now');
  carCtrl.hidden = false;
  function step() { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth; }
  function current() { return Math.round(track.scrollLeft / step()); }
  function updateCar() {
    var c = Math.min(current(), cards.length - 1);
    var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    carNow.textContent = atEnd ? cards.length : c + 1;
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = atEnd;
  }
  function go(d) { track.scrollBy({ left: d * step(), behavior: reduce.matches ? 'auto' : 'smooth' }); }
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  var raf;
  track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateCar); }, { passive: true });
  window.addEventListener('resize', updateCar);
  updateCar();

  /* 7 나타나기: 화면에 들어오면 천천히 떠오름 (class="rv"). 움직임 줄이기면 CSS가 바로 보이게 함 */
  var rvs = $$('.rv');
  if (!('IntersectionObserver' in window)) { rvs.forEach(function (el) { el.classList.add('is-in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  rvs.forEach(function (el) { io.observe(el); });
  /* 안전장치: 빠르게 스크롤하거나 감지가 늦어도 4초 뒤에는 모든 글을 보이게 합니다 */
  setTimeout(function () { rvs.forEach(function (el) { el.classList.add('is-in'); }); }, 4000);
})();
