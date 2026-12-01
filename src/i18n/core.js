/* 올타임 화면 언어(한국어 · English · 中文 · 日本語)
   화면 글은 한국어로 만들고, 다른 언어를 고르면 이 코드가 글자 마디와 속성(aria-label·title·placeholder·alt)을 바꿔요.
   원문은 마디마다 기억해 두어 언어를 바꾸거나 한국어로 돌아올 때 원문에서 다시 옮겨요.
   사전(OLLI18N_DICT)은 [한국어 틀, English, 中文, 日本語] 줄이에요. 틀에서 숫자는 #, 날짜는 {D}, 출입문은 {G}, 역은 {S}, 노선은 {L}로 적어요.
   옮긴 글에 {1}{2}처럼 번호를 쓰면 숫자 순서를 바꿀 수 있어요(번호가 없으면 # 차례대로).
   역 이름은 서울교통공사 노선별 지하철역 정보(영문·중문·일문 역명)를 /api/subway?t=names로 받아 써요. 못 받은 역은 로마자로 적어요.
   고른 언어는 이 기기에만 저장해요(localStorage 'olltime.lang'). 같은 화면에 끼운 화면(근처 주차장·추이·구간 혼잡도)도 같이 바뀌어요. */
(() => {
  const W = window; if (W.OLLI18N) return;
  const LS = 'olltime.lang', LANGS = ['ko', 'en', 'zh', 'ja'], IX = { en: 1, zh: 2, ja: 3 }, HTML_LANG = { ko: 'ko', en: 'en', zh: 'zh-CN', ja: 'ja' };
  const NAMES = { ko: '한국어', en: 'English', zh: '中文', ja: '日本語' };
  const read = () => { try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) return q; const s = localStorage.getItem(LS); if (LANGS.includes(s)) return s; } catch (e) {} return 'ko'; };
  /* 끼운 화면은 바깥 화면도 언어를 고를 수 있을 때만 따라가요(운영·검증처럼 한국어만 있는 화면에 끼우면 한국어 그대로) */
  const FOLLOW = (() => { try { return W.parent === W || !!W.parent.OLLI18N; } catch (e) { return false; } })();
  let lang = FOLLOW ? read() : 'ko';
  const HAN = /[가-힣]/, NUM = /\d+(?:[.,:]\d+)*/g;

  /* ---------- 사전 ---------- */
  let FULL = null, RULES = null, PHR = null, WORDS = null;
  const dict = () => {
    if (FULL) return;
    FULL = new Map();
    for (const r of (W.OLLI18N_DICT || [])) if (r && r[0]) FULL.set(r[0], r);
    RULES = (W.OLLI18N_RULES || []);
    PHR = (W.OLLI18N_PHR || []).map(([re, ...t]) => [new RegExp(re, 'g'), t]);
    WORDS = (W.OLLI18N_WORDS || []).slice().sort((a, b) => b[0].length - a[0].length);
  };

  /* ---------- 날짜 {D} ---------- */
  const WD = '월화수목금토일', WEN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], WZH = '一二三四五六日', WJA = '月火水木金土日';
  const MEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const RD = /(?:(\d{4})년 )?(\d{1,2})월 (\d{1,2})(?:~(\d{1,2}))?일(?:( ?)\(([월화수목금토일])\)| ([월화수목금토일])(?:요일)?(?![가-힣]))?/g;
  const fmtD = (m, L) => {
    const [, y, mo, d, d2, , wp, wb] = m, w = wp || wb, i = w ? WD.indexOf(w) : -1;
    if (L === 'en') { const c = `${MEN[+mo - 1]} ${+d}${d2 ? '–' + d2 : ''}${y ? ', ' + y : ''}`; return i < 0 ? c : wp ? `${c} (${WEN[i]})` : `${WEN[i]}, ${c}`; }
    const c = `${y ? y + '年' : ''}${+mo}月${+d}${d2 ? '~' + d2 : ''}日`;
    if (i < 0) return c;
    return L === 'zh' ? `${c} 周${WZH[i]}` : `${c}（${WJA[i]}）`;
  };
  /* ---------- 출입문 {G}: 북2문, 동2·남2·북2문 ---------- */
  const RG = /((?:[동서남북]\d·)*)([동서남북])(\d)문/g, GD = { 동: ['East', '东', '東'], 서: ['West', '西', '西'], 남: ['South', '南', '南'], 북: ['North', '北', '北'] };
  let SVGNOW = false, CTX = '';
  const fmtG = (m, L) => {
    if (SVGNOW && L === 'en') { const l2 = (m[1] ? m[1].split('·').filter(Boolean) : []).map(x => [x[0], x.slice(1)]).concat([[m[2], m[3]]]); return 'Gate ' + l2.map(([a, n]) => GD[a][0][0] + n).join('·'); }
    const list = (m[1] ? m[1].split('·').filter(Boolean) : []).map(x => [x[0], x.slice(1)]).concat([[m[2], m[3]]]), k = IX[L] - 1;
    if (L === 'en') return list.length === 1 ? `${GD[list[0][0]][0]} Gate ${list[0][1]}` : list.map(([a, n]) => `${GD[a][0]} ${n}`).join(' · ') + ' Gates';
    return list.map(([a, n]) => GD[a][k] + n).join(L === 'ja' ? '・' : '·') + (L === 'zh' ? '门' : '門');
  };
  /* ---------- 노선 {L} ---------- */
  const LINES = { '공항철도': ['AREX', '机场铁路', '空港鉄道'], '경의·중앙선': ['Gyeongui–Jungang Line', '京义·中央线', '京義・中央線'], '경춘선': ['Gyeongchun Line', '京春线', '京春線'], '수인·분당선': ['Suin–Bundang Line', '水仁·盆唐线', '水仁・盆唐線'], '신분당선': ['Shinbundang Line', '新盆唐线', '新盆唐線'], '경강선': ['Gyeonggang Line', '京江线', '京江線'], '서해선': ['Seohae Line', '西海线', '西海線'], 'GTX-A': ['GTX-A', 'GTX-A', 'GTX-A'], '인천 1호선': ['Incheon Line 1', '仁川1号线', '仁川1号線'], '인천 2호선': ['Incheon Line 2', '仁川2号线', '仁川2号線'], '우이신설선': ['Ui–Sinseol Line', '牛耳新设线', '牛耳新設線'], '신림선': ['Sillim Line', '新林线', '新林線'], '김포골드라인': ['Gimpo Goldline', '金浦黄金线', '金浦ゴールドライン'], '용인경전철': ['Yongin EverLine', '龙仁轻轨', '竜仁軽電鉄'], '의정부경전철': ['Uijeongbu LRT', '议政府轻轨', '議政府軽電鉄'], '인천공항 자기부상철도': ['Incheon Airport Maglev', '仁川机场磁悬浮', '仁川空港リニア'] };
  const RL = new RegExp(`(^|[^\\d가-힣])(${Object.keys(LINES).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|\\d호선)( 급행)?`, 'g');
  const fmtL = (m, L) => {
    const k = IX[L] - 1, n = /^(\d)호선$/.exec(m[2]), base = n ? [`Line ${n[1]}`, `${n[1]}号线`, `${n[1]}号線`][k] : LINES[m[2]][k];
    return m[3] ? base + [' Express', ' 急行', ' 急行'][k] : base;
  };
  /* ---------- 역 {S} ---------- */
  const STK = 'olltime.stn.v1';
  let STN = (() => { try { const j = JSON.parse(localStorage.getItem(STK) || 'null'); if (j && j.d && Date.now() - j.t < 7 * 864e5) return j.d; } catch (e) {} return null; })();
  const STN0 = { '올림픽공원': ['Olympic Park', '奥林匹克公园', 'オリンピック公園'], '몽촌토성': ['Mongchontoseong', '梦村土城', '夢村土城'], '한성백제': ['Hanseong Baekje', '汉城百济', '漢城百済'], '개봉': ['Gaebong', '开峰', 'ケボン'], '잠실': ['Jamsil', '蚕室', 'チャムシル'], '방이': ['Bangi', '芳荑', 'パンイ'], '둔촌오륜': ['Dunchon-oryun', '遁村五轮', 'トゥンチョンオリュン'], '둔촌동': ['Dunchon-dong', '遁村洞', 'トゥンチョンドン'], '강동구청': ['Gangdong-gu Office', '江东区厅', '江東区庁'] };
  let STNLOAD = null;
  const loadStn = () => {
    if (STN || STNLOAD || lang === 'ko') return;
    STNLOAD = fetch('/api/subway?t=names').then(r => r.json()).then(j => { if (j && j.ok && j.names) { STN = j.names; try { localStorage.setItem(STK, JSON.stringify({ t: Date.now(), d: STN })); } catch (e) {} CACHE.clear(); retranslate(); } }).catch(() => {});
  };
  /* 로마자(국어의 로마자 표기법, 소리 바뀜은 빼고) — 역명 자료가 없는 역에만 써요 */
  const RI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const RV = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const RF = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const roman = s => { let o = ''; for (const ch of s) { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) { o += ch; continue; } const i = Math.floor(c / 588), v = Math.floor((c % 588) / 28), f = c % 28; let a = RI[i]; if (a === 'r' && !o) a = 'r'; o += a + RV[v] + RF[f]; } return o.replace(/^./, x => x.toUpperCase()); };
  const stnName = (ko, L) => { const k = IX[L] - 1, r = (STN && STN[ko]) || STN0[ko]; return r && r[k] ? r[k] : roman(ko); };
  const fmtS = (ko, L) => SVGNOW ? stnName(ko, L) : L === 'en' ? `${stnName(ko, L)} Stn.` : stnName(ko, L) + (L === 'zh' ? '站' : '駅');
  const isStn = ko => !!((STN && STN[ko]) || STN0[ko] || (W.OLLI18N_STNS && W.OLLI18N_STNS.has(ko)));
  const RS = /(^|[\s(·,:/→「『'"])([가-힣][가-힣0-9.·]*?)역(?![가-힣])/g;

  /* ---------- 공연 이름 {K}: 공연·출연자 이름은 옮기지 않아요 ---------- */
  let KEEPK = '', RK = null, RK1 = null;
  const escRe = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const setKeep = list => {
    const a = [...new Set((list || []).map(x => String(x || '').trim()).filter(Boolean))].sort((x, y) => y.length - x.length), key = a.join('\u0001');
    if (key === KEEPK) return; KEEPK = key;
    const long = a.filter(x => x.length >= 2), one = a.filter(x => x.length === 1);
    RK = long.length ? new RegExp(`(^|[^가-힣A-Za-z0-9])(${long.map(escRe).join('|')})(?=$|[^가-힣A-Za-z0-9])`, 'g') : null;
    RK1 = one.length ? new RegExp(`(^|\\d\\d:\\d\\d )(${one.map(escRe).join('|')})(?=$| \\d\\d:\\d\\d)`, 'g') : null;
    CACHE.clear(); if (lang !== 'ko') retranslate();
  };

  /* ---------- 옮기기 ---------- */
  const CACHE = new Map();
  const fill = (tpl, nums, toks) => {
    let out = tpl;
    if (nums) { if (/\{\d+\}/.test(out)) out = out.replace(/\{(\d+)\}/g, (_, n) => nums[+n - 1] ?? ''); else { let i = 0; out = out.replace(/#/g, () => nums[i++] ?? ''); } }
    for (const k of ['K', 'D', 'G', 'S', 'L']) { let i = 0; const t = toks[k] || []; out = out.split(`{${k}}`).reduce((a, b) => a + (t[i++] ?? '') + b); }
    return out;
  };
  const toksOf = (s, L) => {
    const toks = { K: [], D: [], G: [], S: [], L: [] };
    let t0 = s;
    if (RK) t0 = t0.replace(RK, (all, pre, n) => { toks.K.push(n); return pre + '{K}'; });
    if (RK1) t0 = t0.replace(RK1, (all, pre, n) => { toks.K.push(n); return pre + '{K}'; });
    const t = t0.replace(RD, (...m) => { toks.D.push(fmtD(m, L)); return '{D}'; })
      .replace(RG, (...m) => { toks.G.push(fmtG(m, L)); return '{G}'; })
      .replace(RL, (...m) => { toks.L.push(fmtL(m, L)); return m[1] + '{L}'; })
      .replace(RS, (all, pre, ko) => { if (!isStn(ko)) return all; toks.S.push(fmtS(ko, L)); return pre + '{S}'; });
    return [t, toks];
  };
  const H = L => ({ stn: ko => fmtS(ko, L), stnName: ko => stnName(ko, L), isStn, L, k: IX[L] - 1 });
  const SEPS = [' · ', ' | ', ' → ', ' / ', ', ', '. ', ': ', '; '];
  const core = (s, L) => {
    s = s.replace(/\u00a0/g, ' ');
    const [t, toks] = toksOf(s, L), nums = t.match(NUM) || [], key = t.replace(NUM, '#');
    let row = SVGNOW && W.OLLI18N_SVG ? W.OLLI18N_SVG.find(r => r[0] === key) : CTX && W.OLLI18N_CTX && W.OLLI18N_CTX[CTX] ? W.OLLI18N_CTX[CTX].find(r => r[0] === key) : null;
    if (!row) row = FULL.get(key);
    if (row && row[IX[L]] != null) return fill(row[IX[L]], nums, toks);
    if (/^(?:\{K\}|[\s·.,~–:()\d#])+$/.test(key) && toks.K.length) return s;
    if (/[.。]$/.test(key)) { const r2 = FULL.get(key.slice(0, -1)); if (r2 && r2[IX[L]] != null) return fill(r2[IX[L]], nums, toks) + (L === 'en' ? '.' : '。'); }
    for (const [re, f] of RULES) { const m = s.match(re); if (m) { const r = f(m, L, x => tr(x, L), H(L)); if (r != null) return r; } }
    /* 나눠서 옮기기 */
    for (const sep of SEPS) {
      if (!s.includes(sep)) continue;
      const parts = s.split(sep); if (parts.some(p => !p.trim())) continue;
      const out = parts.map(p => tr(p, L));
      if (out.some((o, i) => o !== parts[i])) return out.join(sep);
    }
    /* 낱말 바꾸기: 이름·단위만 바꿔요. 한글이 많이 남으면(옮기지 못한 문장) 원문 그대로 둬요 */
    let o = t;
    for (const [re, tt] of PHR) o = o.replace(re, tt[IX[L] - 1]);
    for (const w of WORDS) if (o.includes(w[0])) o = o.split(w[0]).join(w[IX[L]]);
    const left = (o.replace(/\{[KDGSL]\}/g, '').match(/[가-힣]/g) || []).length, all = o.replace(/\s/g, '').length;
    if (left > 6 && left / all > 0.3) return s;
    return fill(o, null, toks);
  };
  const MISS = new Set();
  const tr = (s, L = lang, svg = SVGNOW, ctx = CTX) => {
    if (L === 'ko' || !s || !HAN.test(s)) return s;
    dict();
    const ck = L + (svg ? 's' : '') + ctx + '\u0001' + s; if (CACHE.has(ck)) return CACHE.get(ck);
    const was = SVGNOW, wc = CTX; SVGNOW = svg; CTX = ctx;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    let out = s;
    try { out = m[1] + core(m[2], L) + m[3]; } catch (e) { out = s; } finally { SVGNOW = was; CTX = wc; }
    if (HAN.test(out)) { let o2 = out; if (RK) o2 = o2.replace(RK, '$1'); if (RK1) o2 = o2.replace(RK1, '$1'); if (HAN.test(o2)) MISS.add(s.trim()); }
    CACHE.set(ck, out);
    return out;
  };

  /* ---------- 화면에 적용 ---------- */
  const TX = new WeakMap(), AT = new WeakMap(), ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'aria-roledescription'];
  const skip = el => !!(el && el.closest && el.closest('script,style,textarea,noscript,[translate="no"]'));
  const doText = n => {
    const v = n.data, r = TX.get(n);
    if (r && v === r[1] && r[2] === lang) return;
    const src = r && v === r[1] ? r[0] : v;
    if (!HAN.test(src)) { if (r) TX.delete(n); return; }
    if (skip(n.parentElement)) return;
    const pe = n.parentElement, cx = pe && pe.closest('[data-i18n]'), out = tr(src, lang, !!pe && pe instanceof SVGElement, cx ? cx.dataset.i18n : '');
    TX.set(n, [src, out, lang]);
    if (out !== v) n.data = out;
  };
  const doAttr = (el, a) => {
    const v = el.getAttribute(a); if (v == null) return;
    let m = AT.get(el); if (!m) { m = {}; AT.set(el, m); }
    const r = m[a];
    if (r && v === r[1] && r[2] === lang) return;
    const src = r && v === r[1] ? r[0] : v;
    if (!HAN.test(src)) { delete m[a]; return; }
    if (el.closest('[translate="no"]')) return;
    const out = tr(src);
    m[a] = [src, out, lang];
    if (out !== v) el.setAttribute(a, out);
  };
  const walk = root => {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skip(root)) return; for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a); }
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(n.tagName) ? NodeFilter.FILTER_REJECT : n.nodeType === 1 && n.getAttribute('translate') === 'no' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = it.nextNode())) { if (n.nodeType === 3) doText(n); else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a); }
  };
  let MO = null;
  const observe = () => {
    if (MO) return;
    MO = new MutationObserver(list => {
      for (const m of list) {
        try {
          if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') { if (m.target.nodeType === 1) doAttr(m.target, m.attributeName); }
          else for (const n of m.addedNodes) walk(n);
        } catch (e) {}
      }
    });
    MO.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  const retranslate = () => { walk(document.documentElement); };

  /* 글꼴과 줄바꿈: 중국어·일본어는 글자 사이에서 줄을 바꿀 수 있어야 해요(한국어는 낱말 단위로 끊어요) */
  const css = () => {
    if (document.getElementById('i18n-css')) return;
    const st = document.createElement('style'); st.id = 'i18n-css';
    st.textContent = 'html:lang(zh-CN) body{font-family:"Pretendard","PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif}html:lang(ja) body{font-family:"Pretendard","Hiragino Sans","Noto Sans JP","Yu Gothic UI","Meiryo",sans-serif}html:lang(zh-CN) *,html:lang(ja) *{word-break:normal!important;line-break:strict}html:lang(en) body{overflow-wrap:break-word}';
    (document.head || document.documentElement).appendChild(st);
  };
  const setHtmlLang = () => { document.documentElement.lang = HTML_LANG[lang]; };

  const apply = () => {
    setHtmlLang(); css();
    if (lang !== 'ko') { observe(); loadStn(); }
    retranslate();
    syncPicker();
    try { W.dispatchEvent(new CustomEvent('olltime:lang', { detail: lang })); } catch (e) {}
  };
  const set = (l, from) => {
    if (!FOLLOW || !LANGS.includes(l) || l === lang) return;
    lang = l;
    try { localStorage.setItem(LS, l); } catch (e) {}
    apply();
    if (from !== 'parent') for (const f of document.querySelectorAll('iframe')) { try { f.contentWindow.postMessage({ olltimeLang: l }, location.origin); } catch (e) {} }
  };
  W.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.olltimeLang) set(e.data.olltimeLang, 'parent'); });
  W.addEventListener('storage', e => { if (e.key === LS && LANGS.includes(e.newValue)) set(e.newValue, 'parent'); });

  /* ---------- 언어 고르기(머리글의 언어 아이콘) ---------- */
  const syncPicker = () => {
    const m = document.getElementById('langM'); if (!m) return;
    for (const b of m.querySelectorAll('[data-lang]')) b.setAttribute('aria-checked', String(b.dataset.lang === lang));
  };
  const mountPicker = () => {
    const btn = document.getElementById('langBtn'), m = document.getElementById('langM'); if (!btn || !m || btn.dataset.ok) return; btn.dataset.ok = '1';
    const items = () => [...m.querySelectorAll('[data-lang]')];
    const open = () => { m.hidden = false; btn.setAttribute('aria-expanded', 'true'); (items().find(b => b.dataset.lang === lang) || items()[0]).focus(); };
    const close = (focus) => { m.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
    btn.addEventListener('click', () => (m.hidden ? open() : close()));
    m.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b) return; set(b.dataset.lang); close(true); });
    m.addEventListener('keydown', e => {
      const L = items(), i = L.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); L[(i + 1) % L.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); L[(i - 1 + L.length) % L.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); L[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); L[L.length - 1].focus(); }
      else if (e.key === 'Tab') close();
    });
    document.addEventListener('click', e => { if (!m.hidden && !e.target.closest('#langM,#langBtn')) close(); });
    syncPicker();
  };

  /* ---------- 역 이름 찾기(다른 언어로 쳐도 찾게) ---------- */
  const nz = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/\b(stn|station)\b\.?/g, '').replace(/[站駅역\s\-'.·・]/g, '');
  const stnKo = q => {
    q = nz(q); if (!q) return [];
    const all = Object.entries(Object.assign({}, STN0, STN || {})), ex = [], pre = [], inc = [];
    for (const [ko, r] of all) { const ns = r.map(nz); if (ns.includes(q)) ex.push(ko); else if (ns.some(x => x.startsWith(q))) pre.push(ko); else if (q.length >= 3 && ns.some(x => x.includes(q))) inc.push(ko); }
    return [...ex, ...pre, ...inc].slice(0, 10);
  };

  W.OLLI18N = { get lang() { return lang; }, set, keep: setKeep, kept: () => KEEPK ? KEEPK.split('\u0001') : [], t: (s, L) => tr(s, L || lang), stnKo, names: NAMES, langs: LANGS, miss: () => [...MISS], roman, key: s => toksOf(String(s).trim(), 'en')[0].replace(NUM, '#') };
  setHtmlLang();
  try { if (W.parent !== W && W.parent.OLLI18N) setKeep(W.parent.OLLI18N.kept()); } catch (e) {}
  if (lang !== 'ko') { css(); observe(); loadStn(); }
  const ready = () => { mountPicker(); if (lang !== 'ko') retranslate(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
