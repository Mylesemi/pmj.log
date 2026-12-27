(() => {
  'use strict';

  // 페이지마다 <body data-src="..." data-view="cards|shelf">로 데이터 파일과 보기 방식을 지정한다
  const DATA_SRC = document.body.dataset.src || 'projects.json';
  const VIEW = document.body.dataset.view === 'shelf' ? 'shelf' : 'cards';
  const GROUP = document.body.dataset.group === 'category' ? 'category' : 'year';
  const IS_OWNER = document.documentElement.dataset.owner === 'true';
  const isGitHub = (url) => /^https?:\/\/(?:www\.)?github\.com(?:[\/?#]|$)/i.test(url || '');
  const DEFAULT_CATEGORIES = [
    { key: 'tool', label: 'Tool', badge: 'TOOL', unit: '개' },
    { key: 'material', label: '자료', badge: 'NOTE', unit: '개' },
  ];
  const CATEGORY_POSES = new Map([
    ['life', 'wave'],
    ['education', 'reading'],
    ['finance', 'thinking'],
    ['game', 'jump'],
    ['lab', 'working'],
  ]);
  let CATEGORIES = [];
  let CATEGORY_LABEL = {};
  function setCategories(list) {
    CATEGORIES = [{ key: 'all', label: '전체' }, ...list];
    CATEGORY_LABEL = Object.fromEntries(list.map((c) => [c.key, c.badge || c.label]));
  }

  const ICONS = {
    arrow: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    code: '<svg viewBox="0 0 24 24"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  };
  const CATEGORY_ICONS = {
    tool: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5a2.1 2.1 0 0 0 3 3l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.5-.5-.5-2.5z"/></svg>',
    material: '<svg viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>',
    movie: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7.5h4M3 16.5h4M17 7.5h4M17 16.5h4M3 12h18"/></svg>',
  };
  // projects.json 항목의 "icon" 값으로 고르는 아이콘
  const ITEM_ICONS = {
    calculator: '<svg viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h4"/></svg>',
    'file-code': '<svg viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M10 12l-2 2 2 2M14 12l2 2-2 2"/></svg>',
    'book-open': '<svg viewBox="0 0 24 24"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M16 8h4v4"/></svg>',
    pencil: '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
    images: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/><circle cx="8" cy="12" r="1.5"/><path d="m17 17-4-4-7 7"/></svg>',
    palette: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
    library: '<svg viewBox="0 0 24 24"><path d="M4 4v16M8 4v16M12 6l4-1.5 4 15-4 1.5z"/><path d="M3 20h18"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="18" cy="14" r="1"/></svg>',
    building: '<svg viewBox="0 0 24 24"><path d="M3 21h18"/><path d="M5 21V9l5-3v15M10 21V4l9 4v13"/><path d="M13 10h2M13 14h2M13 18h2"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/></svg>',
  };
  // 표지 색상: id 해시로 고정 배정해 새로고침해도 같은 색이 나온다
  const COVER_COLORS = ['#4c46d6', '#13845b', '#d5501c', '#cf3271', '#0e7383', '#1f5fd1', '#9d2bb0', '#b7791f', '#0f766e', '#c2410c', '#5b3fc4', '#be2d4a'];

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isExternal = (url) => /^https?:\/\//i.test(url || '');
  const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

  // Personal frequency, stored only in this browser; never use aggregate visitor analytics.
  const VISIT_KEY = 'pmj.log.personal-service-visits.v1';
  const DEFAULT_SORT = VIEW === 'cards' ? 'visits' : 'date';
  function readVisits() {
    const counts = Object.create(null);
    try {
      const raw = JSON.parse(localStorage.getItem(VISIT_KEY) || '{}');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        for (const [id, count] of Object.entries(raw)) {
          if (Number.isSafeInteger(count) && count > 0) counts[id] = count;
        }
      }
    } catch (err) { /* private browsing / unavailable storage */ }
    return counts;
  }
  let personalVisits = VIEW === 'cards' ? readVisits() : Object.create(null);
  function recordVisit(id) {
    if (VIEW !== 'cards' || !items.some((item) => item.id === id && item.url && !isGitHub(item.url))) return;
    const counts = Object.assign(Object.create(null), personalVisits);
    for (const [key,value] of Object.entries(readVisits())) counts[key] = Math.max(counts[key] || 0, value);
    counts[id] = Math.min(Number.MAX_SAFE_INTEGER, (counts[id] || 0) + 1);
    personalVisits = counts;
    try { localStorage.setItem(VISIT_KEY, JSON.stringify(counts)); } catch (_) {}
  }
  const updatedTime = (item) => Date.parse(item.updated_at || '') || 0;
  const registeredTime = (item) => Date.parse(item.date || '') || 0;
  const dateKST = (value) => {
    if (!value || !Number.isFinite(Date.parse(value))) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    return new Date(Date.parse(value)+9*3600000).toISOString().slice(0,10);
  };
  function compareDates(a,b) {
    if (VIEW==='cards') return updatedTime(b)-updatedTime(a) || registeredTime(b)-registeredTime(a) || (a.title || '').localeCompare(b.title || '', 'ko');
    return (b.date || '').localeCompare(a.date || '');
  }
  const state = { cat: 'all', tag: '', q: '', sort: DEFAULT_SORT };
  let items = [];
  let analytics = null;
  let analyticsRequest = null;
  let activeVisitorId = null;
  let visitorRequestNumber = 0;
  const fmt = (n) => new Intl.NumberFormat('ko-KR').format(n);
  const siteStat = (id) => analytics?.sites?.[id]?.days30;
  const visitorSummary = (id) => {
    const stat = siteStat(id);
    return stat ? `최근 30일 방문자 <b>${fmt(stat.visitors)}</b>명 · 조회 ${fmt(stat.views)}회` : '방문 통계 준비 중';
  };


  /* ---------- URL hash <-> state ---------- */
  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    state.cat = CATEGORIES.some((c) => c.key === p.get('cat')) ? p.get('cat') : 'all';
    state.tag = p.get('tag') || '';
    state.q = p.get('q') || '';
    const sort = p.get('sort');
    state.sort = sort === 'title' || (VIEW === 'cards' ? ['visits','updated'].includes(sort) : sort === 'date') ? sort : DEFAULT_SORT;
  }
  function writeHash() {
    const p = new URLSearchParams();
    if (state.cat !== 'all') p.set('cat', state.cat);
    if (state.tag) p.set('tag', state.tag);
    if (state.q) p.set('q', state.q);
    if (state.sort !== DEFAULT_SORT) p.set('sort', state.sort);
    const h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }

  /* ---------- Hero ---------- */
  function renderProfile(profile = {}) {
    if (profile.name) document.title = profile.name === 'plog' ? 'plog' : `${profile.name} · plog`;
    $('#hero-eyebrow').textContent = profile.eyebrow || '';
    const lines = profile.headline || [profile.name || ''];
    $('#hero-title').innerHTML = lines.map((l, i) => `<span${i ? ' class="accent"' : ''}>${esc(l)}</span>`).join('');
    $('#hero-tagline').textContent = profile.tagline || '';
    const links = [];
    if (profile.email) links.push(`<a href="mailto:${esc(profile.email)}">${esc(profile.email)}${ICONS.arrow}</a>`);
    (profile.links || []).filter((l) => !isGitHub(l.url)).forEach((l) => links.push(`<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}${ICONS.arrow}</a>`));
    $('#profile-links').innerHTML = links.join('');
  }

  function renderStats() {
    const n = (cat) => items.filter((i) => i.category === cat).length;
    const stats = $('#stats');
    if (!stats) return;
    stats.innerHTML = CATEGORIES.filter((c) => c.key !== 'all' && n(c.key) > 0)
      .map((c) => `<span>${esc(c.label)} <b>${n(c.key)}</b>${esc(c.unit || '개')}</span>`).join('<i aria-hidden="true">·</i>');
  }

  /* ---------- Toolbar ---------- */
  function renderTabs() {
    $('#category-tabs').innerHTML = CATEGORIES.map((c) => {
      const count = c.key === 'all' ? items.length : items.filter((i) => i.category === c.key).length;
      if (!count && c.key !== 'all') return ''; // 비어 있는 카테고리는 탭을 숨긴다
      return `<button class="tab" role="tab" type="button" data-cat="${c.key}" aria-selected="${state.cat === c.key}">${esc(c.label)}<span class="count">${count}</span></button>`;
    }).join('');
  }

  function renderChips() {
    const pool = state.cat === 'all' ? items : items.filter((i) => i.category === state.cat);
    const counts = new Map();
    pool.forEach((i) => (i.tags || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    const tags = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b, 'ko'));
    if (state.tag && !counts.has(state.tag)) state.tag = '';
    $('#tag-chips').innerHTML = tags.length
      ? `<button class="chip" type="button" data-tag="" aria-pressed="${!state.tag}">전체 태그</button>` +
        tags.map((t) => `<button class="chip" type="button" data-tag="${esc(t)}" aria-pressed="${state.tag === t}">#${esc(t)}</button>`).join('')
      : '';
  }

  /* ---------- Items ---------- */
  const linkAttrs = (url) => (isExternal(url) ? ' target="_blank" rel="noopener"' : ' target="_blank"');
  const shortDate = (d) => (d ? d.slice(0, 7).replace('-', '.') : '');

  // 블로그 제목 "작품 - 부제" 형태를 표지의 큰 제목과 작은 부제로 나눈다
  function splitTitle(title) {
    const m = String(title).match(/^(.{2,}?)\s*(?:\s-\s|\s—\s|-|:|\|)\s*(.{2,})$/);
    return m ? [m[1].trim(), m[2].trim()] : [String(title).trim(), ''];
  }

  function coverHTML(item) {
    const [main, sub] = splitTitle(item.title);
    const color = COVER_COLORS[hash(item.id || item.title) % COVER_COLORS.length];
    const kind = CATEGORY_LABEL[item.category] || item.category;
    return `
      <div class="slot">
        <a class="cover" data-cat="${esc(item.category)}" style="--cv:${color}" href="${esc(item.url)}"${linkAttrs(item.url)}>
          <span class="cover-face">
            <span class="cover-kicker">${esc(kind)} · ${esc(shortDate(item.date))}</span>
            <strong class="cover-title">${esc(main)}</strong>
            <span class="cover-art" aria-hidden="true">${CATEGORY_ICONS[item.category] || CATEGORY_ICONS.book}</span>
            <span class="cover-sub">${esc(sub || kind)}</span>
          </span>
          <span class="cover-back" aria-hidden="true">
            <span class="cover-back-title">${esc(item.title)}</span>
            ${item.description ? `<span class="cover-back-desc">${esc(item.description)}</span>` : ''}
            <span class="cover-back-cta">읽기${ICONS.arrow}</span>
          </span>
        </a>
      </div>`;
  }

  function cardHTML(item) {
    const kind = CATEGORY_LABEL[item.category] || item.category;
    const icon = ITEM_ICONS[item.icon] || CATEGORY_ICONS[item.category] || CATEGORY_ICONS.tool;
    // 항목별 color가 있으면 그 색으로, 없으면 카테고리 색으로 카드를 칠한다
    const color = /^#[0-9a-f]{3,8}$/i.test(item.color || '') ? ` style="--c:${item.color}"` : '';
    const tags = (item.tags || []).map((t) => `<span>#${esc(t)}</span>`).join('');
    const url = isGitHub(item.url) ? '' : item.url;
    const stats = IS_OWNER && ['tool','life','education','finance','game','lab'].includes(item.category) && /^https?:/.test(url || '')
      ? `<div class="visitor-stat" aria-label="최근 30일 방문 통계"><span data-visitor-count="${esc(item.id)}">${visitorSummary(item.id)}</span><button class="visitor-query-btn" type="button" data-visitor-id="${esc(item.id)}" aria-label="${esc(item.title)} 방문자 수 조회" aria-haspopup="dialog" aria-controls="visitor-dialog">방문자 수 조회</button></div>` : '';
    // 추가 링크 (예: 오프라인 버전, 다운로드)
    const visits = personalVisits[item.id] || 0;
    const extra = (item.links || []).filter((l) => !isGitHub(l.url)).map((l) => `<a class="card-link sub" href="${esc(l.url)}"${linkAttrs(l.url)}>${esc(l.label)}${ICONS.arrow}</a>`).join('');
    return `
      <article class="card" data-cat="${esc(item.category)}"${color}>
        <div class="card-head">
          <span class="card-tile" aria-hidden="true">${icon}</span>
          <span class="card-head-text">
            <span class="card-kicker">${esc(kind)}${item.kind ? `<i>·</i>${esc(item.kind)}` : ''}</span>
            <time class="card-date" datetime="${esc(dateKST(item.updated_at || item.date))}">${item.updated_at ? '업데이트 ' : item.date ? '등록 ' : ''}${esc(dateKST(item.updated_at || item.date).replaceAll('-', '.'))}</time>
          </span>
        </div>
        <h3 class="card-title">${url ? `<a data-personal-visit="${esc(item.id)}" href="${esc(url)}"${linkAttrs(url)}>${esc(item.title)}</a>` : esc(item.title)}</h3>
        ${item.description ? `<p class="card-desc">${esc(item.description)}</p>` : ''}
        ${tags ? `<div class="card-tags">${tags}</div>` : ''}
        ${stats}
        <div class="card-foot">
          ${url ? `<a class="card-link primary-open" data-personal-visit="${esc(item.id)}" href="${esc(url)}"${linkAttrs(url)}>열기${ICONS.arrow}</a>` : '' }
          ${visits ? `<span class="personal-visit-count" aria-label="이 브라우저에서 ${visits}회 열기">내 방문 ${visits}회</span>` : ''}
          ${extra}
        </div>
      </article>`;
  }

  const itemHTML = (i) => (VIEW === 'shelf' ? coverHTML(i) : cardHTML(i));
  const listClass = VIEW === 'shelf' ? 'shelf' : 'grid';
  const unitOf = (list) => {
    const units = new Set(list.map((i) => (CATEGORIES.find((c) => c.key === i.category) || {}).unit || '개'));
    if (units.size === 1) return [...units][0];
    return VIEW === 'shelf' ? '편' : '개';
  };

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return items
      .filter((i) => state.cat === 'all' || i.category === state.cat)
      .filter((i) => !state.tag || (i.tags || []).includes(state.tag))
      .filter((i) => !q || [i.title, i.description, ...(i.tags || [])].join(' ').toLowerCase().includes(q))
      .sort((a, b) => {
        if (state.sort === 'title') return (a.title || '').localeCompare(b.title || '', 'ko');
        if (state.sort === 'visits') {
          const count = (personalVisits[b.id] || 0) - (personalVisits[a.id] || 0);
          if (count) return count;
        }
        return compareDates(a, b);
      });
  }

  // data-group="category"면 카테고리 순서대로, 아니면 최신순일 때 연도별로 묶는다
  function groupItems(list) {
    if (VIEW === 'cards') return [[null, list]];
    if (GROUP === 'category') {
      return CATEGORIES.filter((c) => c.key !== 'all')
        .map((c) => [c, list.filter((i) => i.category === c.key)])
        .filter(([, group]) => group.length);
    }
    if (state.sort !== 'date') return [[null, list]];
    const groups = new Map();
    list.forEach((i) => {
      const year = (i.date || '').slice(0, 4) || '날짜 없음';
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(i);
    });
    return [...groups];
  }

  function renderGrid() {
    const list = filtered();
    const groups = groupItems(list);
    const showHeads = VIEW !== 'cards' && ((GROUP === 'category') || groups.length > 1); // 카테고리 설명은 하나만 있어도 보여준다
    const head = (key, group) => {
      if (!key || typeof key !== 'object') {
        return `<h2 class="group-head"><span>${esc(key)}</span><small>${group.length}${esc(unitOf(group))}</small></h2>`;
      }
      const pose = CATEGORY_POSES.get(key.key);
      const mascot = pose
        ? `<img class="group-mascot" src="assets/plog-${pose}.webp" width="52" height="44" loading="lazy" decoding="async" alt="">`
        : '';
      return `<h2 class="group-head is-category">
        <span>${esc(key.label)}</span><small>${group.length}${esc(key.unit || '개')}</small>
        ${key.description ? `<em>${esc(key.description)}</em>` : ''}
        ${mascot}
      </h2>`;
    };
    $('#grid').innerHTML = groups.map(([key, group]) => `
      <section class="group">
        ${showHeads ? head(key, group) : ''}
        <div class="${listClass}">${group.map(itemHTML).join('')}</div>
      </section>`).join('');
    $('#empty').hidden = list.length > 0;
    $('#result-count').textContent = `${list.length}${unitOf(list)}` + (VIEW==='cards' && state.sort==='visits'
      ? (Object.values(personalVisits).some(n=>n>0) ? ' · 이 브라우저에서 열어본 횟수 순' : ' · 방문 기록이 쌓이면 자동 정렬')
      : VIEW==='cards' && state.sort==='updated' ? ' · 실제 업데이트 확인일 순' : '');
  }

  function renderFeatured() {
    const list = VIEW === 'cards' ? [] : items.filter((i) => i.featured);
    $('#featured-section').hidden = list.length === 0;
    $('#featured').className = listClass;
    $('#featured').innerHTML = list.map(itemHTML).join('');
  }

  const publishedAnalytics = 'analytics.json';
  const analyticsTime = (data) => Date.parse(data?.updatedAt) || 0;

  async function readAnalytics(url) {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Visitor statistics HTTP ${response.status}`);
    const data = await response.json();
    if (data?.status !== 'ok' || !analyticsTime(data) || !data.sites || typeof data.sites !== 'object' || Array.isArray(data.sites)) {
      throw new Error('Invalid visitor statistics');
    }
    if (analyticsTime(data) >= analyticsTime(analytics)) {
      analytics = data;
      document.querySelectorAll('[data-visitor-count]').forEach((el) => {
        el.innerHTML = visitorSummary(el.dataset.visitorCount);
      });
    }
  }

  function refreshAnalytics() {
    if (!analyticsRequest) {
      analyticsRequest = readAnalytics(`${publishedAnalytics}?t=${Date.now()}`)
        .finally(() => { analyticsRequest = null; });
    }
    return analyticsRequest;
  }

  async function loadAnalytics() {
    if (!IS_OWNER) return;
    try {
      await readAnalytics(publishedAnalytics);
    } catch (err) {
      console.warn('방문 통계를 불러오지 못했습니다.', err);
    }
  }

  function renderVisitorDetails(id, failed = false) {
    const body = $('#visitor-dialog-body');
    const site = analytics?.status === 'ok' ? analytics.sites?.[id] : null;
    if (!site) {
      body.textContent = failed ? '통계를 불러오지 못했어요. 다시 조회해 주세요.' : '아직 집계된 방문 통계가 없어요. 잠시 후 다시 확인해 주세요.';
      return;
    }
    const value = (n, unit) => Number.isFinite(n) && n >= 0 ? `${fmt(n)}${unit}` : '—';
    const periods = [['today', '오늘'], ['days7', '최근 7일'], ['days30', '최근 30일'], ['all', '전체 기간']];
    const updated = analytics.updatedAt ? new Date(analytics.updatedAt) : null;
    const timestamp = !updated || Number.isNaN(updated.getTime()) ? '' : new Intl.DateTimeFormat('ko-KR', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul',
    }).format(updated);
    body.innerHTML = (failed ? '<p class="visitor-notice">최신 통계를 불러오지 못해 이전 집계 수치를 표시해요.</p>' : '') +
      `<table class="visitor-table"><caption class="sr-only">기간별 방문자 수와 조회 수</caption><thead><tr><th scope="col">기간</th><th scope="col">방문자</th><th scope="col">조회</th></tr></thead><tbody>${periods.map(([key, label]) => `<tr><th scope="row">${label}</th><td>${value(site[key]?.visitors, '명')}</td><td>${value(site[key]?.views, '회')}</td></tr>`).join('')}</tbody></table>` +
      (timestamp ? `<p class="visitor-updated">${esc(timestamp)} 집계 · 한국시간</p>` : '');
  }

  async function queryVisitors(id) {
    if (!IS_OWNER) return;
    const item = items.find((i) => i.id === id);
    const dialog = $('#visitor-dialog');
    if (!item || !dialog) return;
    activeVisitorId = id;
    const request = ++visitorRequestNumber;
    $('#visitor-dialog-title').textContent = item.title;
    $('#visitor-dialog-body').textContent = '방문 통계를 조회하고 있어요…';
    const refreshButton = $('#visitor-refresh');
    refreshButton.disabled = true;
    refreshButton.textContent = '조회 중…';
    if (!dialog.open) dialog.showModal();
    try {
      await refreshAnalytics().catch(() => readAnalytics(publishedAnalytics));
      if (request === visitorRequestNumber && dialog.open) renderVisitorDetails(id);
    } catch (err) {
      if (request === visitorRequestNumber && dialog.open) renderVisitorDetails(id, true);
    } finally {
      if (request === visitorRequestNumber) {
        refreshButton.disabled = false;
        refreshButton.textContent = '다시 조회';
      }
    }
  }

  function update() {
    renderFeatured();
    renderTabs();
    renderChips();
    renderGrid();
    $('#search').value = state.q;
    $('#sort').value = state.sort;
    writeHash();
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    $('#owner-exit')?.addEventListener('click', () => {
      try { localStorage.removeItem('pmj.log.owner-view'); } catch (err) {}
      document.documentElement.dataset.owner = 'false';
      location.reload();
    });
    document.addEventListener('click', (e) => {
      const button = e.target.closest('[data-visitor-id]');
      if (!button) return;
      e.preventDefault();
      queryVisitors(button.dataset.visitorId);
    });
    $('#visitor-refresh')?.addEventListener('click', () => queryVisitors(activeVisitorId));
    $('#visitor-dialog')?.addEventListener('close', () => {
      visitorRequestNumber++;
      const button = [...document.querySelectorAll('[data-visitor-id]')].find((el) => el.dataset.visitorId === activeVisitorId);
      button?.focus({ preventScroll: true });
    });
    $('#category-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (b) { state.cat = b.dataset.cat; update(); }
    });
    $('#tag-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tag]');
      if (b) { state.tag = b.dataset.tag === state.tag ? '' : b.dataset.tag; update(); }
    });
    let t;
    $('#search').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = e.target.value; update(); }, 120);
    });
    $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; update(); });
    $('#reset').addEventListener('click', () => {
      Object.assign(state, { cat: 'all', tag: '', q: '', sort: DEFAULT_SORT });
      update();
    });
    window.addEventListener('hashchange', () => { readHash(); update(); });
    if (VIEW === 'cards') {
      const trackOpen = (e) => {
        if (e.defaultPrevented || (e.type === 'auxclick' ? e.button !== 1 : e.button !== 0)) return;
        const link = e.target.closest('a[data-personal-visit]');
        if (!link) return;
        recordVisit(link.dataset.personalVisit);
        // Wait until the link's default navigation has completed before changing the DOM.
        if (state.sort === 'visits') setTimeout(renderGrid, 0);
      };
      document.addEventListener('click', trackOpen, true);
      document.addEventListener('auxclick', trackOpen, true);
      window.addEventListener('storage', (e) => {
        if (e.key !== VISIT_KEY && e.key !== null) return;
        personalVisits = readVisits();
        if (state.sort === 'visits') renderGrid();
      });
      const refreshVisits = () => {
        for (const [id,value] of Object.entries(readVisits())) personalVisits[id]=Math.max(personalVisits[id] || 0,value);
        if (state.sort === 'visits') renderGrid();
      };
      window.addEventListener('pageshow',refreshVisits);
      window.addEventListener('focus',refreshVisits);
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshVisits();});
    }

    // 터치 기기: 첫 탭은 표지를 뒤집어 요약을 보여주고, 두 번째 탭에 원문으로 이동
    if (VIEW === 'shelf') {
      $('#grid').addEventListener('click', (e) => {
        const cover = e.target.closest('.cover');
        if (!cover || !matchMedia('(hover: none)').matches || cover.classList.contains('is-flipped')) return;
        e.preventDefault();
        document.querySelectorAll('.cover.is-flipped').forEach((c) => c.classList.remove('is-flipped'));
        cover.classList.add('is-flipped');
      });
    }

    // 툴바가 상단에 붙으면 경계선 표시
    const toolbar = $('.toolbar');
    const sentinel = document.createElement('div');
    toolbar.before(sentinel);
    new IntersectionObserver(([en]) => toolbar.classList.toggle('is-stuck', !en.isIntersecting)).observe(sentinel);
  }

  /* ---------- Init ---------- */
  async function init() {
    document.querySelectorAll('[data-owner-only]').forEach((el) => { el.hidden = !IS_OWNER; });
    bindEvents();
    try {
      const res = await fetch(DATA_SRC, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      if (VIEW==='cards') {
        try {
          const response=await fetch('./project-updates.json',{cache:'no-cache'});
          if(response.ok) {
            const updates=(await response.json()).items || {};
            for(const item of data.items || []) {
              const value=updates[item.id]?.updated_at;
              if(typeof value==='string' && Number.isFinite(Date.parse(value))) item.updated_at=value;
            }
          }
        } catch (_) {} // Keep the portal usable if date metadata is temporarily unavailable.
      }
      $('#loading').hidden = true;
      setCategories(Array.isArray(data.categories) && data.categories.length ? data.categories : DEFAULT_CATEGORIES);
      items = (data.items || []).filter((i) => i && i.title && (VIEW === 'cards' || (i.url && !isGitHub(i.url))));
      renderProfile(data.profile);
      const updated = items.map((i) => dateKST(VIEW==='cards' ? i.updated_at || i.date : i.date)).sort().pop();
      if (updated) $('#updated').textContent = `마지막 업데이트 ${updated.replaceAll('-', '.')}`;
    } catch (err) {
      $('#loading').hidden = true;
      $('#grid').innerHTML = `<p class="empty">${esc(DATA_SRC)}을 불러오지 못했어요. 로컬에서는 <code>python -m http.server</code>로 서버를 띄워 열어주세요.</p>`;
      console.error(err);
      return;
    }
    readHash();
    renderStats();
    update();
    loadAnalytics();
  }

  init();
})();
