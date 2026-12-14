import * as THREE from 'three';

/**
 * Texturas dibujadas a mano en canvas. No hay fotos ni logotipos de fabricante:
 * solo las formas que hacen reconocible cada frontal.
 */
const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function usbA(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tongue: string) {
  ctx.fillStyle = '#060607';
  ctx.strokeStyle = '#55585e';
  ctx.lineWidth = 3;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = tongue;
  ctx.fillRect(x + w * 0.1, y + h * 0.5, w * 0.8, h * 0.28);
}

function jack(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#2c2e33';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#000';
  ctx.fill();
}

/** Frontal del Jonsbo N2: panel liso arriba, franja de puertos y rejilla de lamas diagonales abajo. */
export const nasFront = () =>
  make('nas', 1024, 1024, (ctx, w, h) => {
    const top = ctx.createLinearGradient(0, 0, 0, 460);
    top.addColorStop(0, '#222327');
    top.addColorStop(1, '#17181b');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, 460);
    // franja de puertos
    ctx.fillStyle = '#101113';
    ctx.fillRect(0, 460, w, 96);
    usbA(ctx, 380, 492, 72, 30, '#2f73dc');
    jack(ctx, 520, 507, 15);
    pill(ctx, 590, 497, 48, 20, 10);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.strokeStyle = '#55585e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(740, 507, 22, 0, Math.PI * 2);
    ctx.strokeStyle = '#7b7f87';
    ctx.lineWidth = 4;
    ctx.stroke();
    // rejilla
    ctx.fillStyle = '#08090a';
    ctx.fillRect(0, 556, w, h - 556);
    ctx.save();
    ctx.beginPath();
    ctx.rect(26, 580, w - 52, h - 606);
    ctx.clip();
    const run = h - 556;
    for (let x = -run; x < w + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + run * 1.25, 556);
      ctx.strokeStyle = '#25272b';
      ctx.lineWidth = 17;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 7, h);
      ctx.lineTo(x - 7 + run * 1.25, 556);
      ctx.strokeStyle = '#3a3d43';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 458, w, 3);
    ctx.fillRect(0, 554, w, 3);
  });

/** Frontal del OptiPlex Micro tumbado: malla de rombos y panel brillante con botón y puertos. */
export const dellFront = () =>
  make('dell', 1024, 204, (ctx, w, h) => {
    ctx.fillStyle = '#0a0b0c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2d3035';
    ctx.lineWidth = 6;
    for (let x = -h; x < w + h; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.6, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + h * 0.6, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // panel brillante
    const g = ctx.createLinearGradient(0, 86, 0, 196);
    g.addColorStop(0, '#1b1c20');
    g.addColorStop(0.5, '#08090a');
    g.addColorStop(1, '#101114');
    ctx.fillStyle = g;
    ctx.fillRect(16, 86, 640, 110);
    ctx.strokeStyle = '#34373c';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 86, 640, 110);
    ctx.beginPath();
    ctx.arc(72, 141, 32, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0e10';
    ctx.fill();
    ctx.strokeStyle = '#5b5f66';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#8b9098';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('OptiPlex 3050', 122, 142);
    jack(ctx, 330, 141, 15);
    jack(ctx, 384, 141, 15);
    usbA(ctx, 440, 124, 78, 34, '#2f73dc');
    usbA(ctx, 546, 124, 78, 34, '#3a3c40');
  });

/** Dónde cae cada boca RJ45 en la textura del frontal (px sobre 1024 de ancho). */
export function switchPorts(ports: number) {
  const start = 300;
  const step = Math.min(136, (1024 - start - 30) / ports);
  const pw = step * 0.82;
  return { start, step, pw };
}

/** Cara de puertos de un switch de sobremesa: modelo a la izquierda y las bocas en fila. */
export const switchFront = (label = 'TL-SG105S', ports = 5, silver = false) =>
  make(`switch-${label}-${ports}-${silver}`, 1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, silver ? '#c9ccd1' : '#2a2d33');
    g.addColorStop(1, silver ? '#a7abb1' : '#17191c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = silver ? '#3d4148' : '#9aa0a9';
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 40, 70);
    const { start, step, pw } = switchPorts(ports);
    const ph = 104;
    for (let i = 0; i < ports; i++) {
      const x = start + i * step;
      ctx.fillStyle = '#030304';
      ctx.fillRect(x, 96, pw, ph);
      ctx.fillRect(x + pw * 0.3, 74, pw * 0.4, 26);
      ctx.strokeStyle = silver ? '#7b8088' : '#4b4f56';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 96, pw, ph);
      ctx.fillStyle = '#a8894a';
      for (let k = 0; k < 8; k++) ctx.fillRect(x + pw * 0.14 + k * (pw * 0.094), 170, pw * 0.045, 26);
      ctx.fillStyle = silver ? '#4a4e55' : '#7d828a';
      ctx.font = '500 20px system-ui, sans-serif';
      ctx.fillText(String(i + 1), x + pw * 0.45, 226);
    }
  });

/** Frontal del Comet: boca RJ45, USB-C y HDMI sobre aluminio claro. */
export const kvmFront = () =>
  make('kvm', 512, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#dcdee1');
    g.addColorStop(1, '#bfc2c7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // RJ45
    ctx.fillStyle = '#050506';
    ctx.fillRect(40, 30, 130, 100);
    ctx.fillRect(80, 18, 50, 16);
    ctx.fillStyle = '#a8894a';
    for (let k = 0; k < 8; k++) ctx.fillRect(56 + k * 13, 104, 6, 22);
    // USB-C
    pill(ctx, 215, 62, 90, 34, 17);
    ctx.fillStyle = '#0a0a0b';
    ctx.fill();
    pill(ctx, 232, 74, 56, 10, 5);
    ctx.fillStyle = '#9fa3a9';
    ctx.fill();
    // HDMI
    ctx.beginPath();
    ctx.moveTo(340, 56);
    ctx.lineTo(470, 56);
    ctx.lineTo(470, 92);
    ctx.lineTo(455, 106);
    ctx.lineTo(355, 106);
    ctx.lineTo(340, 92);
    ctx.closePath();
    ctx.fillStyle = '#0a0a0b';
    ctx.fill();
  });

/** Chapa de bandeja con ranuras (el canal alfa hace los agujeros). */
export const shelfPlate = () => {
  const t = make('shelf', 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1b1c1f';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    for (let row = 0; row < 4; row++)
      for (let col = -1; col < 3; col++) {
        pill(ctx, col * 256 + (row % 2 ? 128 : 0) + 48, row * 128 + 50, 160, 28, 14);
        ctx.fill();
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
};

/** Raíl delantero: tres agujeros cuadrados por U. */
export const rail = (u: number) => {
  const t = make(`rail${u}`, 64, 128, (ctx, w, h) => {
    ctx.fillStyle = '#17181b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000';
    for (const y of [10, 53, 96]) ctx.fillRect(20, y, 24, 22);
    ctx.fillStyle = '#4a4e55';
    ctx.fillRect(0, 0, w, 2);
  });
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, u);
  return t;
};

/** Tablero de madera clara para la mesa: lamas con veta, generadas con un pseudoaleatorio fijo. */
export const wood = () => {
  const t = make('wood', 1024, 1024, (ctx, w, h) => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const planks = 6;
    for (let i = 0; i < planks; i++) {
      const y = (i * h) / planks;
      const tone = 168 + Math.floor(rnd() * 22);
      ctx.fillStyle = `rgb(${tone + 22},${tone - 8},${tone - 58})`;
      ctx.fillRect(0, y, w, h / planks);
      for (let k = 0; k < 70; k++) {
        const gy = y + rnd() * (h / planks);
        ctx.strokeStyle = `rgba(92,62,30,${0.04 + rnd() * 0.1})`;
        ctx.lineWidth = 1 + rnd() * 2;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.3, gy + (rnd() - 0.5) * 14, w * 0.7, gy + (rnd() - 0.5) * 14, w, gy + (rnd() - 0.5) * 8);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60,38,16,0.5)';
      ctx.fillRect(0, y, w, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
};

/** Trasera del switch: LED de alimentación, selector deslizante y conector de corriente. */
export const switchRear = (silver = false) =>
  make(`switch-rear-${silver}`, 1024, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, silver ? '#c4c7cc' : '#34373d');
    g.addColorStop(1, silver ? '#a3a7ad' : '#1d1f23');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = silver ? '#3d4148' : '#9aa0a9';
    ctx.font = '500 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Off      On', 600, 96);
    ctx.fillText('Loop Prevention', 600, 206);
    ctx.fillText('5V ⎓ 0.6A', 850, 70);
    ctx.fillStyle = '#0a0b0c';
    ctx.fillRect(552, 116, 96, 40);
    ctx.fillStyle = '#c9ccd1';
    ctx.fillRect(556, 120, 40, 32);
    ctx.beginPath();
    ctx.arc(850, 140, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#060607';
    ctx.fill();
    ctx.strokeStyle = '#5a5e66';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(850, 140, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#b9bcc2';
    ctx.fill();
  });

/** Tapa con relieve de rombos del disco externo. */
export const diamond = () => {
  const t = make('diamond', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1a1b1e';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 5;
    for (let i = -h; i < w + h; i += 32) {
      ctx.strokeStyle = '#2a2c31';
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.strokeStyle = '#111214';
      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 5);
  return t;
};

/** Tapa ranurada de una caja de plástico para SBC. */
export const ventLid = () =>
  make('vent-lid', 512, 768, (ctx, w, h) => {
    ctx.fillStyle = '#1b1c1f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#050506';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 2; c++) ctx.fillRect(70 + c * 200, 90 + r * 44, 170, 16);
    ctx.strokeStyle = '#2c2e33';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 48);
  });
