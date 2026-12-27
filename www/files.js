// --- KRIWEB IndexedDB Media Persistence (survives refresh) ---
const KW_DB_NAME = 'kriweb_media_db';
const KW_STORE = 'media';

function kwOpenMediaDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(KW_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(KW_STORE)) {
        req.result.createObjectStore(KW_STORE);
      }
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function kwSaveMediaToDB(mediaObj) {
  try {
    const db = await kwOpenMediaDB();
    const tx = db.transaction(KW_STORE, 'readwrite');
    const st = tx.objectStore(KW_STORE);
    st.clear();
    Object.keys(mediaObj || {}).forEach(k => st.put(mediaObj[k], k));
  } catch (_) {}
}

async function kwLoadMediaFromDB() {
  try {
    const db = await kwOpenMediaDB();
    const tx = db.transaction(KW_STORE, 'readonly');
    const st = tx.objectStore(KW_STORE);
    const keys = await new Promise((r, j) => {
      const q = st.getAllKeys();
      q.onsuccess = () => r(q.result || []);
      q.onerror = () => j(q.error);
    });
    const out = {};
    for (const k of keys) {
      out[k] = await new Promise((r) => {
        const q = st.get(k);
        q.onsuccess = () => r(q.result);
        q.onerror = () => r(null);
      });
    }
    window.mediaData = Object.assign(out, window.mediaData || {});
    if (window.runPreview && window.__kwIsPreviewOpen && window.__kwIsPreviewOpen()) {
      window.runPreview();
    }
  } catch (_) {}
}
kwLoadMediaFromDB();

// --- KRIWEB VS Code-Style Directory Tree & Folder Opener ---
(() => {
  if (window.__kwFilesLoaded) return;
  window.__kwFilesLoaded = true;

  const STORAGE_KEY = 'neoide_files';
  const ASSET_KEY = 'neoide_assets';
  const ICON_MAP = {
    html: '🌐', htm: '🌐', css: '🎨', js: '⚡', jsx: '⚛️',
    ts: '🔷', json: '📋', md: '📝', txt: '📄', cpp: '⚙️', c: '⚙️', h: '⚙️', py: '🐍', png: '🖼️', jpg: '🖼️', jpeg: '🖼️', gif: '🖼️', webp: '🖼️', svg: '🖼️', ico: '🖼️', mp4: '🎬', webm: '🎬', mov: '🎬', mp3: '🎵', wav: '🎵', ogg: '🎵', m4a: '🎵'
  };
  const IGNORE_RE = /(^|\/)(\.git|node_modules|\.clangd|\.vscode|\.DS_Store|dist|build|\.trashed-[^/]+)(\/|$)/i;

  const collapsedFolders = new Set();
  let activeDir = "";

  function getIcon(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    return ICON_MAP[ext] || '📄';
  }

  function loadFiles() {
    if (!window.files || typeof window.files !== 'object' || !Object.keys(window.files).length) {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        window.files = saved && typeof saved === 'object' ? saved : {};
      } catch (_) {
        window.files = {};
      }
    }
    // Strip junk paths (.git, node_modules, .clangd) from existing workspace
    Object.keys(window.files).forEach(k => {
      if (IGNORE_RE.test(k)) delete window.files[k];
    });
    if (!Object.keys(window.files).length) {
      window.files = {
        'index.html': '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>KRIWEB App</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Hello KRIWEB!</h1>\n  <script src="script.js"><\/script>\n</body>\n</html>',
        'style.css': 'body {\n  background: #0f172a;\n  color: #e2e8f0;\n  font-family: sans-serif;\n}\n',
        'script.js': 'console.log("KRIWEB Ready!");\n'
      };
    }
    try { window.assetFiles = JSON.parse(localStorage.getItem(ASSET_KEY) || '[]'); } catch (_) { window.assetFiles = [];
      window.mediaData = window.mediaData || {}; }
    return window.files;
  }

  function saveFiles() {
    if (window.activeFile && window.cm && window.files[window.activeFile] !== undefined) {
      window.files[window.activeFile] = window.cm.getValue();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(window.files));
      localStorage.setItem(ASSET_KEY, JSON.stringify(window.assetFiles || []));
    } catch (_) {}
  }

  function setActiveFile(path) {
    if (!window.files || window.files[path] === undefined) return;
    if (window.activeFile && window.cm && window.files[window.activeFile] !== undefined) {
      window.files[window.activeFile] = window.cm.getValue();
    }
    window.activeFile = path;
    const _p = path.split("/");
    activeDir = _p.length > 1 ? _p.slice(0, -1).join("/") : "";
    if (window.cm) {
      const ext = (path.split('.').pop() || '').toLowerCase();
      const modeMap = {
        html: 'htmlmixed', htm: 'htmlmixed', css: 'css',
        js: 'javascript', jsx: 'javascript', json: 'application/json',
        cpp: 'text/x-c++src', c: 'text/x-csrc'
      };
      window.cm.setOption('mode', modeMap[ext] || 'text/plain');
      window.cm.setValue(window.files[path] === '__MEDIA_ASSET__' ? '/* Media asset: ' + path + ' (use in <img src=\"' + path.split('/').pop() + '\">) */' : window.files[path]);
      if (window.cm.clearHistory) window.cm.clearHistory();
    }
    const baseName = path.split('/').pop();
    const cf = document.getElementById('crumb-file');
    const et = document.getElementById('ed-tab-name');
    if (cf) cf.textContent = path;
    if (et) et.textContent = baseName;
    saveFiles(); kwSaveMediaToDB(window.mediaData);
    renderTree();
  }

  // Open an entire directory as a workspace unit
  function openDirectory() {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    input.multiple = true;
    input.style.display = 'none';
    document.body.appendChild(input);

    input.onchange = async () => {
      const fileList = Array.from(input.files || []);
      if (!fileList.length) { input.remove(); return; }

      const newWorkspace = {};
      window.assetFiles = [];
      window.mediaData = window.mediaData || {};
      let imported = 0;
      let imgCount = 0;
      let avCount = 0;

      for (const f of fileList) {
        const relPath = f.webkitRelativePath || f.name;
        if (IGNORE_RE.test(relPath)) continue;
        // Skip very large binary files (>1.5MB)
        window.assetFiles.push(relPath);
        if (/\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i.test(relPath)) {
          if (f.size <= 15000000) {
            const dataUrl = await new Promise((res) => {
              const r = new FileReader();
              r.onload = () => res(r.result);
              r.onerror = () => res(null);
              r.readAsDataURL(f);
            });
            if (dataUrl) { window.mediaData[relPath] = dataUrl; avCount++; }
          }
          newWorkspace[relPath] = '__MEDIA_ASSET__';
        continue;
        }
        if (/\.(mp4|webm|ogg|mov|m4v|mp3|wav|m4a|aac|flac|pdf)$/i.test(relPath)) {
          if (f.size <= 25000000) {
            const dataUrl = await new Promise((res) => {
              const r = new FileReader();
              r.onload = () => res(r.result);
              r.onerror = () => res(null);
              r.readAsDataURL(f);
            });
            if (dataUrl) { window.mediaData[relPath] = dataUrl; avCount++; }
          }
          newWorkspace[relPath] = '__MEDIA_ASSET__';
          continue;
        }
        if (f.size > 1500000) continue;
        try {
          newWorkspace[relPath] = await f.text();
          imported++;
        } catch (_) {}
      }

      input.remove();
      if (!Object.keys(newWorkspace).length) {
        alert('Folder is empty (or only had junk like .git / node_modules).');
        return;
      }

      window.files = newWorkspace;
      collapsedFolders.clear();
      const allKeys = Object.keys(window.files).sort();
      const first = allKeys.find(k => /\.html?$/i.test(k)) || allKeys.find(k => window.files[k] !== '__MEDIA_ASSET__') || allKeys[0];
      window.activeFile = null;
      setActiveFile(first);
      try { saveFiles(); } catch (_) {}
      try { if (typeof kwSaveMediaToDB === 'function') kwSaveMediaToDB(window.mediaData); } catch (_) {}
      try { renderTree(); } catch (e) { console.error('renderTree failed:', e); }
      alert(`Opened folder with ${imported} code files, ${imgCount} images, and ${avCount} audio/video files!`);
    };

    input.click();
  }

  function createFile(targetDir) {
    const dir = (typeof targetDir === 'string') ? targetDir : activeDir;
    const label = dir ? `New file in "${dir}/" (e.g. app.js):` : 'New file path (e.g. style.css or css/app.css):';
    const raw = prompt(label);
    if (!raw) return;
    let path = raw.trim().replace(/^\/+/, '');
    if (dir && !path.includes('/')) path = `${dir}/${path}`;
    if (!path) return;
    if (window.files[path] !== undefined) {
      alert('File already exists!');
      return;
    }
    window.files[path] = '';
    setActiveFile(path);
  }

  function renameFile(oldPath) {
    const raw = prompt('Rename / move file:', oldPath);
    if (!raw) return;
    const newPath = raw.trim().replace(/^\/+/, '');
    if (!newPath || newPath === oldPath) return;
    if (window.files[newPath] !== undefined) {
      alert('A file with that path already exists!');
      return;
    }
    window.files[newPath] = window.files[oldPath];
    delete window.files[oldPath];
    if (window.activeFile === oldPath) {
      window.activeFile = newPath;
      const cf = document.getElementById('crumb-file');
      const et = document.getElementById('ed-tab-name');
      if (cf) cf.textContent = newPath;
      if (et) et.textContent = newPath.split('/').pop();
    }
    saveFiles();
    renderTree();
  }

  function deleteFile(path) {
    const keys = Object.keys(window.files);
    if (keys.length <= 1) {
      alert('Cannot delete the last remaining file!');
      return;
    }
    if (!confirm(`Delete "${path}"?`)) return;
    delete window.files[path];
    if (window.activeFile === path) {
      window.activeFile = null;
      setActiveFile(Object.keys(window.files).sort()[0]);
    } else {
      saveFiles();
      renderTree();
    }
  }

  // Build nested tree object from flat paths
  function buildTree(paths) {
    const root = { dirs: {}, files: [] };
    paths.sort((a, b) => a.localeCompare(b)).forEach(p => {
      const parts = p.split('/');
      let node = root;
      for (let i = 0; i < parts.length - 1; i++) {
        const d = parts[i];
        if (!node.dirs[d]) node.dirs[d] = { dirs: {}, files: [] };
        node = node.dirs[d];
      }
      node.files.push({ name: parts[parts.length - 1], path: p });
    });
    return root;
  }

  // Styles
  const style = document.createElement('style');
  style.textContent = `
    #kw-file-explorer { display:flex; flex-direction:column; height:100%; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:#e2e8f0; user-select:none; }
    .kw-fe-header { display:flex; align-items:center; justify-content:space-between; padding:8px 8px; font-size:10px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#94a3b8; border-bottom:1px solid rgba(148,163,184,0.15); gap:4px; }
    .kw-fe-actions { display:flex; gap:4px; }
    .kw-fe-btn { background:#1e293b; color:#38bdf8; border:1px solid rgba(56,189,248,0.35); border-radius:5px; padding:3px 6px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }
    .kw-fe-btn:hover { background:#334155; }
    .kw-fe-list { flex:1; overflow-y:auto; padding:4px 2px; }
    .kw-fe-row { display:flex; align-items:center; justify-content:space-between; padding:5px 6px; margin-bottom:1px; border-radius:5px; cursor:pointer; font-size:12.5px; }
    .kw-fe-row:hover { background:rgba(56,189,248,0.08); }
    .kw-fe-row.active { background:rgba(56,189,248,0.18); color:#38bdf8; font-weight:600; }
    .kw-fe-folder { color:#cbd5e1; font-weight:600; }
    .kw-fe-name { display:flex; align-items:center; gap:6px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; }
    .kw-fe-more { background:transparent; border:none; color:#94a3b8; font-size:15px; line-height:1; padding:1px 5px; border-radius:4px; cursor:pointer; }
    .kw-fe-more:hover { background:rgba(255,255,255,0.12); color:#fff; }
    .kw-fe-menu { position:fixed; z-index:999999; min-width:140px; background:#0f172a; border:1px solid rgba(56,189,248,0.4); border-radius:8px; padding:4px; box-shadow:0 12px 28px rgba(0,0,0,0.65); }
    .kw-fe-menu button { display:block; width:100%; text-align:left; background:transparent; border:none; color:#e2e8f0; padding:7px 10px; font-size:12px; border-radius:5px; cursor:pointer; }
    .kw-fe-menu button:hover { background:rgba(56,189,248,0.18); color:#fff; }
    .kw-fe-menu button.danger { color:#f87171; }
  `;
  document.head.appendChild(style);

  let openMenuEl = null;
  function closeMenu() { if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; } }
  document.addEventListener('click', closeMenu);

  function showMenu(anchorBtn, filePath) {
    closeMenu();
    const menu = document.createElement('div');
    menu.className = 'kw-fe-menu';
    [
      { label: '✏️ Rename / Move', fn: () => renameFile(filePath) },
      { label: '🗑 Delete', cls: 'danger', fn: () => deleteFile(filePath) }
    ].forEach(a => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = a.label;
      if (a.cls) btn.className = a.cls;
      btn.onclick = (e) => { e.stopPropagation(); closeMenu(); a.fn(); };
      menu.appendChild(btn);
    });
    document.body.appendChild(menu);
    const rect = anchorBtn.getBoundingClientRect();
    menu.style.left = Math.min(window.innerWidth - 150, Math.max(8, rect.right - 135)) + 'px';
    menu.style.top = Math.min(window.innerHeight - 90, rect.bottom + 4) + 'px';
    openMenuEl = menu;
  }

  function renderNode(node, parentEl, prefix = '', depth = 0) {
    const dirNames = Object.keys(node.dirs).sort((a, b) => a.localeCompare(b));
    dirNames.forEach(d => {
      const fullPath = prefix ? `${prefix}/${d}` : d;
      const isCollapsed = collapsedFolders.has(fullPath);

      const row = document.createElement('div');
      row.className = 'kw-fe-row kw-fe-folder';
      row.style.paddingLeft = (6 + depth * 12) + 'px';
      row.innerHTML = `<div class="kw-fe-name"><span>${isCollapsed ? '▸' : '▾'}</span><span>📁</span><span>${d}</span></div>`;
      const fAdd = document.createElement('button');
      fAdd.type = 'button';
      fAdd.className = 'kw-fe-more';
      fAdd.title = 'New file in this folder';
      fAdd.textContent = '+';
      fAdd.onclick = (e) => {
        e.stopPropagation();
        collapsedFolders.delete(fullPath);
        activeDir = fullPath;
        createFile(fullPath);
      };
      row.appendChild(fAdd);

      row.onclick = () => {
        activeDir = fullPath;
        if (isCollapsed) collapsedFolders.delete(fullPath);
        else collapsedFolders.add(fullPath);
        renderTree();
      };
      parentEl.appendChild(row);

      if (!isCollapsed) {
        renderNode(node.dirs[d], parentEl, fullPath, depth + 1);
      }
    });

    node.files.forEach(f => {
      const row = document.createElement('div');
      row.className = 'kw-fe-row' + (f.path === window.activeFile ? ' active' : '');
      row.style.paddingLeft = (14 + depth * 12) + 'px';
      row.onclick = () => setActiveFile(f.path);

      const left = document.createElement('div');
      left.className = 'kw-fe-name';
      left.innerHTML = `<span>${getIcon(f.name)}</span><span>${f.name}</span>`;

      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'kw-fe-more';
      more.textContent = '⋮';
      more.onclick = (e) => { e.stopPropagation(); showMenu(more, f.path); };

      row.appendChild(left);
      row.appendChild(more);
      parentEl.appendChild(row);
    });
  }

  function renderTree() {
    const host = document.querySelector('#file-list, .file-list, .sidebar, .explorer, #sidebar');
    if (!host) return;
    let wrap = document.getElementById('kw-file-explorer');
    if (!wrap) {
      host.innerHTML = '';
      wrap = document.createElement('div');
      wrap.id = 'kw-file-explorer';
      host.appendChild(wrap);
    }
    wrap.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'kw-fe-header';
    header.innerHTML = '<span>Files</span>';
    const actions = document.createElement('div');
    actions.className = 'kw-fe-actions';

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'kw-fe-btn';
    openBtn.title = 'Open Folder';
    openBtn.textContent = '📂 Open';
    openBtn.onclick = (e) => { e.stopPropagation(); openDirectory(); };

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'kw-fe-btn';
    addBtn.textContent = '+ New';
    addBtn.onclick = (e) => { e.stopPropagation(); createFile(); };

    actions.appendChild(openBtn);
    actions.appendChild(addBtn);
    header.appendChild(actions);
    wrap.appendChild(header);

    const list = document.createElement('div');
    list.className = 'kw-fe-list';

    const filesObj = loadFiles();
    const names = Object.keys(filesObj);
    if (!window.activeFile || filesObj[window.activeFile] === undefined) {
      window.activeFile = names.sort()[0];
    }

    const tree = buildTree(names);
    renderNode(tree, list);
    wrap.appendChild(list);
  }

  window.kwFiles = { renderTree, setActiveFile, openDirectory, createFile, renameFile, deleteFile, saveFiles };

  if (window.cm) {
    let svTimer;
    window.cm.on('change', () => {
      clearTimeout(svTimer);
      svTimer = setTimeout(saveFiles, 250);
    });
  }

  loadFiles();
  renderTree();
})();
