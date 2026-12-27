// --- KRIWEB UI Polish: Remove Bottom Bar, Better Syntax Theme, Docked Full Btn, Smooth Animations ---
(() => {
  if (window.__kwPolishLoaded) return;
  window.__kwPolishLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    /* 1. Remove cluttered bottom toolbar (Emmet, Palette, Dup, Del, Fmt) */
    .quick-bar, .action-bar, .toolbar-bottom, #quick-actions, .shortcut-bar {
      display: none !important;
    }

    /* 2. Tokyo-Night inspired crisp syntax colors */
    .cm-s-dracula.CodeMirror, .CodeMirror {
      background: #0b1020 !important;
      color: #c0caf5 !important;
      font-family: "JetBrains Mono", "Fira Code", monospace !important;
    }
    .cm-s-dracula .CodeMirror-gutters {
      background: #0b1020 !important;
      border-right: 1px solid rgba(122, 162, 247, 0.14) !important;
    }
    .cm-s-dracula .CodeMirror-linenumber { color: #565f89 !important; }
    .cm-s-dracula span.cm-tag, .cm-s-dracula span.cm-bracket { color: #f7768e !important; }
    .cm-s-dracula span.cm-attribute { color: #bb9af7 !important; }
    .cm-s-dracula span.cm-string, .cm-s-dracula span.cm-string-2 { color: #9ece6a !important; }
    .cm-s-dracula span.cm-keyword { color: #7dcfff !important; font-weight: 600; }
    .cm-s-dracula span.cm-def, .cm-s-dracula span.cm-variable-2 { color: #7aa2f7 !important; }
    .cm-s-dracula span.cm-number { color: #ff9e64 !important; }
    .cm-s-dracula span.cm-property { color: #73daca !important; }
    .cm-s-dracula span.cm-comment { color: #565f89 !important; font-style: italic; }
    .cm-s-dracula .CodeMirror-activeline-background { background: rgba(122, 162, 247, 0.08) !important; }

    /* 3. Smooth UI animations */
    button, .kw-fe-row, .kw-ui-btn {
      transition: transform 0.14s ease, background 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease !important;
    }
    button:active, .kw-ui-btn:active {
      transform: scale(0.95) !important;
    }
    .kw-fe-row {
      animation: kwFadeIn 0.2s ease both;
    }
    @keyframes kwFadeIn {
      from { opacity: 0; transform: translateX(-6px); }
      to { opacity: 1; transform: translateX(0); }
    }

    /* 4. Compact keyboard shortcut hint pill in bottom bar */
    #kw-kbd-strip {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 10px;
      font-size: 10.5px;
      color: #94a3b8;
      background: #090d16;
      border-top: 1px solid rgba(148, 163, 184, 0.12);
      overflow-x: auto;
      white-space: nowrap;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    #kw-kbd-strip kbd {
      background: #1e293b;
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.28);
      border-radius: 4px;
      padding: 1px 5px;
      font-size: 10px;
      font-family: monospace;
      margin-right: 3px;
    }

    /* Smooth slide + fade animation for Krioxx AI panel */
    #ai-panel, #aiPanel, .ai-panel, #krioxx-panel, .ai-modal, #ai-drawer {
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease !important;
      transform-origin: right center;
      animation: kwAiSlideIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    @keyframes kwAiSlideIn {
      from { opacity: 0; transform: translateX(18px) scale(0.97); }
      to { opacity: 1; transform: translateX(0) scale(1); }
    }

    /* --- Pro Spring & Glass Micro-Animations --- */
    :root {
      --kw-spring: cubic-bezier(0.16, 1, 0.3, 1);
      --kw-snap: cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    /* Buttons: subtle lift + glow on hover, spring press on tap */
    button, .kw-ui-btn, .kw-fe-btn {
      will-change: transform;
      transition: transform 0.18s var(--kw-snap), background 0.2s ease, box-shadow 0.22s ease, border-color 0.2s ease !important;
    }
    button:hover, .kw-ui-btn:hover, .kw-fe-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 14px rgba(56, 189, 248, 0.22);
    }
    button:active, .kw-ui-btn:active, .kw-fe-btn:active {
      transform: scale(0.93) translateY(0) !important;
    }

    /* Sidebar rows: staggered cascade slide-in */
    .kw-fe-row {
      animation: kwRowCascade 0.32s var(--kw-spring) both;
    }
    .kw-fe-row:nth-child(1) { animation-delay: 0.02s; }
    .kw-fe-row:nth-child(2) { animation-delay: 0.04s; }
    .kw-fe-row:nth-child(3) { animation-delay: 0.06s; }
    .kw-fe-row:nth-child(4) { animation-delay: 0.08s; }
    .kw-fe-row:nth-child(5) { animation-delay: 0.10s; }
    .kw-fe-row:nth-child(6) { animation-delay: 0.12s; }
    .kw-fe-row:nth-child(n+7) { animation-delay: 0.14s; }
    @keyframes kwRowCascade {
      from { opacity: 0; transform: translateX(-12px); }
      to { opacity: 1; transform: translateX(0); }
    }

    /* Context menu pop-in */
    .kw-fe-menu {
      animation: kwMenuPop 0.18s var(--kw-snap) both;
      transform-origin: top right;
    }
    @keyframes kwMenuPop {
      from { opacity: 0; transform: scale(0.88) translateY(-4px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* CodeMirror autocomplete hints pop-in */
    .CodeMirror-hints {
      animation: kwHintPop 0.16s var(--kw-spring) both !important;
      transform-origin: top left;
    }
    @keyframes kwHintPop {
      from { opacity: 0; transform: translateY(-4px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* Fullscreen preview overlay smooth zoom-in */
    #kw-fs-overlay.open {
      animation: kwFsZoom 0.28s var(--kw-spring) both;
    }
    @keyframes kwFsZoom {
      from { opacity: 0; transform: scale(0.94); border-radius: 14px; }
      to { opacity: 1; transform: scale(1); border-radius: 0; }
    }

    /* Krioxx AI panel spring slide + fade */
    #ai-panel, #aiPanel, .ai-panel, #krioxx-panel, .ai-modal, #ai-drawer {
      transition: transform 0.3s var(--kw-spring), opacity 0.24s ease !important;
      transform-origin: right center;
      animation: kwAiSpringIn 0.3s var(--kw-spring) both !important;
    }
    @keyframes kwAiSpringIn {
      from { opacity: 0; transform: translateX(26px) scale(0.96); }
      to { opacity: 1; transform: translateX(0) scale(1); }
    }

    /* Respect reduced motion */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    }

    /* Fix: Krioxx AI opens as floating overlay so body/editor width never shrinks */
    #ai-panel, #aiPanel, .ai-panel, #krioxx-panel, .ai-modal, #ai-drawer {
      position: fixed !important;
      top: 48px !important;
      right: 0 !important;
      bottom: 0 !important;
      width: min(360px, 92vw) !important;
      max-width: 92vw !important;
      z-index: 99995 !important;
      box-shadow: -8px 0 30px rgba(0, 0, 0, 0.55) !important;
      border-left: 1px solid rgba(56, 189, 248, 0.35) !important;
      backdrop-filter: blur(14px) !important;
    }
    html, body {
      width: 100% !important;
      max-width: 100vw !important;
      overflow-x: hidden !important;
    }
  `;
  document.head.appendChild(style);

  // Hide the bottom button bar by matching its buttons if class differs
  function hideOldBottomBar() {
    document.querySelectorAll('div, footer, section').forEach(el => {
      if (el.id === 'kw-kbd-strip') return;
      const btns = Array.from(el.querySelectorAll('button')).map(b => (b.textContent || '').trim());
      if (btns.some(t => /Emmet/i.test(t)) && btns.some(t => /Palette/i.test(t))) {
        el.style.display = 'none';
      }
    });
  }

  // Inject clean keyboard shortcuts cheat-strip at the bottom
  function injectShortcutStrip() {
    if (document.getElementById('kw-kbd-strip')) return;
    const strip = document.createElement('div');
    strip.id = 'kw-kbd-strip';
    strip.innerHTML = `
      <span><kbd>Ctrl+Enter</kbd>Run+Full</span>
      <span><kbd>Ctrl+/</kbd>Comment</span>
      <span><kbd>Ctrl+D</kbd>Dup Line</span>
      <span><kbd>Ctrl+Shift+K</kbd>Del Line</span>
      <span><kbd>Alt+Shift+F</kbd>Format</span>
      <span><kbd>Ctrl+S</kbd>Save</span>
      <span><kbd>Ctrl+Space</kbd>Suggest</span>
      <span><kbd>Esc</kbd>Exit Full</span>
    `;
    document.body.appendChild(strip);
  }

  // Dock #kw-preview-fs-btn cleanly inside the Live Preview header
  function dockFullBtn() {
    const fsBtn = document.getElementById('kw-preview-fs-btn');
    if (!fsBtn) return;
    if (document.body.classList.contains('kw-preview-full')) return;

    const headers = Array.from(document.querySelectorAll('div, header, span')).filter(el =>
      /Live Preview\s*:?\s*8080/i.test(el.textContent || '') && el.children.length <= 3
    );
    const pvHeader = headers[0];
    if (pvHeader && fsBtn.parentNode !== pvHeader) {
      pvHeader.style.display = 'flex';
      pvHeader.style.alignItems = 'center';
      pvHeader.style.justifyContent = 'space-between';
      fsBtn.style.position = 'static';
      fsBtn.style.top = 'auto';
      fsBtn.style.right = 'auto';
      fsBtn.style.marginLeft = '8px';
      fsBtn.style.boxShadow = 'none';
      fsBtn.style.padding = '2px 8px';
      fsBtn.style.fontSize = '11px';
      pvHeader.appendChild(fsBtn);
    }
  }

  // Extra keyboard shortcuts on CodeMirror
  function bindExtraShortcuts() {
    if (!window.cm || window.__kwKeysBound) return;
    window.__kwKeysBound = true;
    window.cm.addKeyMap({
      'Ctrl-D': (cm) => {
        const cur = cm.getCursor();
        const line = cm.getLine(cur.line);
        cm.replaceRange('\n' + line, { line: cur.line, ch: line.length });
      },
      'Ctrl-Shift-K': (cm) => {
        const cur = cm.getCursor();
        cm.execCommand('deleteLine');
        cm.setCursor(cur);
      },
      'Ctrl-/': (cm) => {
        const cur = cm.getCursor();
        const line = cm.getLine(cur.line);
        const isHtml = (window.activeFile || '').endsWith('.html');
        if (isHtml) {
          const t = line.trim();
          const out = (t.startsWith('<!--') && t.endsWith('-->'))
            ? line.replace('<!--', '').replace('-->', '')
            : line.replace(/^(\s*)/, '$1<!-- ') + ' -->';
          cm.replaceRange(out, { line: cur.line, ch: 0 }, { line: cur.line, ch: line.length });
        } else {
          const out = line.trim().startsWith('//')
            ? line.replace('//', '')
            : line.replace(/^(\s*)/, '$1// ');
          cm.replaceRange(out, { line: cur.line, ch: 0 }, { line: cur.line, ch: line.length });
        }
      },
      'Ctrl-S': (cm) => {
        if (window.kwFiles && window.kwFiles.saveFiles) window.kwFiles.saveFiles();
        if (window.runPreview) window.runPreview();
      }
    });
  }

  setTimeout(() => {
    hideOldBottomBar();
    injectShortcutStrip();
    dockFullBtn();
    bindExtraShortcuts();
  }, 150);

  // Global shortcut: Ctrl+Enter (or Cmd+Enter) = Run + Fullscreen toggle
  if (false && !window.__kwRunFullKeyBound) {
    window.__kwRunFullKeyBound = true;
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const isFull = document.body.classList.contains('kw-preview-full');
        const fsBtn = document.getElementById('kw-preview-fs-btn');
        if (isFull) {
          if (fsBtn) fsBtn.click();
          if (window.__kwStopPreview) window.__kwStopPreview();
          window.__kwWasRunByBtn = false;
        } else {
          window.__kwWasRunByBtn = true;
          if (window.runPreview) window.runPreview();
          if (fsBtn && !document.body.classList.contains('kw-preview-full')) fsBtn.click();
        }
      }
    }, true);
  }


  // --- Clickable Image Viewer for Sidebar Media Files ---
  if (!window.__kwImgViewerBound) {
    window.__kwImgViewerBound = true;
    document.addEventListener('click', (e) => {
      const row = e.target.closest('.kw-fe-row');
      if (!row) return;
      const nameEl = row.querySelector('.kw-fe-name, span');
      const rawName = (nameEl ? nameEl.textContent : row.textContent || '').trim();
      const fileName = rawName.replace(/^[^a-zA-Z0-9._-]+/, '').trim();
      if (!/\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(fileName)) return;

      const media = window.mediaData || {};
      const keys = Object.keys(media);
      const hit = keys.find(k => k.endsWith('/' + fileName) || k === fileName || k.split('/').pop().toLowerCase() === fileName.toLowerCase());
      if (!hit) {
        alert('Image RAM mein loaded nahi hai! Ek baar 📂 Open se folder dubara select karo.');
        return;
      }

      const old = document.getElementById('kw-img-modal');
      if (old) old.remove();

      const modal = document.createElement('div');
      modal.id = 'kw-img-modal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(5,8,15,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(8px);';
      modal.innerHTML = `
        <div style="color:#e2e8f0;font-size:13px;margin-bottom:10px;font-family:monospace;">${fileName}</div>
        <img src="${media[hit]}" style="max-width:92vw;max-height:78vh;border-radius:10px;border:1px solid rgba(56,189,248,0.4);box-shadow:0 12px 40px rgba(0,0,0,0.6);" />
        <button style="margin-top:14px;padding:6px 16px;border-radius:8px;border:1px solid #f87171;background:#0f172a;color:#f87171;font-weight:700;cursor:pointer;">✕ Close</button>
      `;
      modal.onclick = () => modal.remove();
      document.body.appendChild(modal);
    }, true);
  }

})();
