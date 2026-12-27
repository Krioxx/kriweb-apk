// --- KRIWEB Full VS Code Shortcuts, Emmet & Command Palette ---
(() => {
  if (!window.cm) return;
  const cm = window.cm;

  const HTML_BOILER = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Document</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  |
  <script src="script.js"><\/script>
</body>
</html>`;

  const CSS_MAP = {
    'd:f': 'display: flex;',
    'd:n': 'display: none;',
    'd:ib': 'display: inline-block;',
    'pos:a': 'position: absolute;',
    'pos:r': 'position: relative;',
    'maw': 'max-width: ;',
    'miw': 'min-width: ;',
    'ff': 'font-family: ;',
    'lh': 'line-height: ;',
    'z': 'z-index: ;',
    '!': '!important'
  };

  const LOREM = 'Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam voluptates, quod quae quia quibusdam quos voluptatibus quidem voluptatum.';

  function expandCSS(abbr) {
    if (CSS_MAP[abbr]) return CSS_MAP[abbr];
    let m;
    if ((m = abbr.match(/^([whmp])(\d+)(p)?$/))) {
      const prop = { w: 'width', h: 'height', m: 'margin', p: 'padding' }[m[1]];
      return `${prop}: ${m[2]}${m[3] ? '%' : 'px'};`;
    }
    if ((m = abbr.match(/^fz(\d+)$/))) return `font-size: ${m[1]}px;`;
    if ((m = abbr.match(/^fw(\d+)$/))) return `font-weight: ${m[1]};`;
    if ((m = abbr.match(/^bdr:(\d+)$/))) return `border-radius: ${m[1]}px;`;
    if ((m = abbr.match(/^bd(\d+)(#[0-9a-fA-F]{3,6})$/))) return `border: ${m[1]}px solid ${m[2]};`;
    return null;
  }

  function makeTag(token, idx = 1, inner = null) {
    let text = '';
    const txtM = token.match(/\{([^}]*)\}/);
    if (txtM) { text = txtM[1]; token = token.replace(txtM[0], ''); }

    let attrs = '';
    token = token.replace(/\[([^\]]+)\]/g, (_, a) => { attrs += ' ' + a; return ''; });

    let tag = 'div', id = '', classes = [];
    const tagM = token.match(/^([a-zA-Z][\w-]*)/);
    if (tagM) { tag = tagM[1]; token = token.slice(tag.length); }
    const parts = token.match(/[.#][\w$-]+/g) || [];
    parts.forEach(p => {
      const val = p.slice(1).replace(/\$/g, idx);
      if (p[0] === '#') id = val;
      else classes.push(val);
    });
    if (id) attrs = ` id="${id}"` + attrs;
    if (classes.length) attrs = ` class="${classes.join(' ')}"` + attrs;
    const body = inner !== null ? `\n  ${inner.replace(/\n/g, '\n  ')}\n` : text;
    return `<${tag}${attrs}>${body}</${tag}>`;
  }

  // Recursive Emmet parser supporting >, +, ^, (), *, $, {}, []
  function expandHTML(abbr) {
    if (!abbr) return null;
    if (abbr === '!') return HTML_BOILER;
    if (abbr === 'link:css') return '<link rel="stylesheet" href="style.css">';
    if (/^lorem(\d*)$/.test(abbr)) {
      const n = parseInt(abbr.slice(5), 10);
      if (!n) return LOREM;
      const words = LOREM.split(' ');
      return Array.from({ length: n }, (_, i) => words[i % words.length]).join(' ');
    }

    // Handle top-level groups & + siblings
    if (abbr.includes('(') && abbr.includes(')')) {
      const parts = [];
      let depth = 0, cur = '';
      for (const ch of abbr) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === '+' && depth === 0) { parts.push(cur); cur = ''; }
        else cur += ch;
      }
      if (cur) parts.push(cur);
      if (parts.length > 1) {
        return parts.map(p => expandHTML(p.replace(/^\(|\)$/g, ''))).filter(Boolean).join('\n');
      }
      if (abbr.startsWith('(') && abbr.endsWith(')')) return expandHTML(abbr.slice(1, -1));
    }

    // Handle climb-up ^ operator (e.g. div>p^span)
    if (abbr.includes('^')) {
      const [left, right] = abbr.split('^');
      return expandHTML(left) + '\n' + expandHTML(right);
    }

    // Handle child > operator
    if (abbr.includes('>')) {
      const idx = abbr.indexOf('>');
      const parent = abbr.slice(0, idx);
      const child = abbr.slice(idx + 1);
      return makeTag(parent, 1, expandHTML(child) || makeTag(child));
    }

    // Handle sibling + operator
    if (abbr.includes('+')) {
      return abbr.split('+').map(t => expandHTML(t) || makeTag(t)).join('\n');
    }

    // Handle multiplication *
    const mult = abbr.match(/^(.+)\*(\d+)$/);
    if (mult) {
      return Array.from({ length: Math.min(20, +mult[2]) }, (_, i) => makeTag(mult[1], i + 1)).join('\n');
    }

    if (/^[.#a-zA-Z]/.test(abbr) && !/\s/.test(abbr)) {
      if (/^[a-zA-Z]+$/.test(abbr) && !['div','span','p','a','h1','h2','h3','ul','li','section','main','header','footer','nav','button','input','form','label','canvas'].includes(abbr)) return null;
      return makeTag(abbr);
    }
    return null;
  }

  function runEmmet() {
    const cur = cm.getCursor();
    const line = cm.getLine(cur.line).slice(0, cur.ch);
    const m = line.match(/([^\s]+)$/);
    if (!m) return false;
    const abbr = m[1];
    const file = (window.activeFile || '').toLowerCase();
    let out = null;
    if (file.endsWith('.css')) out = expandCSS(abbr);
    else out = expandHTML(abbr) || expandCSS(abbr); // Works in HTML, JS & JSX
    if (!out) return false;

    const from = { line: cur.line, ch: cur.ch - abbr.length };
    const pipe = out.indexOf('|');
    const clean = out.replace('|', '');
    cm.replaceRange(clean, from, cur, '+emmet');
    if (pipe !== -1) {
      const before = clean.slice(0, pipe).split('\n');
      cm.setCursor({ line: from.line + before.length - 1, ch: before.length === 1 ? from.ch + before[0].length : before[before.length - 1].length });
    }
    return true;
  }

  function toggleComment() {
    const l = cm.getCursor().line, t = cm.getLine(l);
    const isH = (window.activeFile || '').toLowerCase().endsWith('.html');
    const out = isH
      ? (t.trim().startsWith('<!--') ? t.replace(/^\s*<!--\s?|\s?-->\s*$/g, '') : `<!-- ${t} -->`)
      : (t.trim().startsWith('//') ? t.replace(/\/\/\s?/, '') : `// ${t}`);
    cm.replaceRange(out, { line: l, ch: 0 }, { line: l, ch: t.length });
  }

  function dupLine(up = false) {
    const l = cm.getCursor().line, t = cm.getLine(l);
    if (up) cm.replaceRange(t + '\n', { line: l, ch: 0 });
    else cm.replaceRange('\n' + t, { line: l, ch: t.length });
  }

  function delLine() {
    const l = cm.getCursor().line;
    cm.replaceRange('', { line: l, ch: 0 }, { line: l + 1, ch: 0 });
  }

  function moveLine(dir) {
    const l = cm.getCursor().line, ch = cm.getCursor().ch;
    if (dir < 0 && l === 0) return;
    if (dir > 0 && l >= cm.lineCount() - 1) return;
    const c = cm.getLine(l), o = cm.getLine(l + dir);
    if (dir < 0) cm.replaceRange(c + '\n' + o, { line: l - 1, ch: 0 }, { line: l, ch: c.length });
    else cm.replaceRange(o + '\n' + c, { line: l, ch: 0 }, { line: l + 1, ch: o.length });
    cm.setCursor({ line: l + dir, ch });
  }

  function addCursor(dir) {
    const sels = cm.listSelections();
    const base = dir < 0 ? sels[0].head : sels[sels.length - 1].head;
    const nl = base.line + dir;
    if (nl < 0 || nl >= cm.lineCount()) return;
    cm.addSelection({ line: nl, ch: Math.min(base.ch, cm.getLine(nl).length) });
  }

  function selectNextMatch() {
    const sel = cm.getSelection();
    if (!sel) {
      const w = cm.findWordAt(cm.getCursor());
      cm.setSelection(w.anchor, w.head);
      return;
    }
    const last = cm.listSelections().slice(-1)[0].head;
    const text = cm.getValue();
    const startIdx = cm.indexFromPos(last);
    let idx = text.indexOf(sel, startIdx);
    if (idx === -1) idx = text.indexOf(sel, 0);
    if (idx !== -1) cm.addSelection(cm.posFromIndex(idx), cm.posFromIndex(idx + sel.length));
  }

  function formatDoc() {
    const lines = cm.lineCount();
    cm.operation(() => { for (let i = 0; i < lines; i++) cm.indentLine(i, 'smart'); });
  }

  function wrapWithAbbr() {
    const sel = cm.getSelection();
    if (!sel) { alert('Highlight some code first to wrap!'); return; }
    const abbr = prompt('Emmet: Wrap with Abbreviation (e.g. div.card):', 'div.card');
    if (!abbr) return;
    const wrapped = makeTag(abbr, 1, sel);
    cm.replaceSelection(wrapped, 'around');
  }

  function toggleSidebar() {
    const sb = document.querySelector('.sidebar, .explorer, #sidebar');
    if (sb) sb.style.display = sb.style.display === 'none' ? '' : 'none';
  }

  function openQuickFile() {
    const names = Object.keys(window.files || {});
    if (!names.length) return;
    const q = prompt('Quick Open File:\n' + names.join(', '));
    if (!q) return;
    const found = names.find(n => n.toLowerCase().includes(q.toLowerCase()));
    if (found) {
      window.activeFile = found;
      if (window.editor) window.editor.setModel();
      const cf = document.getElementById('crumb-file');
      const et = document.getElementById('ed-tab-name');
      if (cf) cf.textContent = found;
      if (et) et.textContent = found;
    }
  }

  function findReplaceAll() {
    const find = prompt('Find across all files:');
    if (!find) return;
    const rep = prompt(`Replace "${find}" with:`);
    if (rep === null) return;
    let count = 0;
    Object.keys(window.files || {}).forEach(k => {
      if (window.files[k].includes(find)) {
        window.files[k] = window.files[k].split(find).join(rep);
        count++;
      }
    });
    if (window.activeFile && window.files[window.activeFile] !== undefined) {
      cm.setValue(window.files[window.activeFile]);
    }
    localStorage.setItem('neoide_files', JSON.stringify(window.files));
    alert(`Replaced in ${count} file(s)!`);
  }

  function toggleTerminal() {
    let term = document.getElementById('kw-mini-term');
    if (term) { term.style.display = term.style.display === 'none' ? 'flex' : 'none'; return; }
    term = document.createElement('div');
    term.id = 'kw-mini-term';
    term.style.cssText = 'position:fixed;left:0;right:0;bottom:64px;height:140px;z-index:9998;background:#0b0f1c;border-top:1px solid #38bdf8;display:flex;flex-direction:column;font:12px monospace;color:#e2e8f0;';
    term.innerHTML = `<div style="display:flex;justify-content:space-between;padding:4px 10px;background:#111526;"><span>JS Console</span><button id="kw-term-x" style="background:none;color:#f87171;border:none;font-weight:700;">✕</button></div><div id="kw-term-out" style="flex:1;overflow:auto;padding:6px 10px;"></div><input id="kw-term-in" placeholder="Run JS expression..." style="background:#0f172a;color:#38bdf8;border:none;border-top:1px solid #1e293b;padding:6px 10px;outline:none;">`;
    document.body.appendChild(term);
    document.getElementById('kw-term-x').onclick = () => { term.style.display = 'none'; };
    const out = document.getElementById('kw-term-out');
    const inp = document.getElementById('kw-term-in');
    inp.onkeydown = (e) => {
      if (e.key !== 'Enter') return;
      const code = inp.value; inp.value = '';
      try { out.innerHTML += `<div>&gt; ${code}</div><div style="color:#4ade80;">${String(eval(code))}</div>`; }
      catch (err) { out.innerHTML += `<div style="color:#f87171;">${err.message}</div>`; }
      out.scrollTop = out.scrollHeight;
    };
  }

  function openPalette() {
    const cmds = [
      ['Emmet: Wrap with Abbreviation', wrapWithAbbr],
      ['Quick Open File (Ctrl+P)', openQuickFile],
      ['Find & Replace All Files (Ctrl+Shift+H)', findReplaceAll],
      ['Format Document (Shift+Alt+F)', formatDoc],
      ['Toggle Sidebar (Ctrl+B)', toggleSidebar],
      ['Toggle JS Console (Ctrl+`)', toggleTerminal],
      ['Toggle Comment (Ctrl+/)', toggleComment],
      ['Duplicate Line Down', () => dupLine(false)],
      ['Delete Line (Ctrl+Shift+K)', delLine]
    ];
    const menu = cmds.map((c, i) => `${i + 1}. ${c[0]}`).join('\n');
    const pick = prompt('Command Palette (enter number):\n' + menu);
    const idx = parseInt(pick, 10) - 1;
    if (cmds[idx]) cmds[idx][1]();
  }

  // Bind all physical keyboard shortcuts
  cm.addKeyMap({
    'Tab': () => runEmmet() ? undefined : CodeMirror.Pass,
    'Ctrl-Alt-Up': () => addCursor(-1),
    'Ctrl-Alt-Down': () => addCursor(1),
    'Ctrl-D': selectNextMatch,
    'Alt-Up': () => moveLine(-1),
    'Alt-Down': () => moveLine(1),
    'Shift-Alt-Up': () => dupLine(true),
    'Shift-Alt-Down': () => dupLine(false),
    'Ctrl-Shift-K': delLine,
    'Ctrl-/': toggleComment,
    'Shift-Alt-F': formatDoc,
    'Ctrl-Space': () => { if (cm.showHint) cm.showHint({ completeSingle: false }); },
    'Ctrl-Shift-P': openPalette,
    'Ctrl-P': openQuickFile,
    'Ctrl-Shift-H': findReplaceAll,
    'Ctrl-B': toggleSidebar,
    'Ctrl-`': toggleTerminal
  });

  // Compact mobile touch bar
  const oldBar = document.getElementById('kw-touch-bar');
  if (oldBar) oldBar.remove();
  const bar = document.createElement('div');
  bar.id = 'kw-touch-bar';
  bar.style.cssText = 'position:fixed;left:0;right:0;bottom:28px;z-index:9999;display:flex;gap:6px;padding:6px 10px;background:rgba(17,21,38,0.96);border-top:1px solid rgba(56,189,248,0.35);overflow-x:auto;';

  const mkBtn = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'background:#1e293b;color:#38bdf8;border:1px solid rgba(56,189,248,0.45);border-radius:6px;padding:5px 10px;font:600 11px sans-serif;white-space:nowrap;';
    b.onpointerdown = (e) => { e.preventDefault(); fn(); cm.focus(); };
    return b;
  };

  bar.appendChild(mkBtn('⚡ Emmet', runEmmet));
  bar.appendChild(mkBtn('⌘ Palette', openPalette));
  bar.appendChild(mkBtn('💬 //', toggleComment));
  bar.appendChild(mkBtn('📋 Dup', () => dupLine(false)));
  bar.appendChild(mkBtn('🗑 Del', delLine));
  bar.appendChild(mkBtn('✨ Fmt', formatDoc));
  bar.appendChild(mkBtn('>_ JS', toggleTerminal));
  document.body.appendChild(bar);
})();


// --- KRIWEB Bulletproof Esc Exit Fullscreen (capture + iframe + native FS) ---
(() => {
  if (window.__kwEscFixLoaded) return;
  window.__kwEscFixLoaded = true;

  function exitAllFullscreen() {
    // 1. Native browser fullscreen exit
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    // 2. Remove common fullscreen classes/styles from preview & layout
    if (document.body.classList.contains('kw-preview-full')) {
      const fsBtn = document.getElementById('kw-preview-fs-btn');
      if (fsBtn) fsBtn.click();
    }
    document.body.classList.remove('kw-preview-full', 'preview-full', 'fullscreen', 'is-fullscreen', 'kw-full');
    const previewPane = document.getElementById('preview-pane') || document.querySelector('.preview-pane, .preview-wrap');
    const iframe = document.getElementById('preview');
    [previewPane, iframe].forEach(el => {
      if (!el) return;
      el.classList.remove('fullscreen', 'preview-full', 'is-fullscreen', 'full', 'kw-full');
      if (el.style.position === 'fixed') {
        el.style.position = '';
        el.style.inset = '';
        el.style.width = '';
        el.style.height = '';
        el.style.zIndex = '';
      }
    });
    // 3. Re-layout Monaco after exiting fullscreen
    setTimeout(() => {
      try { if (window.monacoEditor) window.monacoEditor.layout(); } catch (_) {}
      try { if (window.cm && window.cm.refresh) window.cm.refresh(); } catch (_) {}
    }, 60);
  }

  // Capture-phase listener so Monaco can't swallow Esc
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.keyCode === 27) {
      exitAllFullscreen();
    }
  }, true);

  // Also listen inside preview iframe when it reloads
  const bindIframeEsc = () => {
    const iframe = document.getElementById('preview');
    if (!iframe) return;
    iframe.addEventListener('load', () => {
      try {
        iframe.contentWindow.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' || e.keyCode === 27) exitAllFullscreen();
        }, true);
      } catch (_) {}
    });
  };
  bindIframeEsc();

  // Sync if user exits native fullscreen via browser gesture/back button
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) exitAllFullscreen();
  });

  window.kwExitFullscreen = exitAllFullscreen;
})();


// --- KRIWEB Unified Monaco Keyboard Shortcuts (Capture Phase) ---
(() => {
  if (window.__kwUnifiedShortcuts) return;
  window.__kwUnifiedShortcuts = true;

  function runAction(id) {
    try {
      if (window.monacoEditor) {
        const action = window.monacoEditor.getAction(id);
        if (action) { action.run(); return true; }
      }
    } catch (_) {}
    return false;
  }

  function exitFull() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (document.body.classList.contains('kw-preview-full')) {
      const fsBtn = document.getElementById('kw-preview-fs-btn');
      if (fsBtn) fsBtn.click();
      else document.body.classList.remove('kw-preview-full');
    }
    document.body.classList.remove('preview-full', 'fullscreen', 'is-fullscreen', 'kw-full');
    setTimeout(() => {
      try { if (window.monacoEditor) window.monacoEditor.layout(); } catch (_) {}
    }, 50);
  }

  window.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = (e.key || '').toLowerCase();

    // Esc -> Exit fullscreen immediately
    if (e.key === 'Escape' || e.keyCode === 27) {
      if (document.body.classList.contains('kw-preview-full') || document.fullscreenElement) {
        e.preventDefault();
        e.stopPropagation();
        exitFull();
      }
      return;
    }

    // Ctrl+S -> Save
    if (mod && !e.shiftKey && !e.altKey && key === 's') {
      e.preventDefault();
      e.stopPropagation();
      try { if (typeof saveFiles === 'function') saveFiles(); } catch (_) {}
      return;
    }

    // Ctrl+Enter -> Run + Fullscreen toggle
    if (false && mod && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const isFull = document.body.classList.contains('kw-preview-full');
      const fsBtn = document.getElementById('kw-preview-fs-btn');
      if (isFull) {
        exitFull();
        if (window.__kwStopPreview) window.__kwStopPreview();
      } else {
        if (window.runPreview) window.runPreview();
        if (fsBtn && !document.body.classList.contains('kw-preview-full')) fsBtn.click();
      }
      return;
    }

    // Ctrl+/ -> Toggle Line Comment
    if (mod && !e.shiftKey && (key === '/' || e.code === 'Slash')) {
      if (runAction('editor.action.commentLine')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Ctrl+D -> Duplicate Line Down
    if (mod && !e.shiftKey && !e.altKey && key === 'd') {
      if (runAction('editor.action.copyLinesDownAction')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Ctrl+Shift+K -> Delete Line
    if (mod && e.shiftKey && key === 'k') {
      if (runAction('editor.action.deleteLines')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Alt+Shift+F -> Format Document
    if (e.altKey && e.shiftKey && key === 'f') {
      if (runAction('editor.action.formatDocument')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Ctrl+Space -> Trigger Suggest
    if (mod && e.code === 'Space') {
      if (runAction('editor.action.triggerSuggest')) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
  }, true);

  // Also capture Esc inside the preview iframe on load
  const attachIframeEsc = () => {
    const frame = document.getElementById('preview');
    if (!frame) return;
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' || e.keyCode === 27) {
            e.preventDefault();
            exitFull();
          }
        }, true);
      } catch (_) {}
    });
  };
  attachIframeEsc();
})();
