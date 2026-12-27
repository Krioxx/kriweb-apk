(() => {
  if (document.getElementById('kw-save-modal')) return;

  const modal = document.createElement('div');
  modal.id = 'kw-save-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:2147483645;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,0.68);backdrop-filter:blur(8px);';
  modal.innerHTML = `
    <div style="width:min(92vw,380px);background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.45);border-radius:14px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,0.45);color:#e2e8f0;font-family:system-ui,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <strong style="color:#38bdf8;font-size:15px;">💾 Save File</strong>
        <button id="kw-save-close" type="button" style="background:none;border:none;color:#f87171;font-size:18px;cursor:pointer;">✕</button>
      </div>

      <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:4px;">Folder</label>
      <select id="kw-save-folder" style="width:100%;box-sizing:border-box;background:#0b1329;color:#e2e8f0;border:1px solid #38bdf866;border-radius:8px;padding:8px;font-size:13px;margin-bottom:10px;"></select>

      <label style="display:block;font-size:12px;color:#94a3b8;margin-bottom:4px;">File Name</label>
      <input id="kw-save-name" type="text" placeholder="e.g. index.html" style="width:100%;box-sizing:border-box;background:#0b1329;color:#e2e8f0;border:1px solid #38bdf866;border-radius:8px;padding:8px;font-size:13px;margin-bottom:12px;">

      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button id="kw-save-cancel" type="button" style="background:#334155;color:#e2e8f0;border:none;border-radius:8px;padding:7px 14px;font-size:12px;cursor:pointer;">Cancel</button>
        <button id="kw-save-confirm" type="button" style="background:#0284c7;color:#fff;border:none;border-radius:8px;padding:7px 16px;font-size:12px;font-weight:700;cursor:pointer;">Save</button>
      </div>
      <div id="kw-save-msg" style="margin-top:8px;font-size:11px;color:#a3e635;min-height:14px;"></div>
    </div>
  `;
  document.body.appendChild(modal);

  const folderSel = modal.querySelector('#kw-save-folder');
  const nameInput = modal.querySelector('#kw-save-name');
  const msgEl = modal.querySelector('#kw-save-msg');

  const getFolders = () => {
    const files = window.files || {};
    const set = new Set(['']);
    Object.keys(files).forEach(p => {
      const idx = p.lastIndexOf('/');
      if (idx > 0) set.add(p.slice(0, idx));
    });
    if (window.activeFolder) set.add(window.activeFolder.replace(/\/+$/, ''));
    return [...set].sort();
  };

  const getCurrentFolderAndName = () => {
    const af = (window.activeFile || '').trim();
    if (af.includes('/')) {
      const idx = af.lastIndexOf('/');
      return { folder: af.slice(0, idx), name: af.slice(idx + 1) };
    }
    return { folder: (window.activeFolder || '').replace(/\/+$/, ''), name: af || 'index.html' };
  };

  window.__kwOpenSaveModal = () => {
    const { folder, name } = getCurrentFolderAndName();
    const folders = getFolders();
    folderSel.innerHTML = folders.map(f =>
      `<option value="${f}">${f ? f + '/' : '/ (Root)'}</option>`
    ).join('');
    folderSel.value = folders.includes(folder) ? folder : (folders[0] || '');
    nameInput.value = name;
    msgEl.textContent = '';
    modal.style.display = 'flex';
    setTimeout(() => nameInput.focus(), 50);
  };

  const closeModal = () => { modal.style.display = 'none'; };
  modal.querySelector('#kw-save-close').onclick = closeModal;
  modal.querySelector('#kw-save-cancel').onclick = closeModal;
  modal.onclick = (e) => { if (e.target === modal) closeModal(); };

  modal.querySelector('#kw-save-confirm').onclick = () => {
    const folder = (folderSel.value || '').replace(/^\/+|\/+$/g, '');
    const fname = (nameInput.value || '').trim().replace(/^\/+/, '');
    if (!fname) { msgEl.textContent = 'Enter a file name!'; return; }

    const targetPath = folder ? `${folder}/${fname}` : fname;
    let content = '';
    if (window.editor && typeof window.editor.getValue === 'function') {
      content = window.editor.getValue();
    } else if (window.cm && typeof window.cm.getValue === 'function') {
      content = window.cm.getValue();
    } else if (window.files && window.activeFile) {
      content = window.files[window.activeFile] || '';
    }

    window.files = window.files || {};
    window.files[targetPath] = content;
    window.activeFile = targetPath;
    if (folder) window.activeFolder = folder;

    try { localStorage.setItem('kriweb_files', JSON.stringify(window.files)); } catch (_) {}
    // Write directly to real directory handle if linked (no browser download fallback)
    (async () => {
      let rootHandle = window.__kwDirHandle || window.dirHandle || window.rootDirHandle || window.currentDirHandle;
      if (!rootHandle && typeof window.showDirectoryPicker === 'function') {
        try {
          rootHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
          window.__kwDirHandle = rootHandle;
        } catch (_) {}
      }
      if (rootHandle && typeof rootHandle.getFileHandle === 'function') {
        try {
          let dir = rootHandle;
          if (folder) {
            for (const part of folder.split('/').filter(Boolean)) {
              dir = await dir.getDirectoryHandle(part, { create: true });
            }
          }
          const fh = await dir.getFileHandle(fname, { create: true });
          const writable = await fh.createWritable();
          await writable.write(content);
          await writable.close();
          msgEl.textContent = `Saved to disk: ${targetPath}!`;
        } catch (err) {
          msgEl.textContent = `Saved in IDE (disk write failed: ${err.message})`;
        }
      }
    })();
    if (typeof window.renderFileTree === 'function') {
      try { window.renderFileTree(); } catch (_) {}
    }

    msgEl.textContent = `Saved to ${targetPath}!`;
    setTimeout(closeModal, 600);
  };

  // Intercept Ctrl+S / Cmd+S globally
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      window.__kwOpenSaveModal();
    }
  }, true);

  // Intercept existing Save button click
  const bindSaveBtn = () => {
    const btns = Array.from(document.querySelectorAll('button')).filter(b =>
      b.id === 'save-btn' || b.id === 'btn-save' || b.textContent.trim().toLowerCase().includes('save')
    );
    btns.forEach(btn => {
      if (btn.dataset.kwSaveBound) return;
      btn.dataset.kwSaveBound = '1';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.__kwOpenSaveModal();
      }, true);
    });
  };
  bindSaveBtn();
  setInterval(bindSaveBtn, 1500);
})();


(() => {
  const __kwCtrlS = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (window.__kwOpenSaveModal) window.__kwOpenSaveModal();
      return false;
    }
  };
  window.addEventListener('keydown', __kwCtrlS, { capture: true, passive: false });
  document.addEventListener('keydown', __kwCtrlS, { capture: true, passive: false });
  window.addEventListener('click', (e) => {
    const btn = e.target.closest('button, a');
    if (!btn || btn.id === 'kw-save-confirm' || btn.id === 'kw-save-cancel' || btn.id === 'kw-save-close') return;
    const txt = (btn.textContent || '').trim().toLowerCase();
    if (btn.id === 'save-btn' || btn.id === 'btn-save' || txt === 'save' || txt.includes('save')) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (window.__kwOpenSaveModal) window.__kwOpenSaveModal();
      return false;
    }
  }, { capture: true });
})();
