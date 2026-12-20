{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };

  // ---- Fondo: degradado animado en WebGL (sustituye al componente de Framer) ----
  const cv = document.getElementById('bg');
  const gl = cv && (cv.getContext('webgl2') || cv.getContext('webgl'));
  if (gl) {
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t;
      vec3 hash(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
      float noise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
        return mix(mix(mix(dot(hash(i),f),dot(hash(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hash(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
                   mix(mix(dot(hash(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hash(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
      void main(){vec2 uv=gl_FragCoord.xy/r;vec2 q=uv*vec2(r.x/r.y,1.)*1.1;
        float n=noise(vec3(q*1.2,t*.18))*.6+noise(vec3(q*2.4+3.,t*.27))*.3;
        float k=smoothstep(-.35,.45,n);
        vec3 dark=vec3(.071,.016,.016), red=vec3(.43,.12,.05), deep=vec3(.22,.05,.03);
        vec3 c=mix(dark,mix(deep,red,smoothstep(.55,1.,k)),k);
        float s=sin((uv.x*1.3+uv.y)*r.y*.09);c+=.012*smoothstep(.6,1.,s);
        gl_FragColor=vec4(c,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
    const size = () => { const d = Math.min(devicePixelRatio, 1) * .5; cv.width = innerWidth * d; cv.height = innerHeight * d; gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    const t0 = performance.now();
    const draw = now => { gl.uniform2f(ur, cv.width, cv.height); gl.uniform1f(ut, (now - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!reduce) requestAnimationFrame(draw); };
    requestAnimationFrame(draw);
  }

  // ---- Scroll suave (como el componente "Smooth Scroll" de Framer) ----
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const el = document.querySelector(a.getAttribute('href')); if (el) { e.preventDefault(); lenis.scrollTo(el); }
    }));
  }

  // ---- "in motion": crece al pasar el ratón, se puede arrastrar y vuelve con efecto muelle ----
  document.querySelectorAll('.logo .m').forEach(m => {
    let sx, sy, dragging = false;
    m.addEventListener('pointerdown', e => { dragging = true; sx = e.clientX; sy = e.clientY; m.classList.add('drag'); m.setPointerCapture(e.pointerId); e.preventDefault(); });
    m.addEventListener('pointermove', e => { if (!dragging) return; const dx = (e.clientX - sx) * .5, dy = (e.clientY - sy) * .5; m.style.transform = `translate(${dx}px,${dy}px) scale(1.3)`; });
    const end = () => { if (!dragging) return; dragging = false; m.classList.remove('drag'); m.style.transform = ''; };
    m.addEventListener('pointerup', end); m.addEventListener('pointercancel', end);
    m.closest('a')?.addEventListener('click', e => { if (Math.abs((e.clientX || sx) - sx) > 3) e.preventDefault(); });
  });

  // ---- Vídeos en bucle: se cargan y reproducen solo cuando están en pantalla ----
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const v = e.target;
      if (e.isIntersecting) {
        if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; }
        if (!v.closest('.card')) play(v);
      } else if (!v.closest('.card')) v.pause();
    }
  }, { rootMargin: '300px' });
  document.querySelectorAll('video').forEach(v => { v.muted = true; io.observe(v); });

  const reel = document.querySelector('.reel video');
  if (reel) {
    play(reel);
    const kick = () => { if (reel.paused) play(reel); };
    ['pointerdown', 'scroll', 'touchstart', 'keydown'].forEach(t => addEventListener(t, kick, { once: true, passive: true }));
  }

  // ---- Showreel en Vimeo al pulsar el vídeo principal ----
  const modal = document.querySelector('.modal');
  if (modal) {
    const box = modal.querySelector('.box');
    const open = () => {
      box.innerHTML = `<iframe src="https://player.vimeo.com/video/${modal.dataset.vimeo}?autoplay=1&title=0&byline=0&portrait=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Showreel"></iframe>`;
      modal.classList.add('open'); lenis?.stop();
    };
    const close = () => { modal.classList.remove('open'); box.innerHTML = ''; lenis?.start(); };
    document.querySelector('.reel').addEventListener('click', open);
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.x')) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
  }

  // ---- Tarjetas: vídeo al pasar el ratón (en móvil, cuando la tarjeta llega al centro) ----
  const hoverable = matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.card').forEach(c => {
    const v = c.querySelector('video');
    const on = () => { c.classList.add('on'); if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } v.currentTime = 0; play(v); };
    const off = () => { c.classList.remove('on'); v.pause(); };
    if (hoverable) {
      c.addEventListener('mouseenter', on); c.addEventListener('mouseleave', off);
      c.addEventListener('focus', on); c.addEventListener('blur', off);
    } else {
      new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()), { rootMargin: '-40% 0px -40% 0px' }).observe(c);
    }
  });
}
