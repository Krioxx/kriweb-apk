// --- KRIWEB Fuzzy IntelliSense + Auto-Semicolon & Cursor Indicator ---
(() => {
  if (!window.cm) return;
  const cm = window.cm;

  const HTML_TAGS = [
    'html','head','body','title','meta','link','script','style','div','span','p',
    'a','h1','h2','h3','h4','h5','h6','header','footer','main','nav','section',
    'article','aside','ul','ol','li','button','input','textarea','select','option',
    'form','label','img','video','audio','source','canvas','svg','path','table',
    'thead','tbody','tr','th','td','br','hr','strong','em','code','pre','iframe'
  ];

  const HTML_ATTRS = [
    'class=""','id=""','style=""','href=""','src=""','alt=""','type=""',
    'placeholder=""','value=""','name=""','target="_blank"','rel="stylesheet"',
    'width=""','height=""','onclick=""','oninput=""','onchange=""','data-id=""',
    'disabled','required','checked','autofocus','charset="UTF-8"'
  ];

  const CSS_PROPS = [
    'display','flex-direction','flex-wrap','justify-content','align-items',
    'align-content','gap','grid-template-columns','grid-template-rows',
    'position','top','right','bottom','left','z-index','overflow','overflow-x',
    'overflow-y','width','height','min-width','max-width','min-height','max-height',
    'margin','margin-top','margin-right','margin-bottom','margin-left',
    'padding','padding-top','padding-right','padding-bottom','padding-left',
    'border','border-radius','border-color','background','background-color',
    'background-size','background-position','background-repeat','color','opacity',
    'font-family','font-size','font-weight','font-style','line-height',
    'letter-spacing','text-align','text-decoration','text-transform','white-space',
    'box-shadow','text-shadow','backdrop-filter','filter','transform','transition',
    'animation','cursor','pointer-events','user-select','box-sizing','object-fit',
    'list-style','outline','visibility'
  ];

  const CSS_VALUES = [
    'flex','inline-flex','grid','block','inline-block','inline','none','relative',
    'absolute','fixed','sticky','center','flex-start','flex-end','space-between',
    'space-around','space-evenly','stretch','column','row','wrap','nowrap',
    'hidden','auto','scroll','pointer','default','border-box','transparent',
    'inherit','100%','100vh','100vw','cover','contain','solid','dashed','dotted',
    'uppercase','lowercase','capitalize','bold','normal','italic','underline',
    'ease','ease-in-out','linear','infinite','blur(10px)','linear-gradient()',
    'rgba(0,0,0,0.5)','!important'
  ];

  const JS_WORDS = [
    'const ','let ','var ','function ','return ','if () {}','else ','else if () {}',
    'for (let i = 0; i < len; i++) {}','while () {}','switch () {}','try {} catch (e) {}',
    'async ','await ','new ','class ','constructor() {}','import  from ""','export default ',
    'true','false','null','undefined','console.log()','console.error()','console.warn()',
    'document.getElementById()','document.querySelector()','document.querySelectorAll()',
    'document.createElement()','window.addEventListener()','setTimeout(() => {}, 1000)',
    'setInterval(() => {}, 1000)','fetch()','JSON.parse()','JSON.stringify()',
    'localStorage.getItem()','localStorage.setItem()','localStorage.removeItem()',
    'Math.floor()','Math.random()','Math.max()','Math.min()','Math.round()',
    'Array.isArray()','Object.keys()','Object.values()','Object.entries()',
    'addEventListener()','preventDefault()','stopPropagation()','classList.add()',
    'classList.remove()','classList.toggle()','textContent','innerHTML','value',
    'style.','forEach()','map()','filter()','reduce()','find()','includes()',
    'push()','pop()','slice()','splice()','join()','split()','trim()','replace()',
    'toLowerCase()','toUpperCase()','startsWith()','endsWith()','length',
    'useState()','useEffect()','useRef()','className=""','onClick={() => {}}'
  ];

  const EMMET_SNIPS = [
    '!','link:css','lorem','lorem15','d:f','d:n','d:ib','pos:a','pos:r',
    'bdr:8','fz16','fw700','w100','h50p','m10','p20','bd1#ddd'
  ];

  // Real VS Code-style fuzzy subsequence matcher + scorer
  function fuzzyScore(query, target) {
    const q = query.toLowerCase(), t = target.toLowerCase();
    if (!q) return 0;
    if (t === q) return 1000;
    if (t.startsWith(q)) return 500 - (t.length - q.length);
    let qi = 0, score = 0, lastMatch = -1;
    for (let ti = 0; ti < t.length && qi < q.length; ti++) {
      if (t[ti] === q[qi]) {
        score += 10;
        if (ti === 0 || t[ti - 1] === '-' || t[ti - 1] === '_') score += 25;
        if (lastMatch === ti - 1) score += 15;
        lastMatch = ti;
        qi++;
      }
    }
    return qi === q.length ? score - (t.length - q.length) * 0.2 : -1;
  }

  function makeCssPropItem(prop) {
    return {
      text: prop + ': ;',
      displayText: prop,
      hint: (editor, data) => {
        const snippet = prop + ': ;';
        editor.replaceRange(snippet, data.from, data.to, 'complete');
        editor.setCursor({
          line: data.from.line,
          ch: data.from.ch + prop.length + 2
        });
      }
    };
  }

  function makeSmartItem(str) {
    if (str.endsWith('""') || str.endsWith('()')) {
      return {
        text: str,
        displayText: str,
        hint: (editor, data) => {
          editor.replaceRange(str, data.from, data.to, 'complete');
          editor.setCursor({ line: data.from.line, ch: data.from.ch + str.length - 1 });
        }
      };
    }
    return str;
  }

  function smartHint(editor) {
    const cur = editor.getCursor();
    const lineBefore = editor.getLine(cur.line).slice(0, cur.ch);
    const file = (window.activeFile || '').toLowerCase();

    
    // 0. Context-aware relative file path suggestions for src="" / href=""
    if (file.endsWith('.html') || file.endsWith('.htm') || file.endsWith('.jsx')) {
      const pm = lineBefore.match(/<([a-zA-Z0-9]+)[^>]*\s(src|href)=["']([^"']*)$/);
      if (pm) {
        const tag = pm[1].toLowerCase();
        const attr = pm[2].toLowerCase();
        const typed = pm[3];
        const allPaths = [...new Set([
          ...Object.keys(window.files || {}),
          ...(window.assetFiles || [])
        ])];

        const extMap = {
          img: /\.(png|jpe?g|gif|svg|webp|bmp|ico)$/i,
          link: /\.(css|ico|png|svg)$/i,
          script: /\.(js|mjs|jsx)$/i,
          video: /\.(mp4|webm|ogg|mov|m4v)$/i,
          audio: /\.(mp3|wav|ogg|m4a|aac|flac)$/i,
          source: /\.(mp4|webm|ogg|mp3|wav|m4a)$/i,
          a: /\.(html?|pdf)$/i
        };
        const filterRe = extMap[tag] || null;
        const candidates = filterRe ? allPaths.filter(p => filterRe.test(p)) : allPaths;

        // Calculate relative path when activeFile is inside a folder (e.g. MyCode/index.html)
        const activeDir = (window.activeFile || '').includes('/')
          ? window.activeFile.slice(0, window.activeFile.lastIndexOf('/') + 1)
          : '';
        const relList = candidates.map(p => (activeDir && p.startsWith(activeDir)) ? p.slice(activeDir.length) : p);

        const qLowPath = typed.toLowerCase();
        const list = [...new Set(relList)]
          .map(p => ({ p, sc: fuzzyScore(qLowPath, p) }))
          .filter(x => x.sc >= 0)
          .sort((a, b) => b.sc - a.sc)
          .slice(0, 25)
          .map(x => x.p);

        if (list.length) {
          return { list, from: CodeMirror.Pos(cur.line, cur.ch - typed.length), to: cur };
        }
      }
    }

    // 1. HTML tag / attribute context
    if (file.endsWith('.html') || file.endsWith('.htm') || file.endsWith('.jsx')) {
      const tm = lineBefore.match(/<([a-zA-Z0-9]*)$/);
      if (tm) {
        const q = tm[1].toLowerCase();
        const list = HTML_TAGS.map(t => ({ t, sc: fuzzyScore(q, t) }))
          .filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc).map(x => x.t);
        if (list.length) return { list, from: CodeMirror.Pos(cur.line, cur.ch - tm[1].length), to: cur };
      }
      if (/<[a-zA-Z][^>]*\s([a-zA-Z-]*)$/.test(lineBefore)) {
        const am = lineBefore.match(/([a-zA-Z-]*)$/);
        const q = am[1].toLowerCase();
        const list = HTML_ATTRS.map(a => ({ a, sc: fuzzyScore(q, a) }))
          .filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc).map(x => makeSmartItem(x.a));
        if (list.length) return { list, from: CodeMirror.Pos(cur.line, cur.ch - am[1].length), to: cur };
      }
    }

    // 2. CSS value context (after ':')
    if (file.endsWith('.css') && /:\s*([a-zA-Z0-9#(%-]*)$/.test(lineBefore)) {
      const vm = lineBefore.match(/([a-zA-Z0-9#(%-]*)$/);
      const q = vm[1].toLowerCase();
      const list = CSS_VALUES.map(v => ({ v, sc: fuzzyScore(q, v) }))
        .filter(x => x.sc >= 0).sort((a, b) => b.sc - a.sc).slice(0, 25).map(x => makeSmartItem(x.v));
      if (list.length) return { list, from: CodeMirror.Pos(cur.line, cur.ch - vm[1].length), to: cur };
    }

    // 3. CSS property context (fuzzy matches bgcl -> background-color: |;)
    const wm = lineBefore.match(/([a-zA-Z0-9_$:!-]+)$/);
    if (!wm) return null;
    const q = wm[1], qLow = q.toLowerCase();

    if (file.endsWith('.css')) {
      const scored = [];
      CSS_PROPS.forEach(p => {
        const sc = fuzzyScore(qLow, p);
        if (sc > 0) scored.push({ sc, item: makeCssPropItem(p) });
      });
      EMMET_SNIPS.forEach(sn => {
        if (sn.toLowerCase().startsWith(qLow)) scored.push({ sc: 400, item: sn });
      });
      scored.sort((a, b) => b.sc - a.sc);
      const list = scored.slice(0, 25).map(x => x.item);
      if (!list.length) return null;
      return { list, from: CodeMirror.Pos(cur.line, cur.ch - q.length), to: cur };
    }

    // 4. HTML / JS general fuzzy suggestions
    const pool = (file.endsWith('.html') || file.endsWith('.htm'))
      ? [...HTML_TAGS, ...HTML_ATTRS, ...EMMET_SNIPS]
      : [...JS_WORDS, ...HTML_TAGS, ...EMMET_SNIPS];

    const fileWords = [...new Set(editor.getValue().match(/[a-zA-Z_$][\w$-]{2,}/g) || [])].filter(w => w !== q);
    const merged = [...new Set([...pool, ...fileWords])];

    const list = merged.map(w => ({ w, sc: fuzzyScore(qLow, w) }))
      .filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 25)
      .map(x => makeSmartItem(x.w));

    if (!list.length) return null;
    return { list, from: CodeMirror.Pos(cur.line, cur.ch - q.length), to: cur };
  }

  let timer;
  cm.on('change', (inst, ch) => {
    if (!ch || ch.origin === 'setValue' || ch.origin === 'complete' || ch.origin === '+emmet' || ch.origin === '+colorPick') return;
    const txt = (ch.text || []).join('');
    if (!txt) return;
    const cur = inst.getCursor();
    const lb = inst.getLine(cur.line).slice(0, cur.ch);
    const inPath = /<[a-zA-Z0-9]+[^>]*\s(src|href)=["'][^"']*$/.test(lb);
    if (!inPath && (ch.origin === '+autoClose' || /[\s;{}()\[\]>]/.test(txt))) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (typeof inst.showHint === 'function') {
        inst.showHint({ hint: smartHint, completeSingle: false });
      }
    }, 80);
  });

  window.__kwShowSmartHint = () => {
    if (typeof cm.showHint === 'function') cm.showHint({ hint: smartHint, completeSingle: false });
  };
})();
