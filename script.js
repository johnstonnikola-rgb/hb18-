(() => {
  "use strict";

  const EVENT_DATE_ISO = "2026-12-05T18:00:00+03:00";

  const NO_HINTS = [
    "Подумай ещё чуть-чуть… подсказка: цифра 18 и кое-кто станет совсем взрослой 🤭",
    "Ну же, 5 декабря — день, который невозможно забыть ✨",
    "Ладно, подсказываю — скоро мой День рождения! Жми «Да!» 🎂"
  ];

  const stages = new Map();
  document.querySelectorAll(".stage").forEach((el) => {
    stages.set(Number(el.dataset.stage), el);
  });

  let currentStage = 1;
  let isTransitioning = false;
  let envelopeOpened = false;
  let noClickCount = 0;

  const envelopeBtn = document.getElementById("envelope-btn");
  const btnYes = document.getElementById("btn-yes");
  const btnNo = document.getElementById("btn-no");
  const noHint = document.getElementById("no-hint");
  const btnOpenInvite = document.getElementById("btn-open-invite");
  const discoBallBtn = document.getElementById("disco-ball");
  const btnRsvp = document.getElementById("btn-rsvp");
  const btnBackToInvite = document.getElementById("btn-back-to-invite");
  const countdownEl = document.getElementById("countdown");

  /* =========================================================
     1. Stage Navigation State Machine
     ========================================================= */
  function goToStage(nextStage) {
    if (nextStage === currentStage || isTransitioning) return;
    const prevEl = stages.get(currentStage);
    const nextEl = stages.get(nextStage);
    if (!prevEl || !nextEl) return;

    isTransitioning = true;
    prevEl.classList.remove("is-active");
    prevEl.classList.add("is-leaving");

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leaveDelay = prefersReduced ? 20 : 320;

    window.setTimeout(() => {
      prevEl.hidden = true;
      prevEl.classList.remove("is-leaving");

      nextEl.hidden = false;
      nextEl.classList.add("is-active");
      currentStage = nextStage;
      isTransitioning = false;

      if (window.scrollY > 10) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, leaveDelay);
  }

  /* =========================================================
     2. Canvas Particle & Heart Confetti Engine
     ========================================================= */
  const canvas = document.getElementById("confetti-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const particles = [];
  let rafId = null;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function drawHeartPath(c, size) {
    const s = size * 0.55;
    c.beginPath();
    c.moveTo(0, s * 0.72);
    c.bezierCurveTo(-s * 1.15, -s * 0.1, -s * 0.85, -s * 1.05, 0, -s * 0.38);
    c.bezierCurveTo(s * 0.85, -s * 1.05, s * 1.15, -s * 0.1, 0, s * 0.72);
    c.closePath();
  }

  function drawFourPointStar(c, r) {
    const inner = r * 0.34;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : inner;
      const x = Math.cos(angle) * rad;
      const y = Math.sin(angle) * rad;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
  }

  function spawnBurst(originX, originY, options = {}) {
    if (!ctx) return;
    const {
      count = 42,
      spread = 10,
      upwardBias = 6,
      shapes = ["heart", "square", "circle", "star"],
      colors = ["#8E1535", "#B8294F", "#E8ECF2", "#D4AF7A", "#FFFFFF"],
      gravity = 0.22,
      minSize = 6,
      maxSize = 13
    } = options;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.85) * spread;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - upwardBias,
        size: minSize + Math.random() * (maxSize - minSize),
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.18,
        gravity,
        drag: 0.985,
        alpha: 1,
        decay: 0.008 + Math.random() * 0.009
      });
    }

    if (!rafId) {
      rafId = window.requestAnimationFrame(tickParticles);
    }
  }

  function tickParticles() {
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02 || p.y > window.innerHeight + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === "heart") {
        drawHeartPath(ctx, p.size);
        ctx.fill();
      } else if (p.shape === "star") {
        drawFourPointStar(ctx, p.size * 0.58);
        ctx.fill();
      } else if (p.shape === "square") {
        ctx.fillRect(-p.size * 0.42, -p.size * 0.3, p.size * 0.84, p.size * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = window.requestAnimationFrame(tickParticles);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function elementCenter(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* =========================================================
     3. Stage 1: Envelope Opening Sequence
     ========================================================= */
  if (envelopeBtn) {
    envelopeBtn.addEventListener("click", () => {
      if (envelopeOpened) return;
      envelopeOpened = true;
      envelopeBtn.classList.add("is-opening");

      const { x, y } = elementCenter(envelopeBtn);
      window.setTimeout(() => {
        spawnBurst(x, y - 12, {
          count: 26,
          spread: 7.5,
          upwardBias: 4.5,
          shapes: ["star", "circle", "heart"],
          colors: ["#F4E3C1", "#FFFFFF", "#B8294F", "#D9E0EA"],
          minSize: 5,
          maxSize: 10
        });
      }, 280);

      window.setTimeout(() => {
        goToStage(2);
      }, 950);
    });
  }

  /* =========================================================
     4. Stage 2: Question ("Да" / "Нет")
     ========================================================= */
  if (btnYes) {
    btnYes.addEventListener("click", () => {
      const { x, y } = elementCenter(btnYes);
      spawnBurst(x, y, {
        count: 34,
        spread: 8.5,
        upwardBias: 5.5,
        shapes: ["heart", "star", "square"],
        colors: ["#7A102B", "#B8294F", "#E8ECF2", "#D4AF7A"]
      });
      goToStage(3);
    });
  }

  if (btnNo) {
    btnNo.addEventListener("click", () => {
      if (noClickCount >= NO_HINTS.length) {
        const { x, y } = elementCenter(btnNo);
        spawnBurst(x, y, {
          count: 30,
          spread: 8,
          upwardBias: 5,
          shapes: ["heart", "star"],
          colors: ["#7A102B", "#B8294F", "#D4AF7A", "#FFFFFF"]
        });
        goToStage(3);
        return;
      }

      const hintText = NO_HINTS[noClickCount];
      noClickCount += 1;

      if (noHint) {
        noHint.textContent = hintText;
        noHint.classList.add("is-visible");
      }

      btnNo.classList.remove("is-shaking");
      void btnNo.offsetWidth;
      btnNo.classList.add("is-shaking");

      if (noClickCount === NO_HINTS.length) {
        btnNo.textContent = "А, точно, вспомнил(а)!";
      }
    });
  }

  /* =========================================================
     5. Stage 3 -> Stage 4: Open Invitation
     ========================================================= */
  if (btnOpenInvite) {
    btnOpenInvite.addEventListener("click", () => {
      const { x, y } = elementCenter(btnOpenInvite);
      spawnBurst(x, y, {
        count: 32,
        spread: 9,
        upwardBias: 5.5,
        shapes: ["star", "circle", "heart"],
        colors: ["#E8ECF2", "#FFFFFF", "#D4AF7A", "#9A193A"],
        minSize: 5,
        maxSize: 11
      });
      goToStage(4);
    });
  }

  /* =========================================================
     6. Stage 4: Disco Ball Easter Egg & RSVP Confetti
     ========================================================= */
  if (discoBallBtn) {
    discoBallBtn.addEventListener("click", () => {
      const { x, y } = elementCenter(discoBallBtn);
      spawnBurst(x, y + 12, {
        count: 28,
        spread: 7,
        upwardBias: 3.2,
        shapes: ["star", "circle"],
        colors: ["#FFFFFF", "#E2E8F0", "#C5CEDB", "#F3E0B5"],
        gravity: 0.14,
        minSize: 5,
        maxSize: 10
      });
    });
  }

  if (btnRsvp) {
    btnRsvp.addEventListener("click", () => {
      const { x, y } = elementCenter(btnRsvp);
      spawnBurst(x, y, {
        count: 68,
        spread: 12,
        upwardBias: 7.5,
        shapes: ["heart", "square", "circle", "star"],
        colors: ["#7A102B", "#9A193A", "#C43B5F", "#E8ECF2", "#D4AF7A", "#FFFFFF"],
        minSize: 7,
        maxSize: 15
      });

      goToStage(5);

      window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.38, {
          count: 36,
          spread: 9.5,
          upwardBias: 4.5,
          shapes: ["heart", "star"],
          colors: ["#7A102B", "#B8294F", "#D4AF7A", "#FFFFFF"],
          gravity: 0.16,
          minSize: 7,
          maxSize: 13
        });
      }, 450);
    });
  }

  if (btnBackToInvite) {
    btnBackToInvite.addEventListener("click", () => {
      goToStage(4);
    });
  }

  /* =========================================================
     7. Procedural Faceted Mirror Tiles for Disco Ball SVG
     ========================================================= */
  function populateDiscoTiles() {
    const group = document.getElementById("disco-tiles");
    if (!group) return;

    const svgNS = "http://www.w3.org/2000/svg";
    const cx = 60;
    const cy = 96;
    const radius = 44;
    const rows = 9;
    const cols = 10;
    const palette = ["#F9FAFC", "#DCE3ED", "#B4BFCE", "#8D97A8", "#FFFFFF", "#6A7385"];

    for (let r = 0; r < rows; r++) {
      const yFrac = (r + 0.5) / rows;
      const y = cy - radius + yFrac * (radius * 2);
      const tileH = (radius * 2) / rows - 1.1;

      for (let c = 0; c < cols; c++) {
        const xFrac = (c + 0.5) / cols;
        const x = cx - radius + xFrac * (radius * 2);
        const tileW = (radius * 2) / cols - 1.1;

        const dx = (x - cx) / radius;
        const dy = (y - cy) / radius;
        if (dx * dx + dy * dy > 1.1) continue;

        // Spherical lighting bias toward upper-left highlight
        const light = Math.max(0, 1 - Math.hypot(dx + 0.35, dy + 0.35) * 0.72);
        const idx = Math.min(
          palette.length - 1,
          Math.max(0, Math.floor((1 - light) * palette.length + ((r * 3 + c * 5) % 2) * 0.8))
        );

        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", (x - tileW / 2).toFixed(2));
        rect.setAttribute("y", (y - tileH / 2).toFixed(2));
        rect.setAttribute("width", tileW.toFixed(2));
        rect.setAttribute("height", tileH.toFixed(2));
        rect.setAttribute("rx", "1");
        rect.setAttribute("fill", palette[idx]);
        rect.setAttribute("class", "disco-tile");
        rect.style.setProperty("--twinkle-dur", `${(2.1 + ((r + c) % 5) * 0.45).toFixed(2)}s`);
        rect.style.setProperty("--twinkle-delay", `${(-((r * 7 + c * 3) % 10) * 0.25).toFixed(2)}s`);
        group.appendChild(rect);
      }
    }
  }

  /* =========================================================
     8. Ambient Background Disco Glints
     ========================================================= */
  function populateAmbientLights() {
    const container = document.getElementById("disco-lights");
    if (!container) return;

    const count = 18;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "ambient-glint";
      const size = 4 + (i % 4) * 3;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${(i * 37 + 11) % 96}%`;
      dot.style.top = `${(i * 53 + 7) % 94}%`;
      dot.style.setProperty("--dur", `${(3.8 + (i % 5) * 1.1).toFixed(1)}s`);
      dot.style.setProperty("--delay", `${(-i * 0.7).toFixed(1)}s`);
      container.appendChild(dot);
    }
  }

  /* =========================================================
     9. Live Russian Countdown Timer
     ========================================================= */
  function pluralizeRu(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const mod10 = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (mod10 > 1 && mod10 < 5) return few;
    if (mod10 === 1) return one;
    return many;
  }

  function updateCountdown() {
    if (!countdownEl) return;
    const target = new Date(EVENT_DATE_ISO).getTime();
    const diff = target - Date.now();

    if (Number.isNaN(target) || diff <= 0) {
      countdownEl.textContent = "";
      countdownEl.hidden = true;
      return;
    }
    countdownEl.hidden = false;

    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    const dLabel = pluralizeRu(days, "день", "дня", "дней");
    const hLabel = pluralizeRu(hours, "час", "часа", "часов");
    const mLabel = pluralizeRu(minutes, "минута", "минуты", "минут");

    countdownEl.textContent = `До встречи осталось: ${days} ${dLabel}, ${hours} ${hLabel} и ${minutes} ${mLabel}`;
  }

  populateDiscoTiles();
  populateAmbientLights();
  updateCountdown();
  window.setInterval(updateCountdown, 1000);
})();
