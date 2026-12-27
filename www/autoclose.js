// --- KRIWEB Auto-Close + Overtype Skip-Over (Mobile + Desktop) ---
(() => {
  if (!window.cm || window.__kwAutoCloseLoaded) return;
  window.__kwAutoCloseLoaded = true;
  const cm = window.cm;

  // Enable native option for hardware keyboards
  cm.setOption('autoCloseBrackets', true);

  const PAIRS = {
    '(': ')',
    '{': '}',
    '[': ']',
    '"': '"',
    "'": "'",
    '`': '`'
  };
  const CLOSERS = new Set([')', '}', ']', '"', "'", '`']);

  let busy = false;
  cm.on('change', (inst, ch) => {
    if (busy || !ch) return;
    if (ch.origin === '+autoClose' || ch.origin === 'setValue' || ch.origin === 'complete' || ch.origin === '+emmet' || ch.origin === '+colorPick') return;
    const txt = (ch.text || []).join('');
    if (txt.length !== 1) return;

    const cur = inst.getCursor();
    const line = inst.getLine(cur.line);
    const nextChar = line[cur.ch];

    // 1. Overtype / Skip-over: if user typed a closing bracket/quote and the exact same char is right after the cursor
    if (CLOSERS.has(txt) && nextChar === txt) {
      // For quotes, only skip-over (don't auto-insert another quote right after)
      busy = true;
      try {
        inst.replaceRange('', { line: cur.line, ch: cur.ch }, { line: cur.line, ch: cur.ch + 1 }, '+autoClose');
      } finally {
        busy = false;
      }
      return;
    }

    // 2. Auto-close opening bracket or quote
    const closeChar = PAIRS[txt];
    if (!closeChar) return;

    busy = true;
    try {
      inst.replaceRange(closeChar, cur, cur, '+autoClose');
      inst.setCursor(cur);
    } finally {
      busy = false;
    }
  });
})();
