// הורדות: CSV (עם BOM כדי שאקסל יקרא עברית) ו-PNG מתוך SVG

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export type Cell = string | number | null | undefined;

export function downloadCSV(rows: Cell[][], name: string) {
  const esc = (x: Cell) => {
    const s = x == null ? '' : String(x);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const text = '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  download(new Blob([text], { type: 'text/csv;charset=utf-8' }), name.endsWith('.csv') ? name : name + '.csv');
}

const STYLE_PROPS = [
  'fill',
  'stroke',
  'stroke-width',
  'opacity',
  'font-size',
  'font-weight',
  'font-family',
  'fill-opacity',
  'stroke-opacity',
  'text-anchor',
  'stroke-dasharray',
  'paint-order',
  'stroke-linejoin',
];

/** מצלם את ה-SVG הראשון בתוך האלמנט, עם כותרת ומקור, לקובץ PNG */
export async function downloadPNG(container: HTMLElement | null, name: string, title: string, source: string) {
  const svg = container?.querySelector('svg');
  if (!svg) return;
  const box = svg.getBoundingClientRect();
  const w = Math.round(box.width);
  const h = Math.round(box.height);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  const srcEls = svg.querySelectorAll('*');
  const dstEls = clone.querySelectorAll('*');
  srcEls.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const d = dstEls[i] as SVGElement;
    for (const p of STYLE_PROPS) {
      const v = cs.getPropertyValue(p);
      if (v) d.style.setProperty(p, v);
    }
  });
  const xml = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('svg'));
    img.src = url;
  });
  const scale = 2;
  const pad = 28;
  const head = 64;
  const foot = 40;
  const canvas = document.createElement('canvas');
  canvas.width = (w + pad * 2) * scale;
  canvas.height = (h + head + foot) * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, w + pad * 2, h + head + foot);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#102A43';
  ctx.font = '700 20px Heebo, sans-serif';
  ctx.fillText(title, w + pad, 38);
  ctx.drawImage(img, pad, head, w, h);
  ctx.fillStyle = '#64788A';
  ctx.font = '400 12px Heebo, sans-serif';
  ctx.fillText('מקור: ' + source + ' · Justice Atlas · משרד המשפטים בנתונים', w + pad, h + head + 26);
  URL.revokeObjectURL(url);
  canvas.toBlob((b) => b && download(b, name.endsWith('.png') ? name : name + '.png'), 'image/png');
}
