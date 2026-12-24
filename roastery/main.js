/* OO로스터리 - 움직임 담당 파일
   문구는 index.html에서 고칩니다. 이 파일은 고칠 필요가 거의 없습니다.
   구성: 1) 준비  2) 3D 원두·컵  3) 스크롤 연출  4) 커서  5) 샘플 버튼 안내 */
(function () {
  'use strict';
  var root = document.documentElement;
  var body = document.body;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.matchMedia('(max-width: 899px)').matches || window.matchMedia('(pointer: coarse)').matches;
  var libsOk = !!(window.gsap && window.ScrollTrigger);
  var shot = parseFloat(new URLSearchParams(location.search).get('shot')); // 스크린샷용

  /* ---------- 2) 3D: 원두 → 입자 → 컵 ---------- */
  var state = { roast: 0, explode: 0, morph: 0, spin: 0 };
  var gl3d = null;

  function makeBeanGeometry(seg) {
    var g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66));
    var p = g.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // 타원형 원두 모양
      v.x *= 0.7; v.y *= 1.0; v.z *= 0.58;
      // 앞면 가운데 S자 홈 (센터컷)
      if (v.z > 0) {
        var cx = 0.07 * Math.sin(v.y * 2.6);
        var d = v.x - cx;
        var groove = Math.exp(-(d * d) / 0.009) * 0.3 * Math.min(1, v.z / 0.25);
        v.z -= groove;
        v.z *= 0.86 + 0.14 * (1 - Math.abs(v.y)); // 앞면을 조금 납작하게
      }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }

  function sampleCup(n) {
    var out = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var r = Math.random(), a = Math.random() * Math.PI * 2, x, y, z;
      if (r < 0.58) {            // 컵 벽
        y = -0.55 + Math.random() * 1.1;
        var t = (y + 0.55) / 1.1;
        var rad = 0.5 + 0.2 * Math.pow(t, 0.7);
        x = Math.cos(a) * rad; z = Math.sin(a) * rad;
      } else if (r < 0.68) {     // 커피 표면
        var rr = Math.sqrt(Math.random()) * 0.64;
        x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = 0.42;
      } else if (r < 0.8) {      // 손잡이
        var u = Math.random() * Math.PI * 1.25 - Math.PI * 0.62;
        var tube = Math.random() * Math.PI * 2;
        var R = 0.24, tr = 0.045;
        x = 0.72 + (R + tr * Math.cos(tube)) * Math.cos(u);
        y = 0.05 + (R + tr * Math.cos(tube)) * Math.sin(u);
        z = tr * Math.sin(tube);
      } else {                   // 받침 접시
        var sr = 0.3 + Math.sqrt(Math.random()) * 0.85;
        x = Math.cos(a) * sr; z = Math.sin(a) * sr;
        y = -0.6 + Math.max(0, sr - 0.7) * 0.18;
      }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }

  function initGL() {
    var canvas = document.getElementById('gl');
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0, 7);

    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2416, 1.1));
    var key = new THREE.DirectionalLight(0xffe2b8, 2.2); key.position.set(3, 4, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0xffc996, 0.8); rim.position.set(-4, -1, -3); scene.add(rim);

    var group = new THREE.Group(); scene.add(group);
    var tilt = new THREE.Group(); group.add(tilt);

    // 원두 덩어리
    var beanGeo = makeBeanGeometry(isMobile ? 56 : 128);
    var beanMat = new THREE.MeshStandardMaterial({ color: 0x9aa57a, roughness: 0.55, metalness: 0.0, transparent: true });
    var bean = new THREE.Mesh(beanGeo, beanMat);
    tilt.add(bean);

    // 입자 (원두 표면에서 뽑아 컵 모양으로 재조립)
    var N = isMobile ? 1600 : 5200;
    var src = beanGeo.attributes.position;
    var aBean = new Float32Array(N * 3), aRand = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      var k = (Math.random() * src.count) | 0;
      aBean[i * 3] = src.getX(k) * 1.01; aBean[i * 3 + 1] = src.getY(k) * 1.01; aBean[i * 3 + 2] = src.getZ(k) * 1.01;
      aRand[i] = Math.random();
    }
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(aBean, 3));
    pg.setAttribute('aCup', new THREE.BufferAttribute(sampleCup(N), 3));
    pg.setAttribute('aRand', new THREE.BufferAttribute(aRand, 1));
    var pMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uMorph: { value: 0 }, uScatter: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 },
        uSize: { value: isMobile ? 34 : 30 }, uPR: { value: renderer.getPixelRatio() },
        uColor: { value: new THREE.Color(0xe7c296) }
      },
      vertexShader: [
        'attribute vec3 aCup; attribute float aRand;',
        'uniform float uMorph, uScatter, uTime, uSize, uPR;',
        'varying float vR;',
        'void main(){',
        '  float m = smoothstep(aRand*0.35, 0.65+aRand*0.35, uMorph);',
        '  vec3 p = mix(position, aCup, m);',
        '  vec3 dir = normalize(position + vec3(0.001));',
        '  float s = uScatter * (0.5 + aRand*1.6);',
        '  p += dir * s;',
        '  p += vec3(sin(uTime*0.7+aRand*40.0), cos(uTime*0.5+aRand*31.0), sin(uTime*0.6+aRand*17.0)) * 0.12 * uScatter;',
        '  vec4 mv = modelViewMatrix * vec4(p,1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = uSize * uPR * (0.45 + aRand*0.7) / -mv.z;',
        '  vR = aRand;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; uniform float uAlpha; varying float vR;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5);',
        '  float a = smoothstep(0.5, 0.1, d) * uAlpha * (0.55 + vR*0.45);',
        '  if (a < 0.01) discard;',
        '  gl_FragColor = vec4(uColor, a);',
        '}'
      ].join('\n')
    });
    var points = new THREE.Points(pg, pMat);
    tilt.add(points);

    var roastColors = [new THREE.Color(0x9aa57a), new THREE.Color(0xb27c47), new THREE.Color(0x5e301c), new THREE.Color(0x2d170e)];
    var tmp = new THREE.Color();
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', function (e) {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    function layout() {
      // PC: 오른쪽, 휴대폰: 위쪽 가운데. 컵 단계에서는 가운데로
      var wide = window.innerWidth >= 900;
      if (wide) {
        // 로스팅 곡선 구간에서는 원두를 오른쪽 위 구석으로 작게 비켜 그래프를 가리지 않게 함
        var ph = Math.min(1, state.roast * 5) * (1 - state.explode);
        group.position.set(1.35 * (1 - state.morph * 0.25) + ph * 1.15, 0.05 + ph * 0.8, 0);
        group.scale.setScalar(1.15 * (1 + state.morph * 0.15) * (1 - ph * 0.6));
      } else {
        // 휴대폰: 첫 화면에서는 위 가운데, 내려가면 오른쪽 위 구석으로 작게 비켜서 글을 가리지 않음
        var k = Math.min(1, state.spin * 2);
        group.position.set(0.85 * k * (1 - state.morph), 1.0 + 0.75 * k - state.morph * 1.0, 0);
        group.scale.setScalar((0.56 - 0.18 * k) * (1 + state.morph * 1.3));
      }
    }

    function frame(t) {
      var time = t * 0.001;
      // 볶기: 생두 초록 → 갈색 → 진한 갈색
      var r = state.roast * 3, idx = Math.min(2, Math.floor(r));
      tmp.copy(roastColors[idx]).lerp(roastColors[idx + 1], r - idx);
      beanMat.color.copy(tmp);
      beanMat.roughness = 0.6 - state.roast * 0.25; // 많이 볶을수록 기름기
      beanMat.opacity = 1 - Math.min(1, state.explode * 1.6);
      bean.visible = beanMat.opacity > 0.01;
      bean.scale.setScalar(1 + state.roast * 0.12); // 볶으면 살짝 부풂

      pMat.uniforms.uTime.value = time;
      pMat.uniforms.uAlpha.value = Math.min(1, state.explode * 2.2);
      pMat.uniforms.uScatter.value = state.explode * (1 - state.morph) * 1.6;
      pMat.uniforms.uMorph.value = state.morph;
      points.visible = pMat.uniforms.uAlpha.value > 0.01;

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      tilt.rotation.x = 0.35 + pointer.y * 0.18 - state.morph * 0.15;
      tilt.rotation.y = state.spin * Math.PI * 2 + time * 0.12 * (1 - state.morph * 0.6) + pointer.x * 0.25;
      tilt.rotation.z = -0.35 * (1 - state.morph);
      layout();
      renderer.render(scene, camera);
    }

    return { renderer: renderer, frame: frame, canvas: canvas };
  }

  /* ---------- 준비: 라이브러리가 없거나 움직임 줄이기 설정이면 정적 화면 ---------- */
  if (window.THREE) gl3d = initGL();
  if (!gl3d) root.classList.add('no-webgl');

  if (reduced || !libsOk) {
    // 움직임 없이 원두 한 장면만 그리고 끝냅니다.
    root.classList.add('reduced');
    if (gl3d) {
      gl3d.canvas.style.position = 'absolute';
      gl3d.canvas.style.height = '100svh';
      gl3d.canvas.style.top = '2rem';
      gl3d.frame(0);
    }
    sampleButtons();
    if (!isNaN(shot)) window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * shot);
    return;
  }

  root.classList.add('has-motion');
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  /* 부드러운 스크롤 (Lenis) */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    window.__lenis = lenis;
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  if (gl3d) gsap.ticker.add(function () {
    // 캔버스가 완전히 사라졌으면(마무리 구역) 그리지 않아 배터리 절약
    if (gl3d.canvas.style.opacity === '0') return;
    gl3d.frame(performance.now());
  });

  /* ---------- 3) 스크롤 연출 ---------- */
  // 첫 화면: 글자 쪼개기 등장 (한 번)
  if (window.SplitText) {
    var split = SplitText.create('.hero-title .line', { type: 'chars', charsClass: 'ch' });
    gsap.from(split.chars, { yPercent: 110, opacity: 0, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: 0.035, delay: 0.15 });
    document.querySelectorAll('main h2').forEach(function (h) {
      var s = SplitText.create(h, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
  }
  gsap.from('.hero-lede, .hero-hint', { opacity: 0, y: 20, duration: 1, delay: 0.9, stagger: 0.12 });
  gsap.to(state, { spin: 0.5, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // 배경색이 스크롤에 따라 볶아짐: 생두 → 시나몬 → 로스트 → 에스프레소
  var css = getComputedStyle(root);
  function c(name) { return css.getPropertyValue(name).trim(); }
  gsap.set(body, { '--bg': c('--green'), '--fg': c('--ink') });
  gsap.timeline({ scrollTrigger: { trigger: '.curve', start: 'top 60%', end: 'bottom bottom', scrub: true } })
    .to(body, { '--bg': c('--cinnamon'), ease: 'none' });
  gsap.timeline({ scrollTrigger: { trigger: '.beans', start: 'top 70%', end: 'top 10%', scrub: true } })
    .to(body, { '--bg': c('--roast'), ease: 'none' });
  // 글자색은 짧은 구간에서 바꿔 중간 대비가 낮아지는 시간을 줄임
  gsap.to(body, { '--fg': c('--crema'), ease: 'none', scrollTrigger: { trigger: '.beans', start: 'top 45%', end: 'top 38%', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '.visit', start: 'top 80%', end: 'top 20%', scrub: true } })
    .to(body, { '--bg': c('--espresso'), ease: 'none' });
  gsap.timeline({ scrollTrigger: { trigger: '.outro', start: 'top 60%', end: 'top 30%', scrub: true } })
    .to(body, { '--bg': c('--crema'), '--fg': c('--espresso'), ease: 'none' });

  // 로스팅 곡선: 핀 고정 + 곡선 그리기 + 단계 표시 + 원두 색 변화
  var line = document.querySelector('.curve-line');
  var len = line.getTotalLength();
  gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
  gsap.set('.stages li', { opacity: 0.18 });
  var tlCurve = gsap.timeline({
    scrollTrigger: isMobile ? { trigger: '.curve', start: 'top 70%', end: 'bottom 60%', scrub: 0.6 } : { trigger: '.curve', start: 'top top', end: '+=180%', scrub: 0.6, pin: '.curve-pin', anticipatePin: 1, refreshPriority: 2 }
  });
  tlCurve.to(line, { strokeDashoffset: 0, ease: 'none', duration: 4 }, 0)
    .to(state, { roast: 1, ease: 'none', duration: 4 }, 0);
  gsap.utils.toArray('.stages li').forEach(function (li, i) {
    tlCurve.to(li, { opacity: 1, duration: 0.3 }, i * 0.95 + 0.2);
  });

  // 원두 구역: PC는 가로로 흐르는 핀 고정, 휴대폰은 세로 그대로. 원두가 입자로 흩어짐
  var mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', function () {
    var track = document.querySelector('.beans-track');
    var dist = function () { return track.scrollWidth - window.innerWidth; };
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.beans', start: 'top top', end: function () { return '+=' + dist(); }, scrub: 0.6, pin: true, invalidateOnRefresh: true, refreshPriority: 1 } });
    tl.to(track, { x: function () { return -dist(); }, ease: 'none' }, 0)
      .to(state, { explode: 1, ease: 'power1.inOut' }, 0);
  });
  mm.add('(max-width: 899px)', function () {
    gsap.to(state, { explode: 1, ease: 'none', scrollTrigger: { trigger: '.beans', start: 'top 70%', end: 'center center', scrub: true } });
  });

  // 매장 구역: 흩어진 입자가 컵으로 다시 모임
  gsap.to(state, { morph: 1, ease: 'power2.inOut', scrollTrigger: { trigger: '.visit', start: 'top 85%', end: 'top 5%', scrub: true } });

  // 마무리 구역: 캔버스를 걷어내고 밝은 크레마 화면으로
  if (gl3d) {
    var dim = isMobile ? 0.5 : 1; // 휴대폰은 글 뒤 3D를 흐리게 해서 글이 잘 읽히게
    if (isMobile) gsap.to(gl3d.canvas, { opacity: dim, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true } });
    gsap.fromTo(gl3d.canvas, { opacity: dim }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.outro', start: 'top 90%', end: 'top 40%', scrub: true } });
  }

  // 메뉴 링크는 Lenis로 부드럽게 이동
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var el = id.length > 1 && document.querySelector(id);
      if (el && lenis) { e.preventDefault(); lenis.scrollTo(el, { offset: -(document.querySelector('.top').offsetHeight + 16) }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } // 키보드 위치도 함께 옮김
    });
  });

  /* ---------- 4) 커서 ---------- */
  var cursor = document.querySelector('.cursor');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var label = cursor.querySelector('.cursor-label');
    var qx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
    var qy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { qx(e.clientX); qy(e.clientY); }, { passive: true });
    document.querySelectorAll('a, summary, [data-cursor]').forEach(function (el) {
      el.addEventListener('pointerenter', function () {
        var txt = el.getAttribute('data-cursor');
        label.textContent = txt || '';
        cursor.classList.toggle('is-big', !!txt);
        if (!txt) gsap.to(cursor, { scale: 2.2, duration: 0.3 });
      });
      el.addEventListener('pointerleave', function () {
        cursor.classList.remove('is-big');
        gsap.to(cursor, { scale: 1, duration: 0.3 });
      });
    });
    // 버튼이 커서 쪽으로 살짝 끌려옴
    document.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4 });
      });
      b.addEventListener('pointerleave', function () { gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1,0.4)' }); });
    });
  }

  sampleButtons();

  /* 스크린샷용: ?shot=0.5 → 페이지 50% 지점으로 바로 이동 */
  if (!isNaN(shot)) {
    window.addEventListener('load', function () {
      setTimeout(function () {
        ScrollTrigger.refresh();
        var y = (document.documentElement.scrollHeight - innerHeight) * shot;
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
        ScrollTrigger.update();
      }, 400);
    });
  }

  /* ---------- 5) 샘플 버튼 안내 (실제 사이트에서는 이 함수와 호출을 지웁니다) ---------- */
  function sampleButtons() {
    document.querySelectorAll('.js-sample').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (a.getAttribute('href').indexOf('tel:') === 0) {
          e.preventDefault();
          alert('포트폴리오 샘플입니다. 실제 사이트에서는 업체 전화로 연결됩니다.');
        }
      });
    });
  }
})();
