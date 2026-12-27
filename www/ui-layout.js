// --- KRIWEB Collapsible Sidebar & True Fullscreen Preview ---
(() => {
  if (window.__kwLayoutLoaded) return;
  window.__kwLayoutLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    .sidebar, #sidebar, .explorer, #file-list {
      transition: transform 0.22s ease, width 0.22s ease, opacity 0.2s ease !important;
    }
    body.kw-sidebar-closed .sidebar,
    body.kw-sidebar-closed #sidebar,
    body.kw-sidebar-closed .explorer,
    body.kw-sidebar-closed #file-list {
      width: 0 !important;
      min-width: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      border: none !important;
      overflow: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    .kw-ui-btn {
      background: rgba(15, 23, 42, 0.92);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.5);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      line-height: 1.2;
    }
    #kw-preview-fs-btn {
      position: fixed;
      top: 56px;
      right: 10px;
      z-index: 99990;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
    }
    #kw-fs-overlay {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      z-index: 2147483640;
      background: #fff;
      display: none;
    }
    #kw-fs-overlay.open {
      display: block;
    }
    #kw-fs-overlay iframe {
      width: 100% !important;
      height: 100% !important;
      border: none !important;
      display: block !important;
      background: #fff !important;
    }
    body.kw-preview-full #kw-preview-fs-btn {
      top: 10px !important;
      right: 10px !important;
      z-index: 2147483647 !important;
      background: #0f172a !important;
      color: #f87171 !important;
      border-color: rgba(248, 113, 113, 0.7) !important;
    }
  `;
  style.textContent += '\n/* --- Pure CSS Fullscreen (never reloads iframe or re-triggers alert()) --- */\nbody.kw-preview-full #preview {\n  position: fixed !important;\n  inset: 0 !important;\n  width: 100vw !important;\n  height: 100dvh !important;\n  z-index: 2147483640 !important;\n  border: none !important;\n  background: #fff !important;\n  display: block !important;\n}\nbody.kw-preview-full #kw-preview-fs-btn {\n  position: fixed !important;\n  top: 10px !important;\n  right: 10px !important;\n  z-index: 2147483647 !important;\n  background: #0f172a !important;\n  color: #f87171 !important;\n  border-color: rgba(248, 113, 113, 0.7) !important;\n}\n';
style.textContent += '\n/* --- Fix: Break #preview out of glassmorphism parent containing block --- */\nbody.kw-preview-full *:has(#preview) {\n  transform: none !important;\n  filter: none !important;\n  backdrop-filter: none !important;\n  -webkit-backdrop-filter: none !important;\n  perspective: none !important;\n  contain: none !important;\n  overflow: visible !important;\n  clip-path: none !important;\n}\nbody.kw-preview-full #preview {\n  position: fixed !important;\n  top: 0 !important;\n  left: 0 !important;\n  right: 0 !important;\n  bottom: 0 !important;\n  width: 100vw !important;\n  height: 100vh !important;\n  height: 100dvh !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  border: none !important;\n  border-radius: 0 !important;\n  max-width: none !important;\n  max-height: none !important;\n  z-index: 2147483640 !important;\n  background: #fff !important;\n  display: block !important;\n}\nbody.kw-preview-full #kw-preview-fs-btn {\n  position: fixed !important;\n  top: 10px !important;\n  right: 10px !important;\n  z-index: 2147483647 !important;\n}\n';
document.head.appendChild(style);

  // Sidebar toggle button (☰)
  function injectSidebarToggle() {
    if (document.getElementById('kw-sidebar-toggle')) return;
    const btn = document.createElement('button');
    btn.id = 'kw-sidebar-toggle';
    btn.type = 'button';
    btn.className = 'kw-ui-btn';
    btn.title = 'Toggle File Sidebar';
    btn.textContent = '☰';
    btn.style.cssText = 'margin-right:6px;flex-shrink:0;';
    btn.onclick = (e) => {
      e.stopPropagation();
      document.body.classList.toggle('kw-sidebar-closed');
      if (window.cm && window.cm.refresh) setTimeout(() => window.cm.refresh(), 240);
    };
    const header = document.querySelector('header, .topbar, .top-bar, .header, nav') || document.body;
    if (header !== document.body) header.insertBefore(btn, header.firstChild);
    else {
      btn.style.position = 'fixed'; btn.style.top = '10px'; btn.style.left = '10px'; btn.style.zIndex = '99999';
      document.body.appendChild(btn);
    }
  }

  // True Fullscreen Preview (moves iframe to document.body overlay)
  function injectFullscreenBtn() {
    if (document.getElementById('kw-preview-fs-btn')) return;

    const overlay = document.createElement('div');
    overlay.id = 'kw-fs-overlay';
    document.body.appendChild(overlay);

    const placeholder = document.createComment('kw-iframe-home');
    let isFull = false;

    const btn = document.createElement('button');
    btn.id = 'kw-preview-fs-btn';
    btn.type = 'button';
    btn.className = 'kw-ui-btn';
    btn.textContent = '⛶ Full';

    function toggleFull() {
    isFull = !document.body.classList.contains('kw-preview-full');
    document.body.classList.toggle('kw-preview-full', isFull);
    btn.textContent = isFull ? '✕ Exit' : '⛶ Full';
    if (!isFull) {
      try { if (window.monacoEditor) window.monacoEditor.layout(); } catch (_) {}
      try { if (window.cm && window.cm.refresh) window.cm.refresh(); } catch (_) {}
    }
  }

    btn.onclick = (e) => { e.stopPropagation(); toggleFull(); };
    document.body.appendChild(btn);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isFull) toggleFull();
    });
  }

  injectSidebarToggle();
  injectFullscreenBtn();
})();
