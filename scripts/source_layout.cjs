// The source manifest contains coordinates and hashes, never HTML or CSS.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

function geometry(page, number) {
  const {width, height, columns, margin, gap, font} = page;
  const fields = [width, height, columns, margin, gap, font];
  if (!fields.every(x => Number.isFinite(x) && x >= 0 && x <= 14400) ||
      ![1, 2].includes(columns) || width <= 2 * margin + gap || !height || !font ||
      (columns === 1 && gap !== 0)) {
    throw Error('Invalid paper geometry on source page ' + number);
  }
  return fields.join(',');
}

function checkImages(items, images, known, number) {
  // Repeated placements of the same pixels require separate Markdown images.
  const counts = new Map();
  for (const hash of images) counts.set(hash, (counts.get(hash) || 0) + 1);
  const backup = items.find(it => it.key === '原页' + number && it.file && counts.has(it.sha256));
  for (const item of items) {
    if (!item.file && backup) continue;
    if (!item.file || !counts.get(item.sha256)) {
      throw Error(`Missing source item on page ${number}: ${item.key} (${item.file || 'review crop'})`);
    }
    counts.set(item.sha256, counts.get(item.sha256) - 1);
  }
  // Supplementary images outside the inventory are allowed.
  for (const [hash, count] of counts) {
    if (count && known.has(hash)) throw Error(`Duplicate or misplaced source image on page ${number}: ${known.get(hash)}`);
  }
}

function render(input, layout, parser, images) {
  const plan = JSON.parse(fs.readFileSync(layout, 'utf8'));
  if (plan?.version !== 2 || !Array.isArray(plan.pages) || !plan.pages.length ||
      !plan.pages.every(page => Array.isArray(page?.items))) {
    throw Error('Invalid source-layout.json. Rescan the original PDF.');
  }
  const chunks = input.split(/^<!-- source-page: (\d+) -->[ \t]*\r?$/m);
  if (chunks.shift().trim() || chunks.length !== plan.pages.length * 2) {
    throw Error('Source layout: every original page needs one <!-- source-page: N --> marker');
  }

  const known = new Map();
  for (const page of plan.pages) {
    for (const item of page.items) {
      if (!item?.key || (item.file && !/^[a-f0-9]{64}$/.test(item.sha256))) {
        throw Error('Invalid source item. Rescan the original PDF.');
      }
      if (item.file) known.set(item.sha256, item.file);
    }
  }
  // Keep the anchors from source-text.json in the translation. Look up the
  // latest crop on this page, even when the manuscript lives in another folder.
  let current, number;
  parser.use({extensions: [{
    name: 'sourceAsset', level: 'block',
    start(src) {
      const i = src.indexOf('\n【原件：');
      if (i >= 0) return i + 1;
    },
    tokenizer(src) {
      const m = /^【原件：([^】\n]+)】[ \t]*(?:\n|$)/.exec(src);
      if (m) return {type: 'sourceAsset', raw: m[0], key: m[1]};
    },
    renderer({key}) {
      const item = current.items.find(it => it.key === key);
      if (!item?.file || /[\\/]/.test(item.file)) {
        throw Error('Unknown or unresolved source placeholder on page ' + number + ': ' + key);
      }
      const href = pathToFileURL(path.resolve(path.dirname(layout), 'assets', item.file)).href;
      return this.parser.renderer.image({href, text: key}) + '\n';
    }
  }]});
  return plan.pages.map((page, i) => {
    current = page;
    number = i + 1;
    if (+chunks[2 * i] !== number) throw Error('Source page out of order. Expected page ' + number);
    const metadata = geometry(page, number);
    const md = chunks[2 * i + 1];
    if (!md.trim()) throw Error('Empty translation on source page ' + number);
    images.length = 0;
    const content = parser.parse(md);
    if (content.includes('【原件：')) {
      throw Error('Put each source placeholder on its own line on page ' + number);
    }
    checkImages(page.items, images, known, number);
    return `<section class="source-page" data-page="${number}" data-layout="${metadata}">${content}</section>`;
  }).join('\n');
}

// Runs in the print document after decoding images and removing reader controls.
async function typeset(page) {
  return page.evaluate(async () => {
    const sheets = [...document.querySelectorAll('main > .source-page')];
    const styles = document.createElement('style');
    document.head.append(styles);
    const layouts = sheets.map((sheet, i) => {
      const [w, h, cols, margin, gap, font] = sheet.dataset.layout.split(',').map(Number);
      const vertical = Math.min(.1 * h, Math.max(.065 * h, margin * 1.09));
      const usable = h - 2 * vertical;
      const width = w - 2 * margin;
      const col = (width - gap) / cols;
      const name = 'paper' + i;
      sheet.style.cssText = `page:${name};width:${width}pt;column-count:${cols};column-gap:${gap}pt;--height:${usable}pt`;
      const css = `@page ${name} {
        size: ${w}pt ${h}pt; margin: ${vertical}pt ${margin}pt;
        @bottom-center {content:counter(page); font:8pt serif; color:#333}
      }`;
      if (i === 0) {
        const author = sheet.querySelector('h1 + p');
        if (author && author.textContent.length < 420 && !author.querySelector('img') &&
            !/[。！？]$/.test(author.textContent.trim())) author.classList.add('authors');
      }
      for (const fig of sheet.querySelectorAll('.figure')) {
        const img = fig.querySelector('img');
        if (!img) throw Error('Missing image on source page ' + sheet.dataset.page);
        const size = parseFloat(img.style.getPropertyValue('--figure-width')) || col;
        if (cols === 2 && size > col + 9) fig.classList.add('span');
        if (/^(式|无编号式)/.test(img.alt)) {
          fig.classList.add('formula');
          // A numbered crop includes whitespace between the equation and its
          // right-aligned tag. Centering the combined image shifts both left.
          const x = Number(img.dataset.sourceX);
          if (Number.isFinite(x)) {
            const singleColumn = cols === 2 && !fig.classList.contains('span');
            const left = singleColumn && x >= w / 2 ? margin + col + gap : margin;
            const available = singleColumn ? col : width;
            const offset = Math.max(0, Math.min(x - left, available - size));
            img.style.setProperty('margin-left', offset + 'pt', 'important');
          }
        }
      }
      return {sheet, cols, font, col, usable, width, css};
    });
    styles.textContent = layouts.map(p => p.css).join('\n');
    await document.fonts.ready;

    // Browser geometry is in CSS pixels (96/in), the source is in PDF points (72/in).
    const pt = 72 / 96;
    for (const {sheet, cols, font, col, usable, width} of layouts) {
      const base = Math.min(cols === 2 ? 10 : 11.4, Math.max(cols === 2 ? 9 : 9.7, font));
      const min = Math.max(8.25, base * .91);
      function setSize(t) {
        sheet.style.fontSize = (min + t * (base * 1.03 - min)) + 'pt';
        sheet.style.lineHeight = 1.27 + .28 * t;
        sheet.style.setProperty('--space', (1.4 + 2 * t) + 'pt');
      }
      const fail = kind => {
        throw Error(`${kind} overflow on source page ${sheet.dataset.page}. Split or resize it before printing.`);
      };
      setSize(1);
      for (const eq of sheet.querySelectorAll('.equation')) {
        const rendered = eq.querySelector('.katex-html');
        if (!rendered) continue;
        const need = rendered.scrollWidth * pt;
        if (need > col + 1 && cols === 2) eq.classList.add('span');
        if (need > width) {
          const scale = .97 * width / need;
          if (scale < .78) fail('Display math');
          eq.style.fontSize = scale + 'em';
        }
      }
      for (const math of sheet.querySelectorAll('p .katex, li .katex')) {
        if (math.closest('.equation')) continue;
        const need = Math.max(...[...math.getClientRects()].map(r => r.width)) * pt;
        if (need > col + 2) {
          const scale = .985 * col / need;
          if (scale < .78) fail('Inline math');
          math.style.fontSize = scale + 'em';
        }
      }
      // Prefer one sheet per original page, but allow continuation at a readable size.
      const fits = () => sheet.getBoundingClientRect().height * pt < usable - 2;
      if (!fits()) {
        setSize(0);
        if (fits()) {
          let lo = 0, hi = 1;
          for (let i = 0; i < 8; i++) {
            const mid = (lo + hi) / 2;
            setSize(mid);
            if (fits()) lo = mid;
            else hi = mid;
          }
          setSize(lo);
        } else setSize(.56);
      }
      for (const box of sheet.querySelectorAll('.algorithm, pre, blockquote')) {
        if (box.getBoundingClientRect().height * pt >= usable - 4) box.style.breakInside = 'auto';
      }
      for (const node of sheet.querySelectorAll('.figure,.figure img,.equation,.katex-display .katex-html')) {
        const rect = node.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.height * pt > usable - 1 ||
            (node.clientWidth && node.scrollWidth > node.clientWidth + 4)) fail(node.className || node.tagName);
      }
    }
    return {sheets: sheets.length, images: document.querySelectorAll('main img').length,
            math: document.querySelectorAll('main .katex').length};
  });
}
module.exports = {render, typeset};
