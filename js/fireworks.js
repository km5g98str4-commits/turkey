/* Gentle canvas fireworks for the ending scene. */
window.TT = window.TT || {};
TT.fireworks = {};

TT.fireworks.start = function () {
  const canvas = document.getElementById("fireworks");
  if (!canvas) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  let W, H, particles = [], running = true;
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize(); window.addEventListener("resize", resize);

  const colors = ["#e0a951", "#f0d29b", "#e30a17", "#7fb0cf", "#2e7d5b", "#ffffff"];
  function burst(x, y) {
    const c = colors[(Math.random() * colors.length) | 0];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n, sp = 2 + Math.random() * 3.4;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c });
    }
  }
  let last = 0;
  function loop(t) {
    if (!running) return;
    ctx.fillStyle = "rgba(6,13,26,0.16)";
    ctx.fillRect(0, 0, W, H);
    if (t - last > 850) { last = t; burst(Math.random() * W, Math.random() * H * 0.55 + H * 0.08); }
    particles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= 0.012;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    particles = particles.filter((p) => p.life > 0);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  // auto-stop after a while to save battery
  setTimeout(() => { running = false; ctx.clearRect(0, 0, W, H); }, 16000);
};
