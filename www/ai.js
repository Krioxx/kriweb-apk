
const __kwResolveProvider = () => {
  const provider = (localStorage.getItem('krioxx_provider') || 'groq').toLowerCase();
  const key = (localStorage.getItem('krioxx_api_key') || (typeof DEFAULT_GROQ_KEY !== 'undefined' ? DEFAULT_GROQ_KEY : '')).trim();
  const bases = {
    groq: 'https://api.groq.com/openai/v1',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
    openai: 'https://api.openai.com/v1',
    openrouter: 'https://openrouter.ai/api/v1'
  };
  return { name: provider, base: bases[provider] || bases.groq, key };
};
const getGroqKey = () => __kwResolveProvider().key;
const getAIBase = () => __kwResolveProvider().base;

// --- KRIWEB Locked AI Model ---
window.__kwLockedModel = 'qwen/qwen3.8-27b';
try {
  if (__kwResolveProvider().name === 'groq') {
  localStorage.setItem('krioxx_model', 'qwen/qwen3.8-27b');
  localStorage.setItem('groq_model', 'qwen/qwen3.8-27b');
  localStorage.setItem('ai_model', 'qwen/qwen3.8-27b');
}
} catch (_) {}

const DEFAULT_GROQ_KEY = '';
let modelQueue = [];
let activeModel = null;

const aiPanel = document.getElementById('ai-panel');
const aiChat = document.getElementById('ai-chat');
const aiInput = document.getElementById('ai-input');
const aiBadge = document.getElementById('ai-model-badge');
const orb = document.getElementById('jarvis-orb');
const pre = document.getElementById('preview-container');

document.getElementById('aiToggle').onclick = () => {
  aiPanel.classList.remove('minimized');
  aiPanel.classList.toggle('hidden');
};
document.getElementById('aiClose').onclick = (e) => {
  e.stopPropagation();
  aiPanel.classList.add('hidden');
};
aiPanel.onclick = () => aiPanel.classList.contains('minimized') && aiPanel.classList.remove('minimized');

document.getElementById('runBtn').onclick = () => {
  pre.classList.toggle('open');
  if (pre.classList.contains('open') && window.runPreview) window.runPreview();
  if (window.editor) setTimeout(() => window.editor.layout(), 50);
};

const addMsg = (text, who) => {
  const d = document.createElement('div');
  d.className = `msg ${who}`;
  d.textContent = text;
  aiChat.appendChild(d);
  aiChat.scrollTop = aiChat.scrollHeight;
};

async function loadModels() {
  try {
    const res = await fetch(`${getAIBase()}/models`, {
      headers: { Authorization: `Bearer ${getGroqKey()}` }
    });
    const __rawText = await res.text();
    let data = {};
    if (__rawText) {
      try { data = JSON.parse(__rawText); } catch (_) { throw new Error('HTTP ' + res.status + ': ' + __rawText.slice(0, 120)); }
    } else if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' (empty response)');
    }
    const skip = /whisper|guard|tts|audio|prompt|compound/i;
    const all = (data.data || []).map(m => m.id).filter(id => !skip.test(id));
    const score = (id) => /llama-3\.3-70b/i.test(id) ? 1 : /llama-3\.1|llama-4/i.test(id) ? 2 : /qwen|deepseek|gemma/i.test(id) ? 3 : 4;
    modelQueue = all.sort((a, b) => score(a) - score(b));
    activeModel = modelQueue[0] || null;
    aiBadge.textContent = activeModel || 'No active model';
  } catch (e) {
    aiBadge.textContent = 'API Key / Net Error';
  }
}

function applyAction(act) {
  const name = act.file;
  if (!name || !window.editor) return;
  if (!window.files[name]) {
    window.files[name] = act.content || '';
    const lang = name.endsWith('.html') ? 'html' : name.endsWith('.css') ? 'css' : 'javascript';
    window.models[name] = monaco.editor.createModel(window.files[name], lang);
    const btn = document.createElement('button');
    btn.className = 'tab';
    btn.dataset.file = name;
    btn.innerHTML = `<span class="dot cyan"></span>${name}`;
    document.getElementById('tabs').appendChild(btn);
  }
  if (act.content !== undefined) {
    window.files[name] = act.content;
    window.models[name].setValue(act.content);
    localStorage.setItem('neoide_files', JSON.stringify(window.files));
  }
  window.activeFile = name;
  window.editor.setModel(window.models[name]);
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.file === name));
  document.getElementById('crumb-file').textContent = name;
  document.getElementById('ed-tab-name').textContent = name;
  if (window.runPreview) window.runPreview();
}

async function sendAI() {
  const prompt = aiInput.value.trim();
  if (!prompt) return;
  if (!modelQueue.length) await loadModels();
  aiInput.value = '';
  addMsg(prompt, 'user');
  
  orb.classList.add('thinking');

  const sys = `You are KRIOXX AI in KRIWEB IDE. Return ONLY valid raw JSON (no markdown):
{"reply":"short message","actions":[{"type":"edit","file":"index.html","content":"full code"}]}
Open file: ${window.activeFile} | Files: ${Object.keys(window.files).join(', ')}
Current code:\n${window.files[window.activeFile]}`;

  for (let i = 0; i < Math.min(modelQueue.length, 4); i++) {
    activeModel = modelQueue[i];
    aiBadge.textContent = activeModel;
    try {
      const res = await fetch(`${getAIBase()}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getGroqKey()}` },
        body: JSON.stringify({
          model: activeModel,
          messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }],
          max_tokens: 4096
        })
      });
      const __rawText = await res.text();
    let data = {};
    if (__rawText) {
      try { data = JSON.parse(__rawText); } catch (_) { throw new Error('HTTP ' + res.status + ': ' + __rawText.slice(0, 120)); }
    } else if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' (empty response)');
    }
      if (!res.ok || !data.choices) throw new Error('HTTP ' + res.status + ': ' + (data?.error?.message || JSON.stringify(data).slice(0, 150)));
      let raw = data.choices[0].message.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
      raw = raw.replace(/```(?:json)?/gi, '').trim();
      let __jsonStr = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
      let parsed;
      try {
        parsed = JSON.parse(__jsonStr);
      } catch (_) {
        __jsonStr = __jsonStr.replace(/[\u0000-\u001F]+/g, ' ');
        try {
          parsed = JSON.parse(__jsonStr);
        } catch (__) {
          parsed = { reply: raw, actions: [] };
        }
      }
      addMsg(parsed.reply || 'Done! ⚡', 'bot');
      (parsed.actions || []).forEach(applyAction);
      orb.classList.remove('thinking');
      return;
    } catch (err) {
      if (i === Math.min(modelQueue.length, 4) - 1) addMsg('Error: ' + err.message, 'bot');
    }
  }
  orb.classList.remove('thinking');
}

document.getElementById('ai-send').onclick = sendAI;
aiInput.onkeydown = (e) => e.key === 'Enter' && sendAI();
loadModels();

// --- Fix Backspace + Add New File & Storage Import ---
(() => {
  // 1. Fix Backspace in KRIOXX input
  aiInput.onkeydown = null;
  aiInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendAI(); }
  });

  // 2. Helper to add & open any file in Explorer
  window.addWorkspaceFile = (name, content = '') => {
    const clean = name.trim();
    if (!clean) return;
    const isNew = !window.files[clean];
    window.files[clean] = content;
    window.models[clean] = { setValue() {} };
    localStorage.setItem('neoide_files', JSON.stringify(window.files));
    if (isNew) {
      const btn = document.createElement('button');
      btn.className = 'tab';
      btn.dataset.file = clean;
      const col = clean.endsWith('.html') ? 'orange' : clean.endsWith('.css') ? 'blue' : clean.endsWith('.js') ? 'yellow' : 'cyan';
      btn.innerHTML = `<span class="dot ${col}"></span>${clean}`;
      document.getElementById('tabs').appendChild(btn);
    }
    window.activeFile = clean;
    window.editor.setModel();
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.file === clean));
    document.getElementById('crumb-file').textContent = clean;
    document.getElementById('ed-tab-name').textContent = clean;
  };

  // 3. Add +, File Import, Folder Import buttons to Explorer header
  const expTitle = document.querySelector('.exp-title');
  if (expTitle && !document.querySelector('.exp-tools')) {
    expTitle.innerHTML = `<span>EXPLORER</span>
      <div class="exp-tools">
        <button id="newFileBtn" class="exp-btn" title="New File">+</button>
        <button id="impFileBtn" class="exp-btn" title="Import Files">📄</button>
        <button id="impDirBtn" class="exp-btn" title="Import Folder">📂</button>
      </div>
      <input id="filePicker" type="file" multiple hidden />
      <input id="dirPicker" type="file" webkitdirectory multiple hidden />`;

    document.getElementById('newFileBtn').onclick = () => {
      const name = prompt('New file name (e.g. game.js, about.html):');
      if (name) window.addWorkspaceFile(name, '');
    };
    const fp = document.getElementById('filePicker');
    const dp = document.getElementById('dirPicker');
    document.getElementById('impFileBtn').onclick = () => fp.click();
    document.getElementById('impDirBtn').onclick = () => dp.click();

    const handleImport = (e) => {
      Array.from(e.target.files || []).forEach(file => {
        const reader = new FileReader();
        reader.onload = () => window.addWorkspaceFile(file.webkitRelativePath || file.name, reader.result);
        reader.readAsText(file);
      });
      e.target.value = '';
    };
    fp.onchange = handleImport;
    dp.onchange = handleImport;
  }
})();

// --- Direct Save Button & Clean Explorer Header ---
(() => {
  const lbl = document.querySelector('.exp-title span');
  if (lbl) lbl.textContent = 'FILES';

  const rc = document.querySelector('.right-controls');
  if (rc && !document.getElementById('saveFileBtn')) {
    const saveBtn = document.createElement('button');
    saveBtn.id = 'saveFileBtn';
    saveBtn.className = 'chip-btn save-chip';
    saveBtn.textContent = '💾 Save';
    rc.prepend(saveBtn);

    saveBtn.onclick = async () => {
      const name = window.activeFile || 'index.html';
      const content = window.files[name] || '';
      localStorage.setItem('neoide_files', JSON.stringify(window.files));
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({ suggestedName: name });
          const w = await handle.createWritable();
          await w.write(content);
          await w.close();
          saveBtn.textContent = '✅ Saved';
          setTimeout(() => saveBtn.textContent = '💾 Save', 1500);
          return;
        } catch (e) {}
      }
      const blob = new Blob([content], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      saveBtn.textContent = '✅ Saved';
      setTimeout(() => saveBtn.textContent = '💾 Save', 1500);
    };
  }
})();

// --- VS Code Style Open Folder + Persistent APK Cache (IndexedDB) ---
(() => {
  const DB_NAME = 'KRIWEB_WORKSPACE_DB';
  const STORE = 'workspace';

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveWorkspaceCache(dirName, filesObj, activeFile) {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ dirName, files: filesObj, activeFile, updated: Date.now() }, 'last_project');
      localStorage.setItem('kriweb_last_dir', dirName || 'KRIWEB');
      localStorage.setItem('neoide_files', JSON.stringify(filesObj));
    } catch (e) {}
  }

  async function loadWorkspaceCache() {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get('last_project');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (e) {
      return null;
    }
  }

  function renderExplorer(dirName, filesObj, activeFile) {
    const lbl = document.querySelector('.exp-title span');
    if (lbl) lbl.textContent = (dirName || 'FILES').slice(0, 10).toUpperCase();
    const tabs = document.getElementById('tabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    Object.keys(filesObj).forEach((name) => {
      const btn = document.createElement('button');
      btn.className = 'tab' + (name === activeFile ? ' active' : '');
      btn.dataset.file = name;
      const col = name.endsWith('.html') ? 'orange' : name.endsWith('.css') ? 'blue' : name.endsWith('.js') ? 'yellow' : 'cyan';
      btn.innerHTML = `<span class="dot ${col}"></span>${name.split('/').pop()}`;
      btn.title = name;
      tabs.appendChild(btn);
    });
  }

  // Upgrade Directory Picker to act like VS Code "Open Folder"
  const dp = document.getElementById('dirPicker');
  if (dp) {
    dp.onchange = async (e) => {
      const list = Array.from(e.target.files || []);
      if (!list.length) return;
      const firstPath = list[0].webkitRelativePath || list[0].name;
      const dirName = firstPath.includes('/') ? firstPath.split('/')[0] : 'PROJECT';
      const newFiles = {};

      await Promise.all(list.map((file) => new Promise((res) => {
        const r = new FileReader();
        r.onload = () => { newFiles[file.webkitRelativePath || file.name] = r.result; res(); };
        r.readAsText(file);
      })));

      window.files = newFiles;
      window.activeFile = Object.keys(newFiles)[0];
      renderExplorer(dirName, window.files, window.activeFile);
      if (window.editor) window.editor.setModel();
      document.getElementById('crumb-file').textContent = window.activeFile;
      document.getElementById('ed-tab-name').textContent = window.activeFile;
      await saveWorkspaceCache(dirName, window.files, window.activeFile);
      e.target.value = '';
    };
  }

  // Auto-save edits into IndexedDB cache
  if (window.editor && window.editor.on) {
    let dbTimer;
    window.editor.on('change', () => {
      clearTimeout(dbTimer);
      dbTimer = setTimeout(() => {
        const dir = localStorage.getItem('kriweb_last_dir') || 'KRIWEB';
        saveWorkspaceCache(dir, window.files, window.activeFile);
      }, 600);
    });
  }

  // Restore last opened directory on startup (Chrome & APK)
  loadWorkspaceCache().then((cached) => {
    if (cached && cached.files && Object.keys(cached.files).length) {
      window.files = cached.files;
      window.activeFile = cached.files[cached.activeFile] !== undefined ? cached.activeFile : Object.keys(cached.files)[0];
      renderExplorer(cached.dirName, window.files, window.activeFile);
      if (window.editor) window.editor.setModel();
      document.getElementById('crumb-file').textContent = window.activeFile;
      document.getElementById('ed-tab-name').textContent = window.activeFile;
    }
  });
})();


window.__kwRefreshAI = async () => {
  const p = __kwResolveProvider();
  const badge = document.getElementById('ai-model-badge');
  if (badge) badge.textContent = 'Checking models...';
  try {
    const res = await fetch(`${p.base}/models`, { headers: { Authorization: `Bearer ${p.key}` } });
    const __rawText = await res.text();
    let data = {};
    if (__rawText) {
      try { data = JSON.parse(__rawText); } catch (_) { throw new Error('HTTP ' + res.status + ': ' + __rawText.slice(0, 120)); }
    } else if (!res.ok) {
      throw new Error('HTTP ' + res.status + ' (empty response)');
    }
    const list = (data.data || data.models || []).map(m => m.id || m.name || '').filter(id => id && !id.toLowerCase().includes('allam'));
    let chosen = '';
    if (p.name === 'groq') {
      chosen = list.find(id => id.includes('qwen')) || 'qwen/qwen3.8-27b';
    } else {
      chosen = list.find(id => id.includes('gemini') && id.includes('flash')) || list.find(id => id.includes('gemini')) || list[0] || '';
    }
    if (chosen) {
      localStorage.setItem('krioxx_model', chosen);
      localStorage.setItem('ai_model', chosen);
      window.activeModel = chosen;
      if (typeof modelQueue !== 'undefined') modelQueue = [chosen, ...list.filter(id => id !== chosen)];
      if (badge) badge.textContent = chosen;
    } else if (badge) {
      badge.textContent = 'No active model';
    }
  } catch (e) {
    if (badge) badge.textContent = 'API Key / Net Error';
  }
};

setTimeout(() => { if (localStorage.getItem('krioxx_api_key') && typeof window.__kwRefreshAI === 'function') window.__kwRefreshAI(); }, 400);


(() => {
  const s = document.createElement('style');
  s.id = 'krioxx-no-min-style';
  s.textContent = `
    #ai-min, #ai-minimize, .ai-min-btn, [id*="min"][id*="ai"], [title*="Minimize" i] {
      display: none !important;
    }
    #ai-panel.minimized, .ai-panel.minimized {
      display: flex !important;
      height: auto !important;
      max-height: 75vh !important;
    }
  `;
  document.head.appendChild(s);
})();
