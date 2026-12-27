
// --- Smart offline media resolver (spaces, case, relative paths, basename fallback) ---
window.__kwResolveMedia = (htmlStr) => {
  const media = window.mediaData || {};
  const keys = Object.keys(media);
  const activeDir = (window.activeFile || '').includes('/')
    ? window.activeFile.slice(0, window.activeFile.lastIndexOf('/') + 1)
    : '';
  return htmlStr.replace(/(<(?:img|audio|video|source)[^>]+src=["'])([^"']+)(["'])/gi, (full, pre, rawSrc, post) => {
    if (/^(https?:|data:|blob:)/i.test(rawSrc)) return full;
    let src = rawSrc;
    try { src = decodeURIComponent(rawSrc); } catch (_) {}
    const clean = src.replace(/^(\.\/|\/)+/, '');
    const rel = activeDir + clean;
    const base = clean.split('/').pop().toLowerCase();
    const hitKey =
      (media[rel] && rel) ||
      (media[clean] && clean) ||
      (media[src] && src) ||
      keys.find(k => k.toLowerCase() === rel.toLowerCase()) ||
      keys.find(k => k.toLowerCase().endsWith('/' + clean.toLowerCase())) ||
      keys.find(k => k.split('/').pop().toLowerCase() === base);
    if (hitKey) return pre + media[hitKey] + post;
    return full;
  });
};

// --- KRIWEB Real Side-by-Side Live Preview ---
(() => {
  window.runPreview = () => {
    const frame = document.getElementById('preview') || document.querySelector('iframe');
    if (!frame) return;

    // Sync latest CodeMirror content
    if (window.cm && window.activeFile) {
      window.files = window.files || {};
      window.files[window.activeFile] = window.cm.getValue();
    }

    const f = window.files || {};
    const active = window.activeFile || Object.keys(f)[0] || 'index.html';
    const dir = active.includes('/') ? active.slice(0, active.lastIndexOf('/') + 1) : '';
    const getFile = (name) => {
      const clean = name.replace(/^\.\//, '');
      return f[dir + clean] !== undefined ? f[dir + clean] : f[clean];
    };

    const target = /\.(html|htm)$/i.test(active)
      ? active
      : (Object.keys(f).find(k => /\.(html|htm)$/i.test(k)) || active);

    let html = f[target] || '<h2>Empty file</h2>';

    if (/<html[\s>]|<!doctype/i.test(html)) {
      html = html.replace(/<link[^>]+href=["']([^"']+)["'][^>]*>/gi, (m, href) => {
        const css = getFile(href);
        return css !== undefined ? `<style>${css}</style>` : m;
      });
      html = html.replace(/<script[^>]+src=["']([^"']+)["'][^>]*><\/script>/gi, (m, src) => {
        const js = getFile(src);
        return js !== undefined ? `<script>${js}<\/script>` : m;
      });
    } else {
      html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${getFile('style.css')||''}</style></head><body>${html}<script>${getFile('script.js')||''}<\/script></body></html>`;
    }

    // Write directly to iframe (works in Chrome, WebView & Offline HTML Viewer)
    // Write directly to iframe (single resolve pass, no srcdoc + doc.write conflict)
  const resolvedHtml = window.__kwResolveMedia(html);
  let wrote = false;
  try {
    if ('srcdoc' in frame) {
      frame.srcdoc = resolvedHtml;
      wrote = true;
    }
  } catch (e) {}
  if (!wrote) {
    try {
      const doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
      if (doc) { doc.open(); doc.write(resolvedHtml); doc.close(); }
    } catch (e) {}
  }
  };

  // Helper: check if preview iframe is actually open & visible
  window.__kwIsPreviewOpen = () => {
    if (document.body.classList.contains('kw-preview-full')) return true;
    const frame = document.getElementById('preview') || document.querySelector('iframe');
    if (!frame) return false;
    const r = frame.getBoundingClientRect();
    const st = getComputedStyle(frame);
    return r.width > 20 && r.height > 20 && st.display !== 'none' && st.visibility !== 'hidden';
  };

  // Helper: kill running JS/timers/loops inside iframe when preview closes
  window.__kwStopPreview = () => {
    const frame = document.getElementById('preview') || document.querySelector('iframe');
    if (!frame) return;
    try { frame.srcdoc = '<!DOCTYPE html><html><body style="background:#0b1020;color:#64748b;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-size:13px;">Preview stopped (click Run to start)</body></html>'; } catch (_) {}
  };

  // Auto-update live ONLY when preview is open & no blocking alert()/prompt()/confirm() in JS
  let prevTimer;
  if (window.cm) {
    window.cm.on('change', () => {
      clearTimeout(prevTimer);
      if (!window.__kwIsPreviewOpen()) {
        return;
      }
      const code = window.cm.getValue() || '';
      if (/\b(alert|confirm|prompt)\s*\(/.test(code)) {
        return; // Don't spam popups while typing; run only on manual Run click
      }
      prevTimer = setTimeout(() => {
        if (window.__kwIsPreviewOpen()) window.runPreview();
      }, 450);
    });
  }

  // Watch preview visibility and auto-stop when closed
  setInterval(() => {
    const open = window.__kwIsPreviewOpen();
    if (window.__kwWasOpen && !open) {
      window.__kwStopPreview();
    }
    window.__kwWasOpen = open;
  }, 400);

    // Run button click: clean toggle without blocking native panel open/close
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn && (btn.id === 'runBtn' || /^\s*(▶\s*)?run\s*$/i.test(btn.textContent || ''))) {
      e.preventDefault();
      if (window.__kwPreviewRunning) {
        if (window.__kwStopPreview) window.__kwStopPreview();
        window.__kwPreviewRunning = false;
        btn.innerHTML = '▶ Run';
        if (document.body.classList.contains('kw-preview-full')) {
          const fsBtn = document.getElementById('kw-preview-fs-btn');
          if (fsBtn) fsBtn.click();
        }
      } else {
        window.__kwPreviewRunning = true;
        btn.innerHTML = '■ Stop';
        window.runPreview();
      }
    }
  }, true);

  // Initial render on startup
  setTimeout(window.runPreview, 150);
})();

// --- Close Existing Directory Button (✕) ---
(() => {
  const expTitle = document.querySelector('.exp-title');
  if (!expTitle || document.getElementById('closeDirBtn')) return;
  const closeBtn = document.createElement('button');
  closeBtn.id = 'closeDirBtn';
  closeBtn.title = 'Close Folder';
  closeBtn.textContent = '✕';
  closeBtn.style.cssText = 'background:rgba(239,68,68,0.2);color:#f87171;border:1px solid rgba(239,68,68,0.4);border-radius:6px;padding:2px 7px;font-size:12px;font-weight:700;cursor:pointer;margin-left:4px;';
  expTitle.appendChild(closeBtn);
  closeBtn.onclick = () => {
    if (!confirm('Close current folder and reset to default workspace?')) return;
    try { indexedDB.deleteDatabase('KRIWEB_WORKSPACE_DB'); } catch (e) {}
    localStorage.removeItem('kriweb_last_dir');
    localStorage.removeItem('neoide_files');
    location.reload();
  };
})();
