(() => {
  if (window.__kwDirectSaveLoaded) return;
  window.__kwDirectSaveLoaded = true;
  window.__kwDirHandle = window.__kwDirHandle || null;

  function toast(msg) {
    let el = document.getElementById('kw-save-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kw-save-toast';
      el.style.cssText = 'position:fixed;bottom:48px;right:16px;z-index:2147483647;background:#0f172ae6;color:#38bdf8;border:1px solid #38bdf866;padding:6px 12px;border-radius:8px;font:600 12px sans-serif;pointer-events:none;transition:opacity .25s;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.opacity = '0'; }, 2200);
  }

  async function doSave() {
    const filePath = window.activeFile || 'index.html';
    const ed = window.monacoEditor || window.editor || null;
    const content = ed ? ed.getValue() : (window.cm ? window.cm.getValue() : '');

    if (window.files && filePath) window.files[filePath] = content;
    try { if (typeof saveFiles === 'function') saveFiles(); } catch (_) {}

    if (window.showDirectoryPicker) {
      try {
        if (!window.__kwDirHandle) {
          window.__kwDirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        }
        const parts = filePath.split('/').filter(Boolean);
        if (parts.length > 1 && parts[0] === window.__kwDirHandle.name) parts.shift();
        let dir = window.__kwDirHandle;
        for (let i = 0; i < parts.length - 1; i++) {
          dir = await dir.getDirectoryHandle(parts[i], { create: true });
        }
        const fh = await dir.getFileHandle(parts[parts.length - 1] || 'index.html', { create: true });
        const w = await fh.createWritable();
        await w.write(content);
        await w.close();
        return toast('Direct saved: ' + filePath);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const baseName = (filePath || 'index.html').split('/').pop();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    a.download = baseName;
    document.body.appendChild(a);
    // a.click(); // disabled download popup
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
    toast('Saved in IDE + downloaded ' + baseName + ' (no dir picker on HTTP)');
  }

  function doRunFull() {
    const now = Date.now();
    if (now - (window.__kwLastRunFull || 0) < 350) return;
    window.__kwLastRunFull = now;

    const isFull = document.body.classList.contains('kw-preview-full');
    const fsBtn = document.getElementById('kw-preview-fs-btn');
    const runBtn = document.getElementById('runBtn') ||
      Array.from(document.querySelectorAll('button')).find(b => /^(▶\s*)?run$/i.test((b.textContent || '').trim()));

    if (isFull) {
      if (fsBtn) fsBtn.click();
      document.body.classList.remove('kw-preview-full');
      if (window.__kwStopPreview) window.__kwStopPreview();
      toast('Exited Fullscreen');
    } else {
      // 1. Trigger the real Run button first if preview isn't running yet
      if (!window.__kwPreviewRunning && runBtn) {
        runBtn.click();
      } else if (typeof window.runPreview === 'function') {
        window.runPreview();
      }
      // 2. Open fullscreen right after the panel opens
      setTimeout(() => {
        if (fsBtn && !document.body.classList.contains('kw-preview-full')) {
          fsBtn.click();
        }
        document.body.classList.add('kw-preview-full');
        toast('Run + Fullscreen');
      }, 60);
    }
  }

  // Click override for Save button
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn && (btn.id === 'saveBtn' || /^\s*(💾\s*)?save\s*$/i.test(btn.textContent || ''))) {
      e.preventDefault(); e.stopPropagation(); doSave();
    }
  }, true);

  // Capture on window BEFORE document/Monaco
  window.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    const isS = e.code === 'KeyS' || (e.key || '').toLowerCase() === 's';
    const isEnter = e.code === 'Enter' || e.key === 'Enter';
    if (mod && !e.shiftKey && !e.altKey && isS) {
      e.preventDefault(); e.stopImmediatePropagation(); doSave();
    } else if (mod && isEnter) {
      e.preventDefault(); e.stopImmediatePropagation(); doRunFull();
    }
  }, true);

  // Also bind inside Monaco directly if available
  const wait = setInterval(() => {
    const ed = window.monacoEditor || window.editor;
    if (window.monaco && ed) {
      clearInterval(wait);
      ed.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.KeyS, doSave);
      ed.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, doRunFull);
      toast('save.js ready (Monaco bound)');
    }
  }, 200);
})();
