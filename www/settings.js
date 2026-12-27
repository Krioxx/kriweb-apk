// --- KRIWEB Settings Panel (Font Size, Syntax Colors, Shortcut Bar Toggle) ---
(() => {
  if (window.__kwSettingsLoaded) return;
  window.__kwSettingsLoaded = true;

  const DEFAULTS = { fontSize: 15, theme: 'kriweb-glass', showShortcutBar: true };
  let cfg = Object.assign({}, DEFAULTS);
  try {
    const saved = JSON.parse(localStorage.getItem('kriweb_settings') || '{}');
    cfg = Object.assign(cfg, saved);
  } catch (_) {}

  const THEMES = {
    'kriweb-glass': {
      base: 'vs-dark',
      rules: [
        { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
        { token: 'keyword', foreground: '38bdf8' },
        { token: 'string', foreground: 'a3e635' },
        { token: 'number', foreground: 'fbbf24' },
        { token: 'tag', foreground: 'f472b6' },
        { token: 'attribute.name', foreground: '7dd3fc' },
        { token: 'attribute.value', foreground: 'fde047' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editorGutter.background': '#00000000',
        'editor.lineHighlightBackground': '#38bdf818',
        'editor.selectionBackground': '#0284c755'
      }
    },
    'tokyo-night': {
      base: 'vs-dark',
      rules: [
        { token: 'comment', foreground: '565f89', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'bb9af7' },
        { token: 'string', foreground: '9ece6a' },
        { token: 'number', foreground: 'ff9e64' },
        { token: 'tag', foreground: 'f7768e' },
        { token: 'attribute.name', foreground: '7aa2f7' },
        { token: 'attribute.value', foreground: 'e0af68' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editorGutter.background': '#00000000',
        'editor.lineHighlightBackground': '#7aa2f71c',
        'editor.selectionBackground': '#3d59a166'
      }
    },
    'dracula-glass': {
      base: 'vs-dark',
      rules: [
        { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'ff79c6' },
        { token: 'string', foreground: 'f1fa8c' },
        { token: 'number', foreground: 'bd93f9' },
        { token: 'tag', foreground: 'ff79c6' },
        { token: 'attribute.name', foreground: '50fa7b' },
        { token: 'attribute.value', foreground: 'f1fa8c' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editorGutter.background': '#00000000',
        'editor.lineHighlightBackground': '#bd93f91f',
        'editor.selectionBackground': '#44475a88'
      }
    },
    'monokai-glass': {
      base: 'vs-dark',
      rules: [
        { token: 'comment', foreground: '75715e', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'f92672' },
        { token: 'string', foreground: 'e6db74' },
        { token: 'number', foreground: 'ae81ff' },
        { token: 'tag', foreground: 'f92672' },
        { token: 'attribute.name', foreground: 'a6e22e' },
        { token: 'attribute.value', foreground: 'e6db74' }
      ],
      colors: {
        'editor.background': '#00000000',
        'editorGutter.background': '#00000000',
        'editor.lineHighlightBackground': '#f9267218',
        'editor.selectionBackground': '#49483e88'
      }
    }
  };

  function applySettings() {
    try { localStorage.setItem('kriweb_settings', JSON.stringify(cfg)); } catch (_) {}

    // 1. Toggle bottom shortcut bar visibility
    const bar = Array.from(document.querySelectorAll('div')).find(el =>
      el.textContent && el.textContent.includes('Ctrl+Enter') && el.textContent.includes('Exit Full') && el.children.length >= 4
    );
    if (bar) {
      bar.style.display = cfg.showShortcutBar ? '' : 'none';
    }

    // 2. Apply Monaco font size & syntax theme
    if (window.monaco && window.monacoEditor) {
      const t = THEMES[cfg.theme] || THEMES['kriweb-glass'];
      window.monaco.editor.defineTheme(cfg.theme, { base: t.base, inherit: true, rules: t.rules, colors: t.colors });
      window.monaco.editor.setTheme(cfg.theme);
      window.monacoEditor.updateOptions({ fontSize: Number(cfg.fontSize) || 15 });
      window.monacoEditor.layout();
    }
  }

  // Inject styles for modal + floating gear button
  const st = document.createElement('style');
  st.textContent = `
    #kw-settings-btn {
      position: fixed; bottom: 8px; right: 10px; z-index: 99995;
      background: rgba(15, 23, 42, 0.85); color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.5); border-radius: 8px;
      padding: 4px 10px; font-size: 13px; font-weight: 700; cursor: pointer;
      backdrop-filter: blur(10px);
    }
    #kw-settings-modal {
      position: fixed; inset: 0; z-index: 2147483645; display: none;
      align-items: center; justify-content: center;
      background: rgba(2, 6, 23, 0.55); backdrop-filter: blur(8px);
    }
    #kw-settings-modal.open { display: flex; }
    .kw-set-card {
      width: min(90vw, 360px); background: rgba(15, 23, 42, 0.92);
      border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 14px;
      padding: 18px; color: #e2e8f0; font-family: sans-serif;
      box-shadow: 0 20px 50px rgba(0,0,0,0.6);
    }
    .kw-set-row { margin: 14px 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .kw-set-card select, .kw-set-card input[type="range"] { accent-color: #38bdf8; }
    .kw-set-card select {
      background: #0f172a; color: #e2e8f0; border: 1px solid #38bdf866;
      border-radius: 6px; padding: 5px 8px;
    }
  `;
  document.head.appendChild(st);

  // Settings Button
  const btn = document.createElement('button');
  btn.id = 'kw-settings-btn';
  btn.type = 'button';
  btn.textContent = '⚙️';
  btn.title = 'KRIWEB Settings';
  document.body.appendChild(btn);

  // Modal UI
  const modal = document.createElement('div');
  modal.id = 'kw-settings-modal';
  modal.innerHTML = `
    <div class="kw-set-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="color:#38bdf8;font-size:16px;">⚙️ Editor Settings</strong>
        <button id="kw-set-close" style="background:none;border:none;color:#f87171;font-size:18px;cursor:pointer;">✕</button>
      </div>
      <div class="kw-set-row">
        <label for="kw-set-bar">Shortcut Bar</label>
        <input id="kw-set-bar" type="checkbox" ${cfg.showShortcutBar ? 'checked' : ''} style="width:18px;height:18px;">
      </div>
      <div class="kw-set-row">
        <label for="kw-set-font">Font Size (<span id="kw-set-font-val">${cfg.fontSize}</span>px)</label>
        <input id="kw-set-font" type="range" min="12" max="24" step="1" value="${cfg.fontSize}">
      </div>
      <div class="kw-set-row">
        <label>Krioxx AI</label>
        <button id="kw-open-api-card" type="button" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;">🔑 Krioxx API</button>
      </div>
      <div class="kw-set-row">
        <label for="kw-set-theme">Syntax Colors</label>
        <select id="kw-set-theme">
          <option value="kriweb-glass" ${cfg.theme === 'kriweb-glass' ? 'selected' : ''}>KRIWEB Glass</option>
          <option value="tokyo-night" ${cfg.theme === 'tokyo-night' ? 'selected' : ''}>Tokyo Night</option>
          <option value="dracula-glass" ${cfg.theme === 'dracula-glass' ? 'selected' : ''}>Dracula Glass</option>
          <option value="monokai-glass" ${cfg.theme === 'monokai-glass' ? 'selected' : ''}>Monokai Glass</option>
        </select>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  btn.onclick = () => modal.classList.add('open');
  modal.querySelector('#kw-set-close').onclick = () => modal.classList.remove('open');
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('open'); };

  modal.querySelector('#kw-set-bar').onchange = (e) => { cfg.showShortcutBar = e.target.checked; applySettings(); };
  modal.querySelector('#kw-set-font').oninput = (e) => {
    cfg.fontSize = Number(e.target.value);
    modal.querySelector('#kw-set-font-val').textContent = cfg.fontSize;
    applySettings();
  };
  modal.querySelector('#kw-set-theme').onchange = (e) => { cfg.theme = e.target.value; applySettings(); };

  // Re-apply once Monaco finishes loading
  const wait = setInterval(() => {
    if (window.monaco && window.monacoEditor) {
      applySettings();
      clearInterval(wait);
    }
  }, 200);

  // Dedicated Krioxx API Changing Card
  const apiModal = document.createElement('div');
  apiModal.id = 'kw-api-modal';
  apiModal.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,0.65);backdrop-filter:blur(8px);';
  apiModal.innerHTML = `
    <div class="kw-set-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="color:#38bdf8;font-size:15px;">🔑 Krioxx API Key</strong>
        <button id="kw-api-close" style="background:none;border:none;color:#f87171;font-size:18px;cursor:pointer;">✕</button>
      </div>
      <select id="kw-api-provider" style="width:100%;box-sizing:border-box;background:#0f172a;color:#e2e8f0;border:1px solid #38bdf866;border-radius:6px;padding:8px;font-size:13px;margin-bottom:8px;">
        <option value="groq">Groq (locks qwen)</option>
        <option value="gemini">Gemini</option>
        <option value="openai">OpenAI</option>
        <option value="openrouter">OpenRouter</option>
      </select>
      <input id="kw-api-input" type="password" placeholder="Paste API key (Groq, Gemini, OpenRouter, OpenAI...)" value="${localStorage.getItem('krioxx_api_key') || ''}" style="width:100%;box-sizing:border-box;background:#0f172a;color:#e2e8f0;border:1px solid #38bdf866;border-radius:6px;padding:8px;font-size:13px;margin-bottom:10px;">
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="kw-api-reset" type="button" style="background:#334155;color:#e2e8f0;border:none;border-radius:6px;padding:6px 12px;font-size:12px;cursor:pointer;">Default</button>
        <button id="kw-api-save" type="button" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:6px 14px;font-size:12px;font-weight:700;cursor:pointer;">Save Key</button>
      </div>
      <div id="kw-api-status" style="margin-top:8px;font-size:11px;color:#a3e635;min-height:14px;"></div>
    </div>
  `;
  document.body.appendChild(apiModal);

  const provSel = apiModal.querySelector('#kw-api-provider');
  if (provSel) provSel.value = localStorage.getItem('krioxx_provider') || 'groq';
  const openApiBtn = modal.querySelector('#kw-open-api-card');
  if (openApiBtn) openApiBtn.onclick = () => { apiModal.style.display = 'flex'; };
  apiModal.querySelector('#kw-api-close').onclick = () => { apiModal.style.display = 'none'; };
  apiModal.onclick = (e) => { if (e.target === apiModal) apiModal.style.display = 'none'; };

  apiModal.querySelector('#kw-api-save').onclick = () => {
    const val = (apiModal.querySelector('#kw-api-input').value || '').trim();
    const stEl = apiModal.querySelector('#kw-api-status');
    if (val) {
      if (provSel) localStorage.setItem('krioxx_provider', provSel.value);
      localStorage.setItem('krioxx_api_key', val);
      stEl.textContent = 'Saved! Detecting active model...';
    } else {
      localStorage.removeItem('krioxx_api_key');
    localStorage.setItem('krioxx_provider', 'groq');
      stEl.textContent = 'Reset to default Groq key';
    }
    if (typeof window.__kwRefreshAI === 'function') window.__kwRefreshAI();
    setTimeout(() => { stEl.textContent = ''; apiModal.style.display = 'none'; }, 1200);
  };

  apiModal.querySelector('#kw-api-reset').onclick = () => {
    apiModal.querySelector('#kw-api-input').value = '';
    localStorage.removeItem('krioxx_api_key');
    if (typeof window.__kwRefreshAI === 'function') window.__kwRefreshAI();
    apiModal.querySelector('#kw-api-status').textContent = 'Reset to default Groq key';
  };

})();
