/* ============================================================
   Для Дианы · 18.12
   Пароль, звёзды, конфетти, письмо, желание и музыкальная шкатулка.
   ============================================================ */
(() => {
  'use strict';

  const doc = document;
  const body = doc.body;
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = reduceMotionQuery.matches;

  const UNLOCK_KEY = 'diana16:unlocked';
  const SECRET = '1812';

  const lock = doc.getElementById('lock');
  const page = doc.getElementById('main');
  const form = doc.getElementById('lock-form');
  const errorEl = doc.getElementById('lock-error');
  const inputs = Array.from(doc.querySelectorAll('.digit'));
  const soundBtn = doc.getElementById('sound-btn');
  const soundLabel = soundBtn ? soundBtn.querySelector('.sound__label') : null;
  const wishBtn = doc.getElementById('wish-btn');
  const wishCard = doc.querySelector('.wish__card');
  const wishResult = doc.getElementById('wish-result');
  const heartBtn = doc.getElementById('heart-btn');
  const finale = doc.getElementById('finale');
  const heartCaption = doc.getElementById('heart-caption');

  let isUnlocking = false;
  let isUnlocked = false;
  let autoTimer = null;

  /* ------------------------------------------------------------
     Пароль
     ------------------------------------------------------------ */
  function digitsValue() {
    return inputs.map((input) => input.value).join('');
  }

  function setError(message) {
    if (!errorEl) return;
    errorEl.textContent = message || '';
    errorEl.classList.toggle('is-visible', Boolean(message));
  }

  function shakeForm() {
    if (!form) return;
    form.classList.remove('is-shaking');
    // Принудительный reflow, чтобы анимация запустилась повторно.
    void form.offsetWidth;
    form.classList.add('is-shaking');
    window.setTimeout(() => form.classList.remove('is-shaking'), 460);
  }

  function clearDigits() {
    inputs.forEach((input) => {
      input.value = '';
      input.classList.remove('has-value');
    });
  }

  function focusFirst() {
    if (inputs[0]) inputs[0].focus({ preventScroll: true });
  }

  function fillDigits(raw, startIndex = 0) {
    const chars = raw.replace(/\D/g, '').slice(0, inputs.length - startIndex).split('');
    chars.forEach((char, offset) => {
      const input = inputs[startIndex + offset];
      input.value = char;
      input.classList.add('has-value');
    });
    if (chars.length) {
      const nextIndex = Math.min(startIndex + chars.length, inputs.length - 1);
      inputs[nextIndex].focus({ preventScroll: true });
    }
    return chars.length;
  }

  function scheduleCheck() {
    window.clearTimeout(autoTimer);
    if (digitsValue().length === 4) {
      autoTimer = window.setTimeout(tryUnlock, 260);
    }
  }

  function tryUnlock() {
    window.clearTimeout(autoTimer);
    if (isUnlocking || isUnlocked) return;

    const code = digitsValue();
    if (code.length < 4) {
      setError('Введи все четыре цифры.');
      shakeForm();
      return;
    }

    if (code !== SECRET) {
      isUnlocking = true;
      setError('Не совсем. Попробуй ещё раз — это твой день рождения.');
      shakeForm();
      window.setTimeout(() => {
        clearDigits();
        isUnlocking = false;
        setError('');
        focusFirst();
      }, 540);
      return;
    }

    isUnlocking = true;
    setError('');
    unlock();
  }

  inputs.forEach((input, index) => {
    input.addEventListener('input', () => {
      const raw = input.value.replace(/\D/g, '');

      if (raw.length > 1) {
        fillDigits(raw, index);
      } else {
        input.value = raw;
        input.classList.toggle('has-value', Boolean(raw));
        if (raw && index < inputs.length - 1) {
          inputs[index + 1].focus({ preventScroll: true });
        }
      }

      setError('');
      scheduleCheck();
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !input.value && index > 0) {
        event.preventDefault();
        const previous = inputs[index - 1];
        previous.value = '';
        previous.classList.remove('has-value');
        previous.focus({ preventScroll: true });
        setError('');
        window.clearTimeout(autoTimer);
      }

      if (event.key === 'ArrowLeft' && index > 0) {
        event.preventDefault();
        inputs[index - 1].focus({ preventScroll: true });
      }

      if (event.key === 'ArrowRight' && index < inputs.length - 1) {
        event.preventDefault();
        inputs[index + 1].focus({ preventScroll: true });
      }
    });

    input.addEventListener('focus', () => {
      input.select();
    });

    input.addEventListener('paste', (event) => {
      const clipboard = event.clipboardData || window.clipboardData;
      if (!clipboard) return;
      const raw = clipboard.getData('text');
      if (!raw) return;
      event.preventDefault();
      const count = fillDigits(raw, index);
      if (count) {
        setError('');
        scheduleCheck();
      }
    });
  });

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      tryUnlock();
    });
  }

  /* ------------------------------------------------------------
     Разблокировка
     ------------------------------------------------------------ */
  function unlock(options = {}) {
    if (isUnlocked) return;
    const instant = Boolean(options.instant);
    isUnlocked = true;
    isUnlocking = true;

    try {
      window.sessionStorage.setItem(UNLOCK_KEY, '1');
    } catch (_) {
      // Приватный режим может запрещать storage — страница всё равно работает.
    }

    body.classList.remove('is-locked');
    body.classList.add('is-unlocked');
    page.setAttribute('aria-hidden', 'false');
    lock.classList.add('is-leaving');

    initReveal();

    if (instant) {
      lock.hidden = true;
      lock.setAttribute('aria-hidden', 'true');
      return;
    }

    window.setTimeout(() => {
      lock.hidden = true;
      lock.setAttribute('aria-hidden', 'true');
      page.focus({ preventScroll: true });
    }, 900);

    // Запускаем музыку прямо из обработчика клика/ввода — так браузер
    // разрешает звук и на телефоне.
    Music.start()
      .then((ok) => setMusicState(ok))
      .catch(() => setMusicState(false));

    window.setTimeout(celebrate, reduceMotion ? 0 : 520);
  }

  function wasUnlocked() {
    try {
      return window.sessionStorage.getItem(UNLOCK_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  /* ------------------------------------------------------------
     Появление блоков
     ------------------------------------------------------------ */
  let revealObserver = null;
  let revealInitialized = false;

  function initReveal() {
    if (revealInitialized) return;
    revealInitialized = true;

    const elements = Array.from(doc.querySelectorAll('.reveal'));
    if (!elements.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    // Небольшая задержка для элементов внутри одной группы.
    const groupSelector = '.hero__content, .section__head, .reasons__grid, .letter__stage, .wish, .finale__inner';
    elements.forEach((element) => {
      const group = element.closest(groupSelector) || element.parentElement;
      if (!group) return;
      const groupElements = Array.from(group.querySelectorAll('.reveal')).filter(
        (item) => (item.closest(groupSelector) || item.parentElement) === group
      );
      const position = groupElements.indexOf(element);
      if (position >= 0) {
        element.style.setProperty('--reveal-delay', `${(position % 4) * 80}ms`);
      }
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -7% 0px' }
    );

    elements.forEach((element) => revealObserver.observe(element));
  }

  /* ------------------------------------------------------------
     Звёздное небо
     ------------------------------------------------------------ */
  const starsCanvas = doc.getElementById('stars');
  const starCtx = starsCanvas ? starsCanvas.getContext('2d') : null;
  const STAR_COLORS = ['#ffffff', '#fff4e6', '#ffe3ea', '#f7d9a8', '#d9ceff'];
  let stars = [];
  let starWidth = 0;
  let starHeight = 0;
  let starDpr = 1;
  let starRaf = null;
  let nextShootingStar = 0;
  let shootingStar = null;

  function resizeStars() {
    if (!starsCanvas || !starCtx) return;
    starWidth = window.innerWidth;
    starHeight = window.innerHeight;
    starDpr = Math.min(window.devicePixelRatio || 1, 2);
    starsCanvas.width = Math.round(starWidth * starDpr);
    starsCanvas.height = Math.round(starHeight * starDpr);
    starCtx.setTransform(starDpr, 0, 0, starDpr, 0, 0);
    buildStars();
    if (starRaf) {
      window.cancelAnimationFrame(starRaf);
      starRaf = null;
    }
    drawStars(performance.now());
  }

  function buildStars() {
    const area = starWidth * starHeight;
    const count = Math.max(70, Math.min(190, Math.round(area / 8500)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * starWidth,
      y: Math.random() * starHeight,
      radius: 0.45 + Math.random() * 1.35,
      alpha: 0.28 + Math.random() * 0.55,
      speed: 0.00035 + Math.random() * 0.0011,
      phase: Math.random() * Math.PI * 2,
      amplitude: 0.16 + Math.random() * 0.3,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    }));
    nextShootingStar = performance.now() + 1800 + Math.random() * 3500;
    shootingStar = null;
  }

  function drawStars(now) {
    if (!starCtx) return;
    starCtx.clearRect(0, 0, starWidth, starHeight);

    for (const star of stars) {
      const twinkle = reduceMotion
        ? 1
        : 0.72 + Math.sin(now * star.speed + star.phase) * star.amplitude;
      const alpha = Math.max(0.08, Math.min(1, star.alpha * twinkle));

      if (star.radius > 1.15) {
        starCtx.globalAlpha = alpha * 0.18;
        starCtx.fillStyle = star.color;
        starCtx.beginPath();
        starCtx.arc(star.x, star.y, star.radius * 3.4, 0, Math.PI * 2);
        starCtx.fill();
      }

      starCtx.globalAlpha = alpha;
      starCtx.fillStyle = star.color;
      starCtx.beginPath();
      starCtx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      starCtx.fill();
    }

    if (!reduceMotion) {
      if (!shootingStar && now > nextShootingStar) {
        shootingStar = {
          x: starWidth * (0.58 + Math.random() * 0.38),
          y: starHeight * (0.04 + Math.random() * 0.25),
          vx: -(0.45 + Math.random() * 0.35),
          vy: 0.22 + Math.random() * 0.16,
          life: 0,
          maxLife: 1.15,
        };
        nextShootingStar = now + 5200 + Math.random() * 6000;
      }

      if (shootingStar) {
        const s = shootingStar;
        s.life += 1 / 60;
        s.x += s.vx * starWidth * 0.012;
        s.y += s.vy * starHeight * 0.012;

        const progress = Math.min(1, s.life / s.maxLife);
        const alpha = Math.sin(progress * Math.PI);
        const tailX = s.x - s.vx * starWidth * 0.12;
        const tailY = s.y - s.vy * starHeight * 0.12;

        const gradient = starCtx.createLinearGradient(tailX, tailY, s.x, s.y);
        gradient.addColorStop(0, 'rgba(255,255,255,0)');
        gradient.addColorStop(0.75, 'rgba(255,236,210,0.65)');
        gradient.addColorStop(1, 'rgba(255,255,255,1)');

        starCtx.globalAlpha = alpha;
        starCtx.strokeStyle = gradient;
        starCtx.lineWidth = 1.6;
        starCtx.lineCap = 'round';
        starCtx.beginPath();
        starCtx.moveTo(tailX, tailY);
        starCtx.lineTo(s.x, s.y);
        starCtx.stroke();

        starCtx.fillStyle = '#ffffff';
        starCtx.beginPath();
        starCtx.arc(s.x, s.y, 1.9, 0, Math.PI * 2);
        starCtx.fill();

        if (s.life >= s.maxLife || s.y > starHeight || s.x < -50) {
          shootingStar = null;
        }
      }
    }

    starCtx.globalAlpha = 1;

    if (!reduceMotion) {
      starRaf = window.requestAnimationFrame(drawStars);
    } else {
      starRaf = null;
    }
  }

  function startStars() {
    if (!starCtx) return;
    if (reduceMotion) {
      if (starRaf) window.cancelAnimationFrame(starRaf);
      starRaf = null;
      drawStars(performance.now());
      return;
    }
    if (!starRaf) starRaf = window.requestAnimationFrame(drawStars);
  }

  /* ------------------------------------------------------------
     Конфетти, сердечки и звёздочки
     ------------------------------------------------------------ */
  const fxCanvas = doc.getElementById('fx');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  const FX_COLORS = ['#ff8fab', '#ffc2d1', '#f4d39a', '#fff4e6', '#b9a7ff', '#f19bb5', '#e9b58b'];
  let particles = [];
  let fxWidth = 0;
  let fxHeight = 0;
  let fxDpr = 1;
  let fxRaf = null;
  let fxLastTime = 0;
  let lastClickBurst = 0;

  function resizeFx() {
    if (!fxCanvas || !fxCtx) return;
    fxWidth = window.innerWidth;
    fxHeight = window.innerHeight;
    fxDpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(fxWidth * fxDpr);
    fxCanvas.height = Math.round(fxHeight * fxDpr);
    fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);
    if (!particles.length) fxCtx.clearRect(0, 0, fxWidth, fxHeight);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function drawHeartShape(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.92);
    ctx.bezierCurveTo(-size * 1.42, -size * 0.08, -size * 0.64, -size * 1.1, 0, -size * 0.44);
    ctx.bezierCurveTo(size * 0.64, -size * 1.1, size * 1.42, -size * 0.08, 0, size * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  function drawStarShape(ctx, radius) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? radius : radius * 0.44;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  function spawnBurst(x, y, count, options = {}) {
    if (!fxCtx || reduceMotion) return;

    const baseAngle = options.angle ?? -Math.PI / 2;
    const spread = options.spread ?? 1.9;
    const speed = options.speed ?? 620;
    const gravity = options.gravity ?? 820;
    const maxLife = options.maxLife ?? 2.6;
    const shape = options.shape || null;
    const sizeMin = options.sizeMin ?? 4;
    const sizeMax = options.sizeMax ?? 9;

    for (let i = 0; i < count; i += 1) {
      const angle = baseAngle + randomBetween(-spread / 2, spread / 2);
      const velocity = speed * randomBetween(0.38, 1);
      const roll = Math.random();
      const particleShape = shape || (roll < 0.24 ? 'heart' : roll < 0.42 ? 'star' : roll < 0.76 ? 'rect' : 'circle');

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity + randomBetween(-90, 90),
        vy: Math.sin(angle) * velocity + randomBetween(-70, 70),
        gravity,
        drag: 0.988,
        size: randomBetween(sizeMin, sizeMax),
        color: FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)],
        rotation: randomBetween(0, Math.PI * 2),
        rotationSpeed: randomBetween(-7, 7),
        shape: particleShape,
        life: 0,
        maxLife: maxLife * randomBetween(0.72, 1.15),
        wobble: randomBetween(0, Math.PI * 2),
        wobbleSpeed: randomBetween(1.6, 4.4),
        wobbleAmount: randomBetween(6, 20),
      });
    }

    if (!fxRaf) {
      fxLastTime = 0;
      fxRaf = window.requestAnimationFrame(updateFx);
    }
  }

  function updateFx(now) {
    if (!fxCtx) return;
    if (!fxLastTime) fxLastTime = now;
    const dt = Math.min(0.05, (now - fxLastTime) / 1000);
    fxLastTime = now;

    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life += dt;

      if (p.life >= p.maxLife || p.y > fxHeight + 90) {
        particles.splice(i, 1);
        continue;
      }

      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(0.996, dt * 60);
      p.x += p.vx * dt + Math.sin(p.wobble) * p.wobbleAmount * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;
      p.wobble += p.wobbleSpeed * dt;

      const fadeIn = Math.min(1, p.life / 0.06);
      const fadeOut = Math.min(1, (p.maxLife - p.life) / 0.55);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rotation);
      fxCtx.globalAlpha = alpha;
      fxCtx.fillStyle = p.color;

      if (p.shape === 'heart') {
        drawHeartShape(fxCtx, p.size * 0.78);
      } else if (p.shape === 'star') {
        drawStarShape(fxCtx, p.size * 0.9);
      } else if (p.shape === 'circle') {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        fxCtx.fill();
      } else {
        fxCtx.fillRect(-p.size * 0.55, -p.size * 0.28, p.size * 1.1, p.size * 0.56);
      }

      fxCtx.restore();
    }

    if (particles.length) {
      fxRaf = window.requestAnimationFrame(updateFx);
    } else {
      fxRaf = null;
      fxLastTime = 0;
      fxCtx.clearRect(0, 0, fxWidth, fxHeight);
    }
  }

  function celebrate() {
    if (reduceMotion) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const small = w < 700;
    const sideCount = small ? 36 : 62;
    const centerCount = small ? 42 : 72;

    spawnBurst(w * 0.12, h * 0.96, sideCount, {
      angle: -Math.PI / 2 + 0.3,
      spread: 0.9,
      speed: small ? 900 : 1120,
      gravity: 900,
      maxLife: 3,
    });
    window.setTimeout(() => {
      spawnBurst(w * 0.88, h * 0.96, sideCount, {
        angle: -Math.PI / 2 - 0.3,
        spread: 0.9,
        speed: small ? 900 : 1120,
        gravity: 900,
        maxLife: 3,
      });
    }, 170);
    window.setTimeout(() => {
      spawnBurst(w * 0.5, h * 0.42, centerCount, {
        angle: -Math.PI / 2,
        spread: 2.4,
        speed: small ? 620 : 760,
        gravity: 760,
        maxLife: 2.8,
      });
    }, 330);
  }

  /* ------------------------------------------------------------
     Музыкальная шкатулка (Web Audio, без внешних файлов)
     ------------------------------------------------------------ */
  const Music = (() => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const BEAT = 60 / 68;
    const LOOP_BEATS = 32;
    const LOOP_TIME = BEAT * LOOP_BEATS;
    const events = [];

    let ctx = null;
    let bus = null;
    let master = null;
    let timer = null;
    let playing = false;
    let nextLoopTime = 0;
    let nextIndex = 0;

    function addEvent(beat, midi, duration, gain) {
      events.push({ beat, midi, duration, gain });
    }

    // Аккорды: F — C/E — Dm7 — Bb — F/A — Gm7 — C7 — F
    const chords = [
      { start: 0, notes: [53, 60, 65, 69] },
      { start: 4, notes: [52, 60, 64, 67] },
      { start: 8, notes: [50, 57, 62, 65] },
      { start: 12, notes: [46, 53, 58, 62] },
      { start: 16, notes: [45, 53, 57, 60] },
      { start: 20, notes: [43, 50, 55, 58] },
      { start: 24, notes: [48, 55, 60, 64] },
      { start: 28, notes: [41, 48, 53, 57] },
    ];
    const arpeggioPattern = [0, 1, 2, 3, 2, 1, 2, 1];

    chords.forEach((chord) => {
      arpeggioPattern.forEach((noteIndex, step) => {
        addEvent(chord.start + step * 0.5, chord.notes[noteIndex], 0.68, 0.036);
      });
    });

    // Нежная мелодия поверх аккордов.
    const melody = [
      [0, 69, 1.5], [1.5, 72, 0.5], [2, 77, 1], [3, 76, 1],
      [4, 76, 1.5], [5.5, 74, 0.5], [6, 72, 2],
      [8, 74, 1.5], [9.5, 77, 0.5], [10, 81, 1], [11, 79, 1],
      [12, 77, 2], [14, 74, 1], [15, 72, 1],
      [16, 69, 1.5], [17.5, 72, 0.5], [18, 77, 1], [19, 79, 1],
      [20, 82, 1.5], [21.5, 81, 0.5], [22, 79, 2],
      [24, 76, 1], [25, 79, 1], [26, 84, 1], [27, 82, 1],
      [28, 81, 2], [30, 77, 2],
    ];
    melody.forEach(([beat, midi, duration]) => {
      addEvent(beat, midi, duration, 0.105);
    });
    events.sort((a, b) => a.beat - b.beat);

    function init() {
      if (!AudioContextClass) return false;
      ctx = new AudioContextClass();

      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(master);

      // Мягкое эхо, чтобы шкатулка звучала «в звёздном пространстве».
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.34;

      const feedback = ctx.createGain();
      feedback.gain.value = 0.25;

      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 2600;

      const wet = ctx.createGain();
      wet.gain.value = 0.22;

      bus.connect(delay);
      delay.connect(tone);
      tone.connect(wet);
      wet.connect(master);
      delay.connect(feedback);
      feedback.connect(delay);

      return true;
    }

    function playNote(midi, when, duration, gain) {
      if (!ctx || !bus) return;
      const frequency = 440 * Math.pow(2, (midi - 69) / 12);
      const end = when + Math.max(0.58, duration * 1.85);

      const voice = ctx.createGain();
      voice.gain.setValueAtTime(0.0001, when);
      voice.gain.linearRampToValueAtTime(gain, when + 0.012);
      voice.gain.exponentialRampToValueAtTime(0.0001, end);
      voice.connect(bus);

      const fundamental = ctx.createOscillator();
      fundamental.type = 'sine';
      fundamental.frequency.value = frequency;
      fundamental.connect(voice);

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.value = frequency * 2.003;

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.16;
      overtone.connect(overtoneGain);
      overtoneGain.connect(voice);

      fundamental.start(when);
      overtone.start(when);
      fundamental.stop(end + 0.05);
      overtone.stop(end + 0.05);

      fundamental.onended = () => {
        voice.disconnect();
        overtoneGain.disconnect();
      };
    }

    function scheduleAhead() {
      if (!ctx || !playing) return;
      const horizon = ctx.currentTime + 1.6;
      let guard = 0;

      while (guard < 600) {
        guard += 1;
        const event = events[nextIndex];
        if (!event) break;
        const time = nextLoopTime + event.beat * BEAT;
        if (time > horizon) break;

        if (time >= ctx.currentTime - 0.04) {
          playNote(event.midi, time, event.duration, event.gain);
        }

        nextIndex += 1;
        if (nextIndex >= events.length) {
          nextIndex = 0;
          nextLoopTime += LOOP_TIME;
        }
      }
    }

    function restartSchedule() {
      if (!ctx) return;
      window.clearInterval(timer);
      nextLoopTime = ctx.currentTime + 0.28;
      nextIndex = 0;
      scheduleAhead();
      timer = window.setInterval(scheduleAhead, 120);
    }

    async function start() {
      if (!AudioContextClass) return false;
      if (!ctx && !init()) return false;

      if (playing) {
        if (ctx.state === 'suspended') {
          try { await ctx.resume(); } catch (_) { return false; }
        }
        return ctx.state === 'running';
      }

      try {
        await ctx.resume();
      } catch (_) {
        return false;
      }
      if (ctx.state !== 'running') return false;

      playing = true;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.62, now + 2.4);
      restartSchedule();
      return true;
    }

    function stop() {
      if (!ctx) return;
      playing = false;
      window.clearInterval(timer);
      timer = null;

      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

      window.setTimeout(() => {
        if (!playing && ctx && ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        }
      }, 700);
    }

    function prime() {
      if (!AudioContextClass) return;
      if (!ctx && !init()) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    }

    function handleVisibility() {
      if (!ctx) return;
      if (doc.hidden) {
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (playing) {
        ctx.resume().catch(() => {});
      }
    }

    if (AudioContextClass) {
      doc.addEventListener('visibilitychange', handleVisibility);
    }

    return { start, stop, prime };
  })();

  let musicOn = false;

  function setMusicState(on) {
    musicOn = Boolean(on);
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(musicOn));
    soundBtn.setAttribute('aria-label', musicOn ? 'Выключить музыку' : 'Включить музыку');
    soundBtn.title = musicOn ? 'Выключить музыку' : 'Включить музыку';
    if (soundLabel) soundLabel.textContent = musicOn ? 'музыка' : 'включить';
  }

  if (!(window.AudioContext || window.webkitAudioContext) && soundBtn) {
    soundBtn.hidden = true;
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', async () => {
      if (musicOn) {
        Music.stop();
        setMusicState(false);
        return;
      }
      const ok = await Music.start();
      setMusicState(ok);
    });
  }

  // «Прогреваем» аудиоконтекст внутри первого же жеста пользователя.
  lock.addEventListener('pointerdown', () => Music.prime(), { once: true, passive: true });
  lock.addEventListener('keydown', () => Music.prime(), { once: true });

  /* ------------------------------------------------------------
     Интерактив: желание, сердечко, клики по фону
     ------------------------------------------------------------ */
  const wishMessages = [
    'Желание принято ✦ Я очень хочу, чтобы оно сбылось.',
    'Ещё одно? Сегодня можно всё ✦',
    'Звёзды всё записали. Теперь — только вперёд ✦',
  ];
  let wishIndex = 0;

  if (wishBtn && wishCard) {
    wishBtn.addEventListener('click', () => {
      wishCard.classList.remove('is-wished');
      void wishCard.offsetWidth;
      wishCard.classList.add('is-wished');

      if (wishResult) {
        wishResult.textContent = wishMessages[wishIndex % wishMessages.length];
        wishResult.classList.add('is-visible');
      }
      wishIndex += 1;

      if (reduceMotion || !fxCtx) return;
      const rect = wishBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      spawnBurst(cx, cy, 46, {
        angle: -Math.PI / 2,
        spread: 2.5,
        speed: 640,
        gravity: 700,
        maxLife: 2.8,
        shape: Math.random() < 0.5 ? 'star' : null,
      });
      window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.14, window.innerHeight * 0.16, 18, {
          angle: Math.PI / 3.2,
          spread: 0.5,
          speed: 520,
          gravity: 180,
          maxLife: 2.2,
          shape: 'star',
        });
      }, 120);
      window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.86, window.innerHeight * 0.12, 18, {
          angle: Math.PI - Math.PI / 3.2,
          spread: 0.5,
          speed: 520,
          gravity: 180,
          maxLife: 2.2,
          shape: 'star',
        });
      }, 220);
    });
  }

  if (heartBtn && finale) {
    heartBtn.addEventListener('click', () => {
      finale.classList.add('is-loved');
      heartBtn.classList.remove('is-popped');
      void heartBtn.offsetWidth;
      heartBtn.classList.add('is-popped');
      if (heartCaption) heartCaption.textContent = 'я так и знал ♥';

      if (reduceMotion || !fxCtx) return;
      const rect = heartBtn.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 58, {
        angle: -Math.PI / 2,
        spread: 2.4,
        speed: 680,
        gravity: 760,
        maxLife: 3,
      });
    });
  }

  doc.addEventListener(
    'pointerdown',
    (event) => {
      if (reduceMotion || !fxCtx) return;
      if (!body.classList.contains('is-unlocked')) return;
      if (event.target.closest('a, button, input, label, .paper')) return;

      const now = performance.now();
      if (now - lastClickBurst < 70) return;
      lastClickBurst = now;

      spawnBurst(event.clientX, event.clientY, 5, {
        angle: -Math.PI / 2,
        spread: 1.9,
        speed: 190,
        gravity: 320,
        maxLife: 1.6,
        sizeMin: 3,
        sizeMax: 5.5,
      });
    },
    { passive: true }
  );

  /* ------------------------------------------------------------
     Старт
     ------------------------------------------------------------ */
  function handleResize() {
    resizeStars();
    resizeFx();
  }

  let resizeRaf = null;
  window.addEventListener('resize', () => {
    if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = null;
      handleResize();
    });
  });

  if (reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener('change', (event) => {
      reduceMotion = event.matches;
      if (reduceMotion) {
        if (starRaf) window.cancelAnimationFrame(starRaf);
        starRaf = null;
        drawStars(performance.now());
        if (fxRaf) window.cancelAnimationFrame(fxRaf);
        fxRaf = null;
        particles = [];
        if (fxCtx) fxCtx.clearRect(0, 0, fxWidth, fxHeight);
      } else {
        startStars();
      }
    });
  }

  setMusicState(false);
  resizeStars();
  resizeFx();
  startStars();

  if (wasUnlocked()) {
    unlock({ instant: true });
  } else {
    window.setTimeout(() => {
      if (!isUnlocked && window.matchMedia('(pointer: fine)').matches) {
        focusFirst();
      }
    }, 600);
  }
})();
