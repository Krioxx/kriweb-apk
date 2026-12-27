// --- KRIWEB Monaco Editor Engine (VS Code IntelliSense, offline) ---
window.files = JSON.parse(localStorage.getItem('neoide_files') || 'null') || {
  'index.html': '<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>KRIWEB App</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Hello KRIWEB!</h1>\n  <script src="script.js"></script>\n</body>\n</html>',
  'style.css': 'body {\n  background: #080a12;\n  color: #fff;\n  font-family: sans-serif;\n}\n',
  'script.js': 'console.log("KRIWEB Ready!");\n'
};
window.activeFile = Object.keys(window.files)[0] || 'index.html';
window.models = {};

function getMonacoLang(name) {
  const n = (name || '').toLowerCase();
  if (n.endsWith('.html') || n.endsWith('.htm')) return 'html';
  if (n.endsWith('.css')) return 'css';
  if (n.endsWith('.js') || n.endsWith('.jsx')) return 'javascript';
  if (n.endsWith('.ts') || n.endsWith('.tsx')) return 'typescript';
  if (n.endsWith('.json')) return 'json';
  return 'plaintext';
}

const edContainer = document.getElementById('editor-container') || document.getElementById('editor') || document.querySelector('.editor-body') || document.querySelector('.editor-pane');
if (edContainer) edContainer.innerHTML = '';

// Compatibility shim so files.js, preview.js, ai.js keep working
const changeListeners = [];
let monacoEditor = null;
let isSettingValue = false;

const cmShim = {
  getValue: () => monacoEditor ? monacoEditor.getValue() : (window.files[window.activeFile] || ''),
  setValue: (v) => {
    if (!monacoEditor) { window.files[window.activeFile] = v || ''; return; }
    isSettingValue = true;
    monacoEditor.setValue(v || '');
    isSettingValue = false;
  },
  getCursor: () => {
    if (!monacoEditor) return { line: 0, ch: 0 };
    const p = monacoEditor.getPosition() || { lineNumber: 1, column: 1 };
    return { line: p.lineNumber - 1, ch: p.column - 1 };
  },
  setCursor: (pos) => {
    if (!monacoEditor || !pos) return;
    monacoEditor.setPosition({ lineNumber: (pos.line || 0) + 1, column: (pos.ch || 0) + 1 });
    monacoEditor.focus();
  },
  setOption: (k, v) => {
    if (!monacoEditor) return;
    if (k === 'mode') {
      const m = monacoEditor.getModel();
      if (m && window.monaco) monaco.editor.setModelLanguage(m, getMonacoLang(window.activeFile));
    }
  },
  on: (ev, fn) => {
    if (ev === 'change' && typeof fn === 'function') changeListeners.push(fn);
  },
  focus: () => { if (monacoEditor) monacoEditor.focus(); },
  refresh: () => { if (monacoEditor) monacoEditor.layout(); },
  addKeyMap: () => {},
  clearHistory: () => {},
  state: {}
};

window.cm = cmShim;
window.editor = {
  setModel() {
    const f = window.activeFile || Object.keys(window.files)[0];
    if (!f) return;
    const content = window.files[f] !== undefined ? window.files[f] : '';
    if (!monacoEditor || !window.monaco) {
      cmShim.setValue(content);
      return;
    }
    const lang = getMonacoLang(f);
    let model = window.models[f];
    if (!model) {
      model = monaco.editor.createModel(content, lang);
      window.models[f] = model;
    } else if (model.getValue() !== content) {
      isSettingValue = true;
      model.setValue(content);
      isSettingValue = false;
    }
    monaco.editor.setModelLanguage(model, lang);
    monacoEditor.setModel(model);
    setTimeout(() => monacoEditor.layout(), 30);
  },
  getValue: () => cmShim.getValue(),
  setValue: (v) => cmShim.setValue(v),
  on: (ev, fn) => cmShim.on(ev, fn)
};

// File tab click handler
const tabEl = document.getElementById('tabs');
if (tabEl) {
  tabEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn || !btn.dataset.file) return;
    window.activeFile = btn.dataset.file;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === btn));
    const cf = document.getElementById('crumb-file');
    const et = document.getElementById('ed-tab-name');
    if (cf) cf.textContent = window.activeFile;
    if (et) et.textContent = window.activeFile;
    window.editor.setModel();
  });
}

// Configure & load Monaco from local libs/monaco/vs
window.MonacoEnvironment = {
  getWorkerUrl: function (moduleId, label) {
    if (label === 'json') return 'libs/monaco/vs/json.worker-DzWXgKG8.js';
    if (label === 'css' || label === 'scss' || label === 'less') return 'libs/monaco/vs/css.worker-C7XCyE5x.js';
    if (label === 'html' || label === 'handlebars' || label === 'razor') return 'libs/monaco/vs/html.worker-VIR_LTYv.js';
    if (label === 'typescript' || label === 'javascript') return 'libs/monaco/vs/ts.worker-Dp2_QI6H.js';
    return 'libs/monaco/vs/editor.worker-B_Zs9c54.js';
  }
};

function initMonaco() {
  if (!window.require) {
    setTimeout(initMonaco, 50);
    return;
  }
  window.require.config({ paths: { vs: 'libs/monaco/vs' } });
  window.require(['vs/editor/editor.main'], () => {
    const f = window.activeFile || 'index.html';
    const initialModel = monaco.editor.createModel(window.files[f] || '', getMonacoLang(f));
    window.models[f] = initialModel;

        monaco.editor.defineTheme('kriweb-glass', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#00000000',
        'editorGutter.background': '#00000000',
        'editor.lineHighlightBackground': '#38bdf818',
        'editor.selectionBackground': '#0284c755',
        'editorSuggestWidget.background': '#0b1224e6',
        'editorSuggestWidget.border': '#38bdf866',
        'editorHoverWidget.background': '#0b1224e6',
        'editorHoverWidget.border': '#38bdf866'
      }
    });
    monacoEditor = monaco.editor.create(edContainer, {
      model: initialModel,
      theme: 'kriweb-glass',
      automaticLayout: true,
      fontSize: 14,
      tabSize: 2,
      minimap: { enabled: false },
      wordWrap: 'on',
      quickSuggestions: { other: true, comments: false, strings: true },
      suggestOnTriggerCharacters: true,
      autoClosingBrackets: 'always',
      autoClosingQuotes: 'always',
      autoSurround: 'languageDefined',
      bracketPairColorization: { enabled: true },
      padding: { top: 8, bottom: 16 }
    });

    window.monacoEditor = monacoEditor;

    // File / Media Path IntelliSense for src="..." and href="..." (HTML)
    monaco.languages.registerCompletionItemProvider('html', {
      triggerCharacters: ['"', "'", '/'],
      provideCompletionItems: (model, position) => {
        const line = model.getLineContent(position.lineNumber);
        const before = line.slice(0, position.column - 1);
        const attrMatch = /(?:src|href)\s*=\s*["']([^"']*)$/i.exec(before);
        if (!attrMatch) return { suggestions: [] };

        const typed = attrMatch[1];
        const wordRange = new monaco.Range(
          position.lineNumber,
          position.column - typed.length,
          position.lineNumber,
          position.column
        );

        const activeDir = (window.activeFile || '').includes('/')
          ? window.activeFile.split('/').slice(0, -1).join('/') + '/'
          : '';

        const isImg = /<img\b[^>]*src\s*=\s*["'][^"']*$/i.test(before);
        const allPaths = Array.from(new Set([
          ...Object.keys(window.files || {}),
          ...(window.assetFiles || []),
          ...Object.keys(window.mediaData || {})
        ]));

        const suggestions = [];
        for (const p of allPaths) {
          if (p === window.activeFile) continue;
          if (isImg && !/\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i.test(p)) continue;

          // Make path relative to the active HTML file's folder if inside the same folder
          let rel = p;
          if (activeDir && p.startsWith(activeDir)) {
            rel = p.slice(activeDir.length);
          }

          if (typed && !rel.toLowerCase().includes(typed.toLowerCase())) continue;

          suggestions.push({
            label: rel,
            kind: /\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i.test(p)
              ? monaco.languages.CompletionItemKind.File
              : monaco.languages.CompletionItemKind.Reference,
            detail: p,
            insertText: rel,
            range: wordRange
          });
        }

        return { suggestions };
      }
    });


    // Enable VS Code's official Emmet (!, div.container, ul>li*3, CSS shorthands)
    if (window.emmetMonaco) {
      window.emmetMonaco.emmetHTML(monaco);
      window.emmetMonaco.emmetCSS(monaco);
    }

    // Real HTML Auto-Close Tag (handles any non-void tag when typing '>')
    const VOID_TAGS = new Set([
      'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'
    ]);
    monacoEditor.onDidChangeModelContent((event) => {
      if (isSettingValue) return;
      const model = monacoEditor.getModel();
      if (!model) return;
      const lang = model.getLanguageId();
      if (lang !== 'html') return;

      for (const ch of event.changes) {
        if (ch.text !== '>') continue;
        const pos = monacoEditor.getPosition();
        if (!pos) continue;
        const line = model.getLineContent(pos.lineNumber);
        const before = line.slice(0, pos.column - 1);
        const after = line.slice(pos.column - 1);
        const m = /<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^>]*)?>$/.exec(before);
        if (!m) continue;
        const tag = m[1].toLowerCase();
        if (VOID_TAGS.has(tag) || before.endsWith('/>')) continue;
        if (after.startsWith('</' + tag)) continue;

        isSettingValue = true;
        monacoEditor.executeEdits('auto-close-tag', [{
          range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
          text: `</${m[1]}>`,
          forceMoveMarkers: false
        }]);
        monacoEditor.setPosition(pos);
        isSettingValue = false;
      }
    });


    // Save changes on type
    monacoEditor.onDidChangeModelContent(() => {
      if (isSettingValue) return;
      if (window.activeFile) {
        window.files[window.activeFile] = monacoEditor.getValue();
        try { localStorage.setItem('neoide_files', JSON.stringify(window.files)); } catch (_) {}
      }
      changeListeners.forEach(fn => { try { fn(cmShim, { origin: '+input' }); } catch (_) {} });
    });

    // Update Ln/Col in footer
    monacoEditor.onDidChangeCursorPosition((e) => {
      const el = document.getElementById('cursor-pos') || document.querySelector('.statusbar span');
      if (el && e.position) {
        el.textContent = `Ln ${e.position.lineNumber}, Col ${e.position.column}`;
      }
    });
  });
}

initMonaco();
