// Drawing fish that look like their species: body shape, fins, tail wag
// and the pattern each species wears (bars, patches, spots, glow-line…).

function bodyPath(ctx, len, hgt) {
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);                                   // nose
  ctx.bezierCurveTo(len * 0.28, -hgt * 0.52, -len * 0.18, -hgt * 0.55, -len * 0.42, -hgt * 0.16);
  ctx.bezierCurveTo(-len * 0.5, 0, -len * 0.5, 0, -len * 0.42, hgt * 0.16);
  ctx.bezierCurveTo(-len * 0.18, hgt * 0.55, len * 0.28, hgt * 0.52, len * 0.5, 0);
  ctx.closePath();
}

function paintPattern(ctx, species, len, hgt, phase) {
  ctx.save();
  bodyPath(ctx, len, hgt);
  ctx.clip();
  ctx.fillStyle = species.patternColor;
  if (species.pattern === 'bars') {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i += 1) {
      const x = len * (0.3 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.045, hgt * 0.55, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.globalAlpha = 0.8;
    ctx.fillRect(-len * 0.48, -hgt * 0.07, len * 0.96, hgt * 0.15);
  } else if (species.pattern === 'patches') {
    ctx.globalAlpha = 0.92;
    const blobs = [[0.24, -0.16, 0.17], [-0.02, 0.14, 0.21], [-0.3, -0.1, 0.14], [0.38, 0.12, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, hgt * by, len * br, hgt * br * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < 14; i += 1) {
      const x = len * (0.38 - (i % 7) * 0.13);
      const y = hgt * ((i % 2 === 0 ? -1 : 1) * (0.12 + (i % 3) * 0.1));
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.6, len * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = species.patternColor;
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let row = -2; row <= 2; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        ctx.beginPath();
        ctx.arc(len * (0.34 - col * 0.12), hgt * row * 0.19, len * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'mottle') {
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 9; i += 1) {
      const x = len * (0.34 - i * 0.1);
      const y = hgt * Math.sin(i * 2.3 + phase * 0.1) * 0.22;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.07, hgt * 0.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glowline') {
    ctx.globalAlpha = 0.95;
    ctx.shadowColor = species.patternColor;
    ctx.shadowBlur = 12;
    ctx.fillRect(-len * 0.48, -hgt * 0.045, len * 0.96, hgt * 0.09);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x, y). dir: 1 faces right, -1 faces left.
// opts: {alpha, tilt, hooked, glow} — a hooked fish thrashes nose-up.
export function drawFish(ctx, species, x, y, len, dir, phase, opts = {}) {
  const eel = species.id === 'velvet-eel';
  const hgt = len * (eel ? 0.2 : species.id === 'glass-pike' ? 0.27 : 0.4);
  const wag = Math.sin(phase * 6) * (opts.hooked ? 0.5 : 0.22);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) * dir);
  ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-len * 0.44, 0);
  ctx.rotate(wag);
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.2, -hgt * 0.62, -len * 0.26, -hgt * 0.72);
  ctx.quadraticCurveTo(-len * 0.16, 0, -len * 0.26, hgt * 0.72);
  ctx.quadraticCurveTo(-len * 0.2, hgt * 0.62, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.86, -len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.42, len * 0.16, -hgt * 0.4);
  ctx.fill();

  // Body with a light belly.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  if (opts.glow || species.legendary) {
    ctx.shadowColor = 'rgba(255, 196, 64, 0.85)';
    ctx.shadowBlur = 26;
  }
  bodyPath(ctx, len, hgt);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  paintPattern(ctx, species, len, hgt, phase);

  // Pectoral fin, gill curve, eye and mouth.
  ctx.fillStyle = species.fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.2, len * 0.11, hgt * 0.16, 0.7 + wag * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
  ctx.strokeStyle = 'rgba(20, 30, 40, 0.35)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.42, -0.9, 0.9);
  ctx.stroke();
  const eyeR = Math.max(2, len * 0.035);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, eyeR * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20, 30, 40, 0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.46, hgt * 0.06, len * 0.045, 0.4, 2.2);
  ctx.stroke();

  // Catfish whiskers.
  if (species.id === 'mudwhisker') {
    ctx.strokeStyle = 'rgba(230, 235, 240, 0.8)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, hgt * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.66, hgt * 0.3 * s, len * 0.6, hgt * 0.52 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Length in pixels for a caught fish, from its real length in cm.
export function fishPixelLength(lengthCm) {
  return 34 + lengthCm * 1.25;
}
