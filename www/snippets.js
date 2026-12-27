// --- KRIWEB Smart Snippet Tab-Stops (Dynamic Bookmarks - never shifts off!) ---
(() => {
  if (window.__kwSnippetsLoaded) return;
  window.__kwSnippetsLoaded = true;

  let activeMarks = [];

  function clearStops() {
    activeMarks.forEach(m => { try { m.clear(); } catch (_) {} });
    activeMarks = [];
  }

  function jumpToNextStop(cm) {
    while (activeMarks.length) {
      const m = activeMarks.shift();
      const pos = m.find();
      try { m.clear(); } catch (_) {}
      if (!pos) continue;
      if (pos.from && pos.to) {
        cm.setSelection(pos.from, pos.to);
      } else {
        cm.setCursor(pos);
      }
      cm.focus();
      return true;
    }
    return false;
  }

  function attachSnippetHooks() {
    if (!window.cm || window.__kwSnipHooked) return;
    window.__kwSnipHooked = true;

    const cm = window.cm;

    cm.on('change', (inst, ch) => {
      if (!ch || (ch.origin !== 'complete' && ch.origin !== '+emmet' && ch.origin !== '+snippet')) return;
      const text = (ch.text || []).join('\n');
      const startIdx = inst.indexFromPos(ch.from);

      // 1. JS for-loop: select "len", bookmark inside { | } so ANY edit length still lands inside {}
      if (/for\s*\(\s*let\s+i\s*=\s*0;\s*i\s*<\s*len;\s*i\+\+\s*\)\s*\{\s*\}/.test(text)) {
        clearStops();
        const lenRel = text.indexOf('len');
        const braceRel = text.indexOf('{') + 1;
        const bracePos = inst.posFromIndex(startIdx + braceRel);
        activeMarks = [inst.setBookmark(bracePos, { insertLeft: true })];
        inst.setSelection(
          inst.posFromIndex(startIdx + lenRel),
          inst.posFromIndex(startIdx + lenRel + 3)
        );
        return;
      }

      // 2. HTML Emmet tags like <div class="main"></div> -> cursor right inside
      const emptyTag = /^<([a-zA-Z0-9-]+)(?:\s[^>]*)?><\/\1>$/.exec(text.trim());
      if (emptyTag) {
        clearStops();
        const closePos = text.indexOf('><') + 1;
        const idx = startIdx + closePos;
        inst.setCursor(inst.posFromIndex(idx));
        return;
      }

      // 3. Generic empty braces/parens: move cursor inside { | } or ( | )
      if (/\{\s*\}$/.test(text)) {
        clearStops();
        const idx = startIdx + text.lastIndexOf('{') + 1;
        inst.setCursor(inst.posFromIndex(idx));
      } else if (/\(\s*\)$/.test(text)) {
        clearStops();
        const idx = startIdx + text.lastIndexOf('(') + 1;
        inst.setCursor(inst.posFromIndex(idx));
      }
    });

    // Tab jumps to next live bookmark stop first
    cm.addKeyMap({
      'Tab': (inst) => {
        if (activeMarks.length && jumpToNextStop(inst)) return;
        return CodeMirror.Pass;
      },
      'Esc': () => {
        clearStops();
        return CodeMirror.Pass;
      }
    });

    // Enter accepts autocomplete popup OR expands '!' / Emmet abbreviations
    cm.addKeyMap({
      'Enter': (inst) => {
        if (inst.state.completionActive && inst.state.completionActive.widget) {
          inst.state.completionActive.widget.pick();
          return;
        }
        const cur = inst.getCursor();
        const line = inst.getLine(cur.line).slice(0, cur.ch);
        const mode = (inst.getModeAt && inst.getModeAt(cur).name) || '';
        const isHtml = /html|xml/.test(mode) || /\.(html|htm)$/i.test(window.activeFile || '');
        if (isHtml && (/!$/.test(line.trim()) || /(?:^|[\s>])([a-z][a-z0-9-]*(?:[.#][a-zA-Z0-9_-]+|>[a-zA-Z0-9-]+|\*\d+)+)$/i.test(line))) {
          const maps = inst.state.keyMaps || [];
          for (const m of maps) {
            if (typeof m.Tab === 'function') {
              const res = m.Tab(inst);
              if (res !== CodeMirror.Pass) return;
            }
          }
        }
        return CodeMirror.Pass;
      }
    });
  }

  setTimeout(attachSnippetHooks, 200);
})();
