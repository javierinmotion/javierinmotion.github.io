{
  // Vídeos en bucle: se cargan y reproducen solo cuando están en pantalla.
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const v = e.target;
      if (e.isIntersecting) {
        if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; }
        if (!v.closest('.card')) play(v);
      } else if (!v.closest('.card')) v.pause();
    }
  }, { rootMargin: '200px' });
  document.querySelectorAll('video').forEach(v => { v.muted = true; io.observe(v); });

  // El vídeo principal: insistir en arrancarlo (algunos navegadores lo dejan en pausa).
  const reel = document.querySelector('.reel video');
  if (reel) {
    play(reel);
    const kick = () => { if (reel.paused) play(reel); };
    ['pointerdown', 'scroll', 'touchstart', 'keydown'].forEach(t => addEventListener(t, kick, { once: true, passive: true }));
  }

  // Tarjetas: vídeo al pasar el ratón (o al tocar la primera vez en móvil).
  const hoverable = matchMedia('(hover: hover)').matches;
  document.querySelectorAll('.card').forEach(c => {
    const v = c.querySelector('video');
    const on = () => { c.classList.add('on'); if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } v.currentTime = 0; play(v); };
    const off = () => { c.classList.remove('on'); v.pause(); };
    if (hoverable) {
      c.addEventListener('mouseenter', on);
      c.addEventListener('mouseleave', off);
      c.addEventListener('focus', on);
      c.addEventListener('blur', off);
    } else {
      // En móvil: el vídeo se reproduce cuando la tarjeta llega al centro de la pantalla.
      new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()),
        { rootMargin: '-40% 0px -40% 0px' }).observe(c);
    }
  });
}
