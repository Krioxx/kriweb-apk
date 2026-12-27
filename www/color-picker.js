// --- KRIWEB VS Code-Style CSS Color Swatch & Picker ---
(() => {
  if (!window.cm || window.__kwColorPickerLoaded) return;
  window.__kwColorPickerLoaded = true;

  const COLOR_RE = /(#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*[\d.]+)?\s*\)|hsla?\(\s*\d+\s*,\s*[\d.]+%\s*,\s*[\d.]+%(?:\s*,\s*[\d.]+)?\s*\)|\b(?:red|blue|green|yellow|orange|purple|pink|cyan|magenta|white|black|gray|grey|lime|navy|teal|aqua|maroon|olive|silver|gold|coral|indigo|violet|crimson|salmon|tomato|turquoise|wheat|khaki)\b)/gi;

  // Color conversion helpers
  const ctx = document.createElement('canvas').getContext('2d');
  function toHex(str) {
    ctx.fillStyle = '#000000';
    ctx.fillStyle = str;
    return ctx.fillStyle.startsWith('#') ? ctx.fillStyle : '#000000';
  }
  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6);
    const num = parseInt(n, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  }
  function formatColor(hex, fmt) {
    if (fmt === 'hex') return hex;
    const [r, g, b] = hexToRgb(hex);
    if (fmt === 'rgb') return `rgb(${r}, ${g}, ${b})`;
    const [h, s, l] = rgbToHsl(r, g, b);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

  // Popup Picker UI
  const popup = document.createElement('div');
  popup.id = 'kw-color-popup';
  popup.style.cssText = 'display:none;position:fixed;z-index:999999;background:#111526;border:1px solid rgba(56,189,248,0.45);border-radius:10px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,0.65);width:210px;font:12px monospace;color:#fff;';
  popup.innerHTML = `
    <div id="kw-cp-bar" title="Click to switch HEX / RGB / HSL" style="height:26px;border-radius:6px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,0.9);border:1px solid rgba(255,255,255,0.2);margin-bottom:8px;">#ff0000</div>
    <input id="kw-cp-input" type="color" style="width:100%;height:36px;border:none;background:none;cursor:pointer;padding:0;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:10px;color:#94a3b8;">
      <span>Tap bar: HEX/RGB/HSL</span>
      <button id="kw-cp-close" type="button" style="background:#1e293b;color:#fff;border:none;border-radius:4px;padding:2px 7px;cursor:pointer;">Done</button>
    </div>
  `;
  document.body.appendChild(popup);

  const cpBar = document.getElementById('kw-cp-bar');
  const cpInput = document.getElementById('kw-cp-input');
  const cpClose = document.getElementById('kw-cp-close');

  const formats = ['hex', 'rgb', 'hsl'];
  let activeFmt = 0;
  let activeRange = null; // { from, to }

  function updateCode(newHex) {
    if (!activeRange) return;
    const out = formatColor(newHex, formats[activeFmt]);
    cpBar.style.background = newHex;
    cpBar.textContent = out;
    window.cm.replaceRange(out, activeRange.from, activeRange.to, '+colorPick');
    activeRange.to = { line: activeRange.from.line, ch: activeRange.from.ch + out.length };
  }

  cpBar.onclick = () => {
    activeFmt = (activeFmt + 1) % formats.length;
    updateCode(cpInput.value);
  };
  cpInput.oninput = () => updateCode(cpInput.value);
  cpClose.onclick = () => { popup.style.display = 'none'; };

  let hideTimer;
  popup.onmouseenter = () => clearTimeout(hideTimer);
  popup.onmouseleave = () => { hideTimer = setTimeout(() => { popup.style.display = 'none'; }, 350); };

  function openPicker(el, val, from, to) {
    clearTimeout(hideTimer);
    const hex = toHex(val);
    activeFmt = /^hsl/i.test(val) ? 2 : /^rgb/i.test(val) ? 1 : 0;
    activeRange = { from, to };
    cpInput.value = hex;
    cpBar.style.background = hex;
    cpBar.textContent = formatColor(hex, formats[activeFmt]);
    const r = el.getBoundingClientRect();
    popup.style.display = 'block';
    popup.style.left = Math.min(window.innerWidth - 225, Math.max(10, r.left)) + 'px';
    popup.style.top = Math.min(window.innerHeight - 120, r.bottom + 8) + 'px';
  }

  // Render color swatches in editor
  let marks = [];
  function renderSwatches() {
    marks.forEach(m => m.clear());
    marks = [];
    const file = (window.activeFile || '').toLowerCase();
    if (!file.endsWith('.css') && !file.endsWith('.html') && !file.endsWith('.jsx')) return;

    const lineCount = window.cm.lineCount();
    for (let i = 0; i < lineCount; i++) {
      const text = window.cm.getLine(i);
      if (!text) continue;
      COLOR_RE.lastIndex = 0;
      let match;
      while ((match = COLOR_RE.exec(text)) !== null) {
        const val = match[0];
        const from = { line: i, ch: match.index };
        const to = { line: i, ch: match.index + val.length };
        const sw = document.createElement('span');
        sw.title = 'Hover/Tap to pick color';
        sw.style.cssText = `display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:4px;vertical-align:middle;border:1px solid rgba(255,255,255,0.65);cursor:pointer;background:${val};`;
        sw.onmouseenter = () => openPicker(sw, val, from, to);
        sw.onclick = (e) => { e.stopPropagation(); openPicker(sw, val, from, to); };
        marks.push(window.cm.setBookmark(from, { widget: sw, insertLeft: true }));
      }
    }
  }

  let swTimer;
  window.cm.on('change', (inst, ch) => {
    if (ch && ch.origin === '+colorPick') return;
    clearTimeout(swTimer);
    swTimer = setTimeout(renderSwatches, 220);
  });
  setTimeout(renderSwatches, 200);
})();
