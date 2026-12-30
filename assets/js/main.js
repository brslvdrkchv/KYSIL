/**
 * SNT IMENI O.A. KYSIL • MULTI-PAGE HIERARCHICAL CLIENT APPLICATION (V3.1)
 * National Medical University named after O.O. Bogomolets
 * Clean Folder URLs + Relative Root Resolution + Zero UI Audio
 */

const SITE_ROOT = document.documentElement.dataset.root || './';

function toRoot(relPath) {
  if (!relPath) return SITE_ROOT;
  if (/^(https?:|mailto:|tel:|#|data:|\/)/.test(relPath)) return relPath;
  return SITE_ROOT + relPath.replace(/^\.?\//, '');
}

const SV_SVG_PAUSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><line x1="9" y1="5" x2="9" y2="19"></line><line x1="15" y1="5" x2="15" y2="19"></line></svg>';
const SV_SVG_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="7 5 19 12 7 19 7 5"></polygon></svg>';

document.addEventListener('DOMContentLoaded', () => {
  initBackgroundCanvas();
  initNavigation();
  initGlobalDialogs();
  initGlobalSearch();
  initHeroSlider();
  initNewsViews();
  initCirclesCatalog();
  initSingleCirclePage();
  initScientificHubTools();
  initDualRegistrationPage();
  initDashboard();
});

/* ==========================================================================
   1. LEGACY CANVAS STUB (REPLACED BY SUMVIA ARCHITECTURAL MOTION ENGINE)
   ========================================================================== */
function initBackgroundCanvas() {
  // Intentionally disabled in Sumvia Neo-Swiss Editorial V6 to keep GPU frames dedicated
  // to scroll-driven parallax, curtain reveals, and kinetic typography.
}

/* ==========================================================================
   2. MULTI-PAGE NAVIGATION, DROPDOWNS & MOBILE ACCORDION DRAWER
   ========================================================================== */
function openMobileDrawer() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;
  drawer.classList.add('active');
  drawer.setAttribute('aria-hidden', 'false');
}

function closeMobileDrawer() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;
  drawer.classList.remove('active');
  drawer.setAttribute('aria-hidden', 'true');
}

window.openMobileDrawer = openMobileDrawer;
window.closeMobileDrawer = closeMobileDrawer;

function initNavigation() {
  const mobileToggle = document.getElementById('mobile-toggle');
  const drawerClose = document.getElementById('mobile-drawer-close');
  const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');

  if (mobileToggle) mobileToggle.addEventListener('click', openMobileDrawer);
  if (drawerClose) drawerClose.addEventListener('click', closeMobileDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeMobileDrawer);

  document.querySelectorAll('.mobile-sub-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.mobile-nav-group');
      if (!group) return;
      const isOpen = group.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileDrawer();
      document.querySelectorAll('.nav-item.dropdown-open').forEach((el) => el.classList.remove('dropdown-open'));
    }
  });
}

/* ==========================================================================
   3. NATIVE <DIALOG> MODALS & DUAL REGISTRATION QUICK MODALS
   ========================================================================== */
function initGlobalDialogs() {
  document.querySelectorAll('dialog.snt-dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => dlg.close());
    });
  });

  const quickActiveSelect = document.getElementById('modal-active-dept');
  if (quickActiveSelect && typeof SNT_DEPARTMENTS !== 'undefined') {
    quickActiveSelect.innerHTML = SNT_DEPARTMENTS.map(
      (d) => `<option value="${d.id}">${d.name}</option>`
    ).join('');
    quickActiveSelect.addEventListener('change', () => updateActiveRecipientBox('modal-active-recipient', quickActiveSelect.value));
    updateActiveRecipientBox('modal-active-recipient', quickActiveSelect.value);
  }

  const quickCircleSelect = document.getElementById('modal-circle-id');
  if (quickCircleSelect && typeof SNT_CIRCLES !== 'undefined') {
    quickCircleSelect.innerHTML = SNT_CIRCLES.map(
      (c) => `<option value="${c.id}">${c.name} (${c.unionName})</option>`
    ).join('');
    quickCircleSelect.addEventListener('change', () => updateCircleRecipientBox('modal-circle-recipient', quickCircleSelect.value));
    updateCircleRecipientBox('modal-circle-recipient', quickCircleSelect.value);
  }

  const modalActiveForm = document.getElementById('modal-active-form');
  if (modalActiveForm) {
    modalActiveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleActiveSubmission(modalActiveForm, 'modal-active-dept', 'modal-active-result');
    });
  }

  const modalCircleForm = document.getElementById('modal-circle-form');
  if (modalCircleForm) {
    modalCircleForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCircleSubmission(modalCircleForm, 'modal-circle-id', 'modal-circle-result');
    });
  }

  const partnerForm = document.getElementById('partner-inquiry-form');
  if (partnerForm) {
    partnerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      showToast('Запит на партнерство надіслано Відділу зовнішніх зв’язків Ради СНТ!');
      partnerForm.reset();
      const dlg = partnerForm.closest('dialog');
      if (dlg && dlg.open) dlg.close();
    });
  }
}

function openActiveJoinModal(deptId = 'cnkk') {
  const dlg = document.getElementById('dialog-join-active');
  if (!dlg) {
    window.location.href = toRoot(`join.html?mode=active&dept=${encodeURIComponent(deptId)}`);
    return;
  }
  const sel = document.getElementById('modal-active-dept');
  const res = document.getElementById('modal-active-result');
  if (res) res.innerHTML = '';
  if (sel && deptId) {
    sel.value = deptId;
    updateActiveRecipientBox('modal-active-recipient', sel.value);
  }
  closeMobileDrawer();
  dlg.showModal();
}

function openCircleJoinModal(circleId = 'surg-1') {
  const dlg = document.getElementById('dialog-join-circle');
  if (!dlg) {
    window.location.href = toRoot(`join.html?mode=circle&circle=${encodeURIComponent(circleId)}`);
    return;
  }
  const sel = document.getElementById('modal-circle-id');
  const res = document.getElementById('modal-circle-result');
  if (res) res.innerHTML = '';
  if (sel && circleId) {
    const byId = typeof SNT_CIRCLES !== 'undefined' && SNT_CIRCLES.find((c) => c.id === circleId);
    const byName = typeof SNT_CIRCLES !== 'undefined' && SNT_CIRCLES.find((c) => c.name.toLowerCase().includes(String(circleId).toLowerCase()));
    if (byId) sel.value = byId.id;
    else if (byName) sel.value = byName.id;
    updateCircleRecipientBox('modal-circle-recipient', sel.value);
  }
  closeMobileDrawer();
  dlg.showModal();
}

function openPartnerModal() {
  const dlg = document.getElementById('dialog-partner');
  if (dlg) {
    closeMobileDrawer();
    dlg.showModal();
  } else {
    window.location.href = toRoot('partnership.html#partner-form-section');
  }
}

window.openActiveJoinModal = openActiveJoinModal;
window.openCircleJoinModal = openCircleJoinModal;
window.openPartnerModal = openPartnerModal;
window.openCnkkModal = () => openActiveJoinModal('cnkk');
window.openCircleApply = (idOrName) => openCircleJoinModal(idOrName || 'surg-1');

/* ==========================================================================
   4. GLOBAL SMART SEARCH ACROSS ALL PAGES, 73+ CIRCLES & NEWS
   ========================================================================== */
function initGlobalSearch() {
  const trigger = document.getElementById('global-search-btn');
  const dlg = document.getElementById('dialog-search');
  const input = document.getElementById('global-search-input');
  const resultsBox = document.getElementById('global-search-results');

  if (!dlg || !input || !resultsBox) return;

  const openSearch = () => {
    closeMobileDrawer();
    if (!dlg.open) dlg.showModal();
    input.focus();
    renderResults(input.value);
  };

  if (trigger) trigger.addEventListener('click', openSearch);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });

  function renderResults(rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    const hits = [];

    if (typeof SNT_PAGES_INDEX !== 'undefined') {
      SNT_PAGES_INDEX.forEach((p) => {
        if (!q || p.title.toLowerCase().includes(q) || p.keywords.toLowerCase().includes(q) || p.section.toLowerCase().includes(q)) {
          hits.push({
            tag: `Сторінка • ${p.section}`,
            title: p.title,
            sub: '/' + p.url,
            url: toRoot(p.url)
          });
        }
      });
    }

    if (q && typeof SNT_NEWS !== 'undefined') {
      SNT_NEWS.forEach((n) => {
        if (n.title.toLowerCase().includes(q) || n.lead.toLowerCase().includes(q) || n.categoryLabel.toLowerCase().includes(q)) {
          hits.push({
            tag: `Новина • ${n.date}`,
            title: n.title,
            sub: n.categoryLabel,
            url: toRoot(`news-article.html?id=${encodeURIComponent(n.id)}`)
          });
        }
      });
    }

    if (typeof SNT_CIRCLES !== 'undefined') {
      SNT_CIRCLES.forEach((c) => {
        const hay = `${c.name} ${c.unionName} ${c.head} ${c.supervisor} ${c.elder}`.toLowerCase();
        if (q && hay.includes(q)) {
          hits.push({
            tag: `Гурток • ${c.unionName}`,
            title: c.name,
            sub: `Староста: ${c.elder} • База: ${c.base}`,
            url: toRoot(`circle.html?id=${encodeURIComponent(c.id)}`)
          });
        }
      });
    }

    const visible = hits.slice(0, 14);
    if (!visible.length) {
      resultsBox.innerHTML = `<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-family: var(--font-mono); font-size: 0.82rem;">За запитом нічого не знайдено. Спробуйте назву кафедри, прізвище або інструмент (Scopus, IMRAD, AYMSConf).</div>`;
      return;
    }

    resultsBox.innerHTML = visible.map((h) => `
      <a href="${h.url}" class="search-hit-item">
        <div>
          <span class="search-hit-tag">${h.tag}</span>
          <div style="font-weight: 700; font-size: 0.92rem; margin-top: 0.15rem;">${h.title}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.1rem;">${h.sub}</div>
        </div>
        <span style="color: var(--accent-cyan-light); font-family: var(--font-mono);">→</span>
      </a>
    `).join('');
  }

  input.addEventListener('input', () => renderResults(input.value));
}

/* ==========================================================================
   5. FRONT PAGE HERO CAROUSEL (HEAVY CADENCE + ACCESSIBLE PAUSE CONTROL)
   ========================================================================== */
function initHeroSlider() {
  const slides = document.querySelectorAll('.slide-item');
  const dots = document.querySelectorAll('.slider-dot');
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');
  const pauseBtn = document.getElementById('slider-pause');
  const heroSection = document.querySelector('.hero-slider-section');

  if (!slides.length) return;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer = null;
  let isUserPaused = reduced;
  let isHoverPaused = false;

  function updatePauseBtn() {
    if (!pauseBtn) return;
    pauseBtn.innerHTML = isUserPaused ? SV_SVG_PLAY : SV_SVG_PAUSE;
    pauseBtn.setAttribute('aria-label', isUserPaused ? 'Відновити автозміну слайдів' : 'Призупинити автозміну слайдів');
    pauseBtn.title = isUserPaused ? 'Відтворити' : 'Пауза';
  }

  function showSlide(idx) {
    current = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function startTimer() {
    clearInterval(timer);
    if (isUserPaused || isHoverPaused) return;
    timer = setInterval(() => showSlide(current + 1), 9000);
  }

  if (prevBtn) prevBtn.addEventListener('click', () => { showSlide(current - 1); startTimer(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { showSlide(current + 1); startTimer(); });
  dots.forEach((dot, idx) => dot.addEventListener('click', () => { showSlide(idx); startTimer(); }));

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      isUserPaused = !isUserPaused;
      updatePauseBtn();
      if (isUserPaused) clearInterval(timer);
      else startTimer();
    });
  }

  if (heroSection) {
    heroSection.addEventListener('mouseenter', () => { isHoverPaused = true; clearInterval(timer); });
    heroSection.addEventListener('mouseleave', () => { isHoverPaused = false; startTimer(); });
  }

  updatePauseBtn();
  onSumviaPageReady(() => startTimer());
}

/* ==========================================================================
   6. NMU-STYLE PHOTO NEWS FEED & FULL ARTICLE READER
   ========================================================================== */
function renderNewsCardHtml(item) {
  return `
    <a href="${toRoot('news-article.html?id=' + encodeURIComponent(item.id))}" class="nmu-news-card">
      <div class="nmu-news-thumb">
        <img src="${toRoot(item.image)}" alt="${escHtml(item.title)}" loading="lazy">
        <div class="nmu-news-badges">
          <span class="nmu-news-cat">${escHtml(item.categoryLabel)}</span>
          <span class="nmu-news-date">${escHtml(item.date)}</span>
        </div>
      </div>
      <div class="nmu-news-body">
        <h3 class="nmu-news-title">${escHtml(item.title)}</h3>
        <p class="nmu-news-lead">${escHtml(item.lead)}</p>
        <span class="nmu-news-more">Читати повністю →</span>
      </div>
    </a>
  `;
}

function initNewsViews() {
  if (typeof SNT_NEWS === 'undefined') return;

  // 1. Front page 6-card NMU news grid
  const homeGrid = document.getElementById('home-news-grid');
  if (homeGrid) {
    homeGrid.innerHTML = SNT_NEWS.slice(0, 6).map(renderNewsCardHtml).join('');
  }

  // 2. Full News Archive page (/news/)
  const archiveGrid = document.getElementById('archive-news-grid');
  if (archiveGrid) {
    const filterBtns = document.querySelectorAll('[data-news-cat]');
    const searchInput = document.getElementById('news-search-input');
    const params = new URLSearchParams(window.location.search);
    let activeCat = params.get('cat') || 'all';

    function updateArchive() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filtered = SNT_NEWS.filter((n) => {
        const catOk = activeCat === 'all' || n.category === activeCat;
        const qOk = !q || n.title.toLowerCase().includes(q) || n.lead.toLowerCase().includes(q);
        return catOk && qOk;
      });
      archiveGrid.innerHTML = filtered.length
        ? filtered.map(renderNewsCardHtml).join('')
        : `<div style="grid-column: 1 / -1; padding: 2.5rem; text-align: center; color: var(--text-muted);">За обраним фільтром новин не знайдено.</div>`;
    }

    filterBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.newsCat === activeCat);
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.newsCat;
        filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
        updateArchive();
      });
    });

    if (searchInput) searchInput.addEventListener('input', updateArchive);
    updateArchive();
  }

  // 3. Individual News Article page (/news/article/?id=...)
  const articleRoot = document.getElementById('news-article-root');
  if (articleRoot) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const article = SNT_NEWS.find((n) => n.id === id) || SNT_NEWS[0];

    document.title = `${article.title} | СНТ імені О.А. Киселя НМУ`;
    const bcCurrent = document.getElementById('article-breadcrumb-current');
    if (bcCurrent) bcCurrent.textContent = article.categoryLabel;

    const hydratedContent = (article.contentHtml || '').replaceAll('{{ROOT}}', SITE_ROOT);

    articleRoot.innerHTML = `
      <div class="article-layout">
        <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1rem;">
          <span class="badge-label">${article.categoryLabel}</span>
          <span style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-muted);">${article.date}</span>
        </div>
        <h1 class="page-hero-title" style="margin-bottom: 1.5rem;">${article.title}</h1>
        <div class="article-cover">
          <img src="${toRoot(article.image)}" alt="${article.title}">
        </div>
        <div class="article-prose">
          <p style="font-size: 1.08rem; color: var(--text-primary); font-weight: 600;">${article.lead}</p>
          ${hydratedContent}
          <div style="margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
            <a href="${toRoot(article.ctaUrl || 'events.html')}" class="btn-hero-main">${escHtml(article.ctaText || 'Перейти до розділу')}</a>
            <a href="${toRoot('news.html')}" class="btn-hero-secondary">Усі новини СНТ</a>
          </div>
        </div>
      </div>
    `;

    const relatedGrid = document.getElementById('related-news-grid');
    if (relatedGrid) {
      const related = SNT_NEWS.filter((n) => n.id !== article.id).slice(0, 3);
      relatedGrid.innerHTML = related.map(renderNewsCardHtml).join('');
    }
  }
}

/* ==========================================================================
   7. CIRCLES CATALOG (/circles/) & INDIVIDUAL CIRCLE PAGE (/circles/department/)
   ========================================================================== */
function initCirclesCatalog() {
  const grid = document.getElementById('circles-grid');
  if (!grid || typeof SNT_CIRCLES === 'undefined') return;

  const searchInput = document.getElementById('circle-search');
  const unionBtns = document.querySelectorAll('.filter-union-btn');
  const levelSelect = document.getElementById('filter-level');
  const typeSelect = document.getElementById('filter-type');
  const countEl = document.getElementById('circles-count');

  const params = new URLSearchParams(window.location.search);
  let activeUnion = params.get('union') || 'all';
  if (params.get('q') && searchInput) {
    searchInput.value = params.get('q');
  }

  function syncUnionButtons() {
    unionBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === activeUnion);
    });
  }

  function renderCatalog() {
    const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
    const lvl = levelSelect ? levelSelect.value : 'all';
    const typ = typeSelect ? typeSelect.value : 'all';

    const filtered = SNT_CIRCLES.filter((c) => {
      const uOk = activeUnion === 'all' || c.unionId === activeUnion;
      const tOk = typ === 'all' || c.type === typ;
      const lOk =
        lvl === 'all' ||
        (lvl === 'start' && c.level.includes('1–3')) ||
        (lvl === 'clinical' && c.level.includes('4–6'));
      const qOk =
        !q ||
        `${c.name} ${c.unionName} ${c.head} ${c.supervisor} ${c.elder}`
          .toLowerCase()
          .includes(q);
      return uOk && tOk && lOk && qOk;
    });

    if (countEl) {
      countEl.textContent = `Знайдено: ${filtered.length} із ${SNT_CIRCLES.length} кафедр та наукових осередків`;
    }

    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column: 1 / -1; padding: 3rem; text-align: center; background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-subtle); color: var(--text-muted);">За вашим запитом гуртків не знайдено. Спробуйте скинути фільтри.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((c) => {
        const detailHref = toRoot(`circle.html?id=${encodeURIComponent(c.id)}`);
        return `
      <article class="circle-card">
        <div>
          <div class="circle-card-top">
            <span class="circle-cat-badge">${c.unionName}</span>
            <span class="circle-level-badge">${c.type} • ${c.level.includes('1–3') ? '1–3 курси' : '4–6 курси'}</span>
          </div>
          <h3 class="circle-title" style="margin: 0.7rem 0 0.45rem;">
            <a href="${detailHref}">${c.name}</a>
          </h3>
          <div class="circle-people-box" style="margin: 0.75rem 0;">
            <div><strong style="color: var(--text-primary);">Завідувач кафедри:</strong> ${c.head || '—'}</div>
            <div><strong style="color: var(--text-primary);">Науковий керівник:</strong> ${c.supervisor || '—'}</div>
            <div><strong style="color: var(--text-primary);">Староста СНГ:</strong> ${c.elder}</div>
          </div>
          <p class="circle-desc">${c.description}</p>
        </div>
        <div class="circle-footer">
          <a href="${detailHref}" class="btn-circle-detail">
            Детальніше про гурток →
          </a>
          <button type="button" class="btn-circle-quick" onclick="openCircleJoinModal('${c.id}')">
            Запис у СНГ
          </button>
        </div>
      </article>
    `;
      })
      .join('');
  }

  unionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeUnion = btn.dataset.filter;
      syncUnionButtons();
      const url = new URL(window.location.href);
      if (activeUnion === 'all') url.searchParams.delete('union');
      else url.searchParams.set('union', activeUnion);
      window.history.replaceState({}, '', url);
      renderCatalog();
    });
  });

  if (searchInput) searchInput.addEventListener('input', renderCatalog);
  if (levelSelect) levelSelect.addEventListener('change', renderCatalog);
  if (typeSelect) typeSelect.addEventListener('change', renderCatalog);

  syncUnionButtons();
  renderCatalog();
}

function initSingleCirclePage() {
  const root = document.getElementById('circle-profile-root');
  if (!root || typeof SNT_CIRCLES === 'undefined') return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const circle = SNT_CIRCLES.find((c) => c.id === id) || SNT_CIRCLES[0];

  document.title = `${circle.name} | Картка СНГ НМУ`;
  const unionHref = toRoot(`circles.html?union=${encodeURIComponent(circle.unionId || circle.union || 'all')}`);
  const bcUnion = document.getElementById('circle-bc-union');
  const bcName = document.getElementById('circle-bc-name');
  if (bcUnion) {
    bcUnion.textContent = circle.unionName;
    bcUnion.href = unionHref;
  }
  if (bcName) bcName.textContent = circle.name;

  const tngList = (circle.tngGroups && circle.tngGroups.length)
    ? circle.tngGroups
    : ['Тематична група клінічних розборів та підготовки Case Reports', 'Дослідницька група підготовки робіт на AYMSConf'];

  root.innerHTML = `
    <div style="margin-bottom: 2rem;">
      <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.75rem;">
        <span class="badge-label">${circle.unionName}</span>
        <span class="badge-label gold">${circle.type} • ${circle.level}</span>
      </div>
      <h1 class="page-hero-title">${circle.name}</h1>
      <p class="page-hero-desc">${circle.description}</p>
      <div style="display: flex; gap: 0.9rem; flex-wrap: wrap; margin-top: 1.4rem;">
        <button type="button" class="btn-hero-main" onclick="openCircleJoinModal('${circle.id}')">
          Подати заявку старості цього гуртка
        </button>
        <a href="${unionHref}" class="btn-hero-secondary">
          До всіх кафедр Спілки
        </a>
      </div>
    </div>

    <div class="circle-blocks-grid">
      <!-- Паспорт гуртка та контактні особи -->
      <div class="circle-block-card">
        <h2 class="font-druk" style="font-size: 1.08rem;">КЕРІВНИЦТВО ТА КОНТАКТИ КАФЕДРИ</h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.92rem; color: var(--text-secondary);">
          <div><strong style="color: var(--text-primary);">Завідувач кафедри:</strong><br>${circle.head || '—'}</div>
          <div><strong style="color: var(--text-primary);">Науковий керівник СНГ:</strong><br>${circle.supervisor || '—'}</div>
          <div><strong style="color: var(--text-primary);">Чинний староста гуртка:</strong><br><span style="color: var(--accent-blue); font-weight: 700;">${circle.elder}</span></div>
        </div>
        <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; margin-top: 0.5rem;">
          <a href="${circle.elderTelegram || 'https://t.me/GurtkyNMU'}" target="_blank" rel="noopener" class="btn-doc-download">
            💬 Telegram старости ↗
          </a>
          <a href="${circle.telegramChat || 'https://t.me/GurtkyNMU'}" target="_blank" rel="noopener" class="btn-doc-download">
            📢 Локальний чат гуртка ↗
          </a>
        </div>
      </div>

      <!-- Календарний план засідань на семестр -->
      <div class="circle-block-card">
        <h2 class="font-druk" style="font-size: 1.08rem;">ГРАФІК ТА МЕТОДОЛОГІЧНІ ЗАСІДАННЯ</h2>
        <p style="font-size: 0.9rem; color: var(--text-secondary);">
          <strong style="color: var(--text-primary);">Регулярність та формат:</strong> ${circle.schedule} (очний або змішаний формат).
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.85rem;">
          <div style="padding: 0.7rem 0.9rem; background: var(--accent-blue-soft); border-left: 3px solid var(--accent-blue); border-radius: 6px;">
            <strong>Засідання 1 (Методологічний блок):</strong> Дизайн дослідження на кафедрі, стандарт IMRAD та академічна доброчесність.
          </div>
          <div style="padding: 0.7rem 0.9rem; background: rgba(37,99,235,0.08); border-left: 3px solid var(--accent-blue-light); border-radius: 6px;">
            <strong>Засідання 2 (Клінічний розбір):</strong> Демонстрація профільного пацієнта у відділенні та протоколи доказового лікування.
          </div>
          <div style="padding: 0.7rem 0.9rem; background: rgba(16,185,129,0.08); border-left: 3px solid var(--accent-emerald); border-radius: 6px;">
            <strong>Засідання 3 (Практикум та біостатистика):</strong> Первинна обробка клінічних вибірок та підготовка тез до AYMSConf / CASE.
          </div>
        </div>
        <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; margin-top: 0.4rem;">
          <button type="button" class="btn-doc-download" onclick="downloadCircleIcs('${circle.id}')">
            📅 Додати графік у календар (.ics)
          </button>
          <a href="https://t.me/sntnmu" target="_blank" rel="noopener" class="btn-doc-download">
            🔔 Бот-нагадування
          </a>
        </div>
      </div>

      <!-- Тематичні наукові групи (ТНГ) та відкриті дослідження -->
      <div class="circle-block-card">
        <h2 class="font-druk" style="font-size: 1.08rem;">ТЕМАТИЧНІ НАУКОВІ ГРУПИ (ТНГ)</h2>
        <p style="font-size: 0.88rem; color: var(--text-muted);">
          При кафедрі діють спеціалізовані підгрупи для набору клінічного матеріалу та написання спільних публікацій:
        </p>
        <ul style="padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.55rem; color: var(--text-secondary); font-size: 0.9rem;">
          ${tngList.map((g) => `<li><strong style="color: var(--text-primary);">${g}</strong> — відкритий набір студентів-співдослідників.</li>`).join('')}
        </ul>
      </div>

      <!-- БЛОК 4: Вимоги для набуття членства та сертифікації -->
      <div class="circle-block-card" style="border-color: rgba(16, 185, 129, 0.4);">
        <span class="badge-label emerald">БЛОК 4 • ЧЛЕНСТВО ТА СЕРТИФІКАЦІЯ</span>
        <h2 class="font-druk" style="font-size: 1.08rem;">АЛГОРИТМ ОТРИМАННЯ СТАТУСУ ЧЛЕНА СНТ</h2>
        <div class="cnkk-features" style="margin: 0.4rem 0;">
          <div class="cnkk-feat-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Відвідування щонайменше <strong>2 засідань гуртка на семестр</strong> (фіксується чек-іном старости) або 6 місяців активної наукової роботи.</span>
          </div>
          <div class="cnkk-feat-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Підготовка усної доповіді, клінічного кейсу або тез у співавторстві з викладачем кафедри.</span>
          </div>
          <div class="cnkk-feat-item">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>Допуск до нічних чергувань та стажувань за погодженням наукового керівника.</span>
          </div>
        </div>
        <button type="button" class="btn-submit-form" onclick="openCircleJoinModal('${circle.id}')">
          ПОДАТИ ЗАЯВКУ НА ВСТУП ДО ГУРТКА (СТАРОСТІ)
        </button>
      </div>
    </div>
  `;
}

function downloadCircleIcs(circleId) {
  if (typeof SNT_CIRCLES === 'undefined') return;
  const c = SNT_CIRCLES.find((x) => x.id === circleId) || SNT_CIRCLES[0];
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SNT Kysil NMU//Academic Schedule//UK',
    'BEGIN:VEVENT',
    `SUMMARY:Засідання СНГ: ${c.name}`,
    `LOCATION:${c.base}`,
    `DESCRIPTION:Графік: ${c.schedule}. Староста: ${c.elder}. Науковий керівник: ${c.supervisor}`,
    'DTSTART:20261224T150000Z',
    'DTEND:20261224T163000Z',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `snt-${c.id}.ics`;
  link.click();
  showToast('Файл календаря (.ics) завантажено для Google / Apple Calendar!');
}
window.downloadCircleIcs = downloadCircleIcs;

/* ==========================================================================
   8. DUAL REGISTRATION ROUTING ENGINE (/join/ + Live Modals)
      1) Реєстрація в Актив СНТ -> Керівнику обраного відділу СНТ
      2) Реєстрація в Науковий гурток -> Старості обраного СНГ
   ========================================================================== */
function updateActiveRecipientBox(boxId, deptId) {
  const box = document.getElementById(boxId);
  if (!box || typeof SNT_DEPARTMENTS === 'undefined') return;
  const dept = SNT_DEPARTMENTS.find((d) => d.id === deptId) || SNT_DEPARTMENTS[0];

  box.innerHTML = `
    <span class="routing-recipient-kicker">✓ ПРЯМА МАРШРУТИЗАЦІЯ • ОТРИМУВАЧ ЗАЯВКИ (ГОЛОВА ВІДДІЛУ СНТ):</span>
    <div class="routing-recipient-name">${dept.headPerson} — ${dept.headName}</div>
    <div class="routing-recipient-meta">
      <strong>Відділ:</strong> ${dept.name}<br>
      <strong>Канал доставки:</strong> Реєстр керівника відділу + Telegram <a href="${dept.headTelegram}" target="_blank" rel="noopener" style="color: var(--accent-cyan-light);">${dept.headHandle}</a> • ${dept.headEmail}
    </div>
  `;
}

function updateCircleRecipientBox(boxId, circleId) {
  const box = document.getElementById(boxId);
  if (!box || typeof SNT_CIRCLES === 'undefined') return;
  const circle = SNT_CIRCLES.find((c) => c.id === circleId) || SNT_CIRCLES[0];

  box.innerHTML = `
    <span class="routing-recipient-kicker">✓ ПРЯМА МАРШРУТИЗАЦІЯ • ОТРИМУВАЧ ЗАЯВКИ (СТАРОСТА ГУРТКА):</span>
    <div class="routing-recipient-name">${circle.elder} — Староста СНГ кафедри</div>
    <div class="routing-recipient-meta">
      <strong>Кафедра:</strong> ${circle.name} (${circle.unionName})<br>
      <strong>Науковий керівник:</strong> ${circle.supervisor} • <strong>База:</strong> ${circle.base}<br>
      <strong>Канал доставки:</strong> Особистий кабінет старости СНГ + <a href="${circle.elderTelegram}" target="_blank" rel="noopener" style="color: var(--accent-cyan-light);">прямий контакт у Telegram ↗</a>
    </div>
  `;
}

function saveApplicationRecord(storageKey, record, webhookUrl) {
  try {
    const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
    existing.unshift(record);
    localStorage.setItem(storageKey, JSON.stringify(existing.slice(0, 50)));
  } catch (_) {}

  if (webhookUrl) {
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    }).catch(() => {});
  }
}

function handleActiveSubmission(formEl, selectId, resultBoxId) {
  const fd = new FormData(formEl);
  const deptId = document.getElementById(selectId)?.value || 'cnkk';
  const dept = SNT_DEPARTMENTS.find((d) => d.id === deptId) || SNT_DEPARTMENTS[0];

  const record = {
    type: 'ACTIVE_DEPARTMENT',
    timestamp: new Date().toLocaleString('uk-UA'),
    studentName: fd.get('fullName') || '',
    courseFaculty: fd.get('courseFaculty') || '',
    telegram: fd.get('telegram') || '',
    email: fd.get('email') || '',
    departmentId: dept.id,
    departmentName: dept.name,
    recipientHead: `${dept.headPerson} (${dept.headName})`,
    motivation: fd.get('motivation') || ''
  };

  saveApplicationRecord(
    'snt_active_applications',
    record,
    typeof SNT_ROUTING_WEBHOOKS !== 'undefined' ? SNT_ROUTING_WEBHOOKS.activeDepartmentWebhookUrl : ''
  );

  // Send real public application directly to Neon PostgreSQL via Render API (no account needed!)
  fetch(`${SNT_API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'active',
      target_id: dept.id,
      target_name: dept.name,
      recipient_name: `${dept.headPerson} (${dept.headName})`,
      student_name: record.studentName,
      course_faculty: record.courseFaculty,
      telegram: record.telegram,
      email: record.email,
      motivation: record.motivation
    })
  }).catch(() => {});

  const resBox = document.getElementById(resultBoxId);
  if (resBox) {
    resBox.innerHTML = `
      <div style="margin-top: 1.1rem; padding: 1.2rem; border-radius: var(--radius-md); background: var(--accent-emerald-soft); border: 1px solid #a7f3d0; font-size: 0.88rem;">
        <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.35rem;">✓ Заявку збережено в базі СНТ та маршрутизовано керівнику відділу!</strong>
        Отримувач: <strong>${dept.headPerson}</strong> (${dept.name}). Реєстрація або вхід у кабінет не потрібні — з вами зв’яжуться у Telegram.
        <div style="margin-top: 0.75rem;">
          <a href="${dept.headTelegram}" target="_blank" rel="noopener" class="btn-doc-download" style="display: inline-flex;">
            Відкрити Telegram відділу (${dept.headHandle}) ↗
          </a>
        </div>
      </div>
    `;
  }
  formEl.reset();
  showToast(`Заявку направлено керівнику відділу: ${dept.headPerson}`);
}

function handleCircleSubmission(formEl, selectId, resultBoxId) {
  const fd = new FormData(formEl);
  const circleId = document.getElementById(selectId)?.value || 'surg-1';
  const circle = SNT_CIRCLES.find((c) => c.id === circleId) || SNT_CIRCLES[0];

  const record = {
    type: 'CIRCLE_ELDER',
    timestamp: new Date().toLocaleString('uk-UA'),
    studentName: fd.get('fullName') || '',
    courseFaculty: fd.get('courseFaculty') || '',
    telegram: fd.get('telegram') || '',
    email: fd.get('email') || '',
    circleId: circle.id,
    circleName: circle.name,
    unionName: circle.unionName,
    recipientElder: circle.elder,
    motivation: fd.get('motivation') || ''
  };

  saveApplicationRecord(
    'snt_circle_applications',
    record,
    typeof SNT_ROUTING_WEBHOOKS !== 'undefined' ? SNT_ROUTING_WEBHOOKS.circleElderWebhookUrl : ''
  );

  // Send real public application directly to Neon PostgreSQL via Render API (no account needed!)
  fetch(`${SNT_API_BASE}/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'circle',
      target_id: circle.id,
      target_name: circle.name,
      recipient_name: circle.elder,
      student_name: record.studentName,
      course_faculty: record.courseFaculty,
      telegram: record.telegram,
      email: record.email,
      motivation: record.motivation
    })
  }).catch(() => {});

  const resBox = document.getElementById(resultBoxId);
  if (resBox) {
    resBox.innerHTML = `
      <div style="margin-top: 1.1rem; padding: 1.2rem; border-radius: var(--radius-md); background: var(--accent-emerald-soft); border: 1px solid #a7f3d0; font-size: 0.88rem;">
        <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.35rem;">✓ Заявку збережено в базі СНТ та направлено старості гуртка!</strong>
        Отримувач: <strong>${circle.elder}</strong> (${circle.name}). Реєстрація в особистому кабінеті не потрібна — староста зв’яжеться з вами у Telegram.
        <div style="margin-top: 0.75rem; display: flex; gap: 0.6rem; flex-wrap: wrap;">
          <a href="${circle.elderTelegram}" target="_blank" rel="noopener" class="btn-doc-download">
            Telegram гуртків СНТ ↗
          </a>
        </div>
      </div>
    `;
  }
  formEl.reset();
  showToast(`Заявку передано старості гуртка: ${circle.elder}`);
}

function initDualRegistrationPage() {
  const pageRoot = document.getElementById('join-page-root');
  if (!pageRoot) return;

  const tabBtns = document.querySelectorAll('[data-join-mode]');
  const paneActive = document.getElementById('join-pane-active');
  const paneCircle = document.getElementById('join-pane-circle');

  const deptSelect = document.getElementById('page-active-dept');
  const unionFilter = document.getElementById('page-circle-union');
  const circleSelect = document.getElementById('page-circle-id');

  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode') === 'circle' ? 'circle' : 'active';
  const initialDept = params.get('dept') || 'cnkk';
  const initialCircle = params.get('circle') || 'surg-1';

  function switchMode(mode) {
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.joinMode === mode));
    if (paneActive) paneActive.style.display = mode === 'active' ? 'block' : 'none';
    if (paneCircle) paneCircle.style.display = mode === 'circle' ? 'block' : 'none';
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.joinMode));
  });

  if (deptSelect && typeof SNT_DEPARTMENTS !== 'undefined') {
    deptSelect.innerHTML = SNT_DEPARTMENTS.map((d) => `<option value="${d.id}">${d.name}</option>`).join('');
    if (SNT_DEPARTMENTS.some((d) => d.id === initialDept)) deptSelect.value = initialDept;
    deptSelect.addEventListener('change', () => updateActiveRecipientBox('page-active-recipient', deptSelect.value));
    updateActiveRecipientBox('page-active-recipient', deptSelect.value);
  }

  function populateCirclesByUnion(uId, preferredCircleId) {
    if (!circleSelect || typeof SNT_CIRCLES === 'undefined') return;
    const list = uId === 'all' ? SNT_CIRCLES : SNT_CIRCLES.filter((c) => c.unionId === uId);
    circleSelect.innerHTML = list.map((c) => `<option value="${c.id}">${c.name} — Староста: ${c.elder}</option>`).join('');
    if (preferredCircleId && list.some((c) => c.id === preferredCircleId)) {
      circleSelect.value = preferredCircleId;
    }
    updateCircleRecipientBox('page-circle-recipient', circleSelect.value);
  }

  if (unionFilter && circleSelect && typeof SNT_UNIONS !== 'undefined') {
    unionFilter.innerHTML = `<option value="all">Усі 8 Галузевих Спілок (73+ кафедри)</option>` +
      SNT_UNIONS.map((u) => `<option value="${u.id}">${u.name}</option>`).join('');
    unionFilter.addEventListener('change', () => populateCirclesByUnion(unionFilter.value, null));
    circleSelect.addEventListener('change', () => updateCircleRecipientBox('page-circle-recipient', circleSelect.value));
    populateCirclesByUnion('all', initialCircle);
  }

  const pageActiveForm = document.getElementById('page-active-form');
  if (pageActiveForm) {
    pageActiveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleActiveSubmission(pageActiveForm, 'page-active-dept', 'page-active-result');
    });
  }

  const pageCircleForm = document.getElementById('page-circle-form');
  if (pageCircleForm) {
    pageCircleForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleCircleSubmission(pageCircleForm, 'page-circle-id', 'page-circle-result');
    });
  }

  switchMode(initialMode);
}

/* ==========================================================================
   9. SCIENTIFIC HUB INTERACTIVE TOOLS (/hub/...)
   ========================================================================== */
function initScientificHubTools() {
  document.querySelectorAll('.imrad-header').forEach((hdr) => {
    hdr.addEventListener('click', () => {
      const item = hdr.closest('.imrad-item');
      if (item) item.classList.toggle('open');
    });
  });

  const popInput = document.getElementById('calc-pop');
  const confSelect = document.getElementById('calc-conf');
  const errInput = document.getElementById('calc-error');
  const resEl = document.getElementById('calc-result');

  if (popInput && confSelect && errInput && resEl) {
    const compute = () => {
      const N = Math.max(0, parseFloat(popInput.value) || 0);
      const Z = parseFloat(confSelect.value) || 1.96;
      const e = Math.max(0.005, (parseFloat(errInput.value) || 5) / 100);
      const p = 0.5;
      const n0 = (Z * Z * p * (1 - p)) / (e * e);
      const n = N > 0 ? n0 / (1 + (n0 - 1) / N) : n0;
      resEl.textContent = Math.ceil(n);
    };
    popInput.addEventListener('input', compute);
    confSelect.addEventListener('change', compute);
    errInput.addEventListener('input', compute);
    compute();
  }

  const statType = document.getElementById('wizard-data-type');
  const statGroups = document.getElementById('wizard-groups');
  const statPaired = document.getElementById('wizard-paired');
  const statOut = document.getElementById('wizard-recommendation');

  if (statType && statGroups && statPaired && statOut) {
    const updateWizard = () => {
      const t = statType.value;
      const g = statGroups.value;
      const p = statPaired.value;
      let title = '';
      let desc = '';

      if (t === 'categorical') {
        title = p === 'paired' ? 'Критерій Мак-Немара (McNemar Test)' : 'Критерій Хі-квадрат (χ²) Пірсона / Точний критерій Фішера';
        desc = 'Використовується для якісних (номінальних) ознак та таблиць спряженості. Якщо очікувана частота хоча б в одній клітинці < 5 — обирайте точний тест Фішера.';
      } else if (t === 'parametric') {
        if (g === '2') {
          title = p === 'paired' ? 'Парний t-критерій Стьюдента (Paired t-test)' : 't-критерій Стьюдента для незалежних вибірок';
          desc = 'Попередньо підтвердіть нормальність розподілу критерієм Шапіро-Вілка (p > 0.05) та рівність дисперсій тестом Левена. Подавайте дані як M ± SD.';
        } else {
          title = p === 'paired' ? 'Дисперсійний аналіз повторних вимірювань (Repeated Measures ANOVA)' : 'Однофакторний дисперсійний аналіз (One-Way ANOVA + post-hoc Tukey)';
          desc = 'Для порівняння 3 і більше груп із нормальним розподілом кількісного показника.';
        }
      } else {
        if (g === '2') {
          title = p === 'paired' ? 'Т-критерій Вілкоксона (Wilcoxon Signed-Rank)' : 'U-критерій Манна-Уїтні (Mann-Whitney U-test)';
          desc = 'Непараметричний стандарт при відхиленні від нормального розподілу (Шапіро-Вілк p < 0.05) або малих вибірках. Подавайте дані як Me [Q1; Q3].';
        } else {
          title = p === 'paired' ? 'Критерій Фрідмана (Friedman Test)' : 'Н-критерій Краскела-Уолліса (Kruskal-Wallis + post-hoc Dunn)';
          desc = 'Непараметричний аналог ANOVA для 3+ груп без вимоги нормальності розподілу.';
        }
      }
      statOut.innerHTML = `<div style="font-family: var(--font-druk); font-size: 0.95rem; color: var(--accent-cyan-light); margin-bottom: 0.4rem;">${title}</div><p style="font-size: 0.88rem; color: var(--text-secondary);">${desc}</p>`;
    };
    statType.addEventListener('change', updateWizard);
    statGroups.addEventListener('change', updateWizard);
    statPaired.addEventListener('change', updateWizard);
    updateWizard();
  }

  const meshTerm1 = document.getElementById('mesh-term-1');
  const meshOp = document.getElementById('mesh-operator');
  const meshTerm2 = document.getElementById('mesh-term-2');
  const meshDesign = document.getElementById('mesh-design');
  const meshOut = document.getElementById('mesh-query-output');

  if (meshTerm1 && meshOp && meshTerm2 && meshDesign && meshOut) {
    const buildQuery = () => {
      const t1 = (meshTerm1.value || 'Myocardial Infarction').trim();
      const op = meshOp.value;
      const t2 = (meshTerm2.value || 'Percutaneous Coronary Intervention').trim();
      const d = meshDesign.value;
      let q = `("${t1}"[MeSH Terms] OR "${t1}"[Title/Abstract]) ${op} ("${t2}"[MeSH Terms] OR "${t2}"[Title/Abstract])`;
      if (d !== 'all') q += ` AND (${d}[Publication Type])`;
      meshOut.value = q;
    };
    [meshTerm1, meshOp, meshTerm2, meshDesign].forEach((el) => el.addEventListener('input', buildQuery));
    meshOp.addEventListener('change', buildQuery);
    meshDesign.addEventListener('change', buildQuery);
    buildQuery();
  }

  const guideFilterBtns = document.querySelectorAll('[data-guide-cat]');
  const guideCards = document.querySelectorAll('[data-guide-item]');
  if (guideFilterBtns.length && guideCards.length) {
    guideFilterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.guideCat;
        guideFilterBtns.forEach((b) => b.classList.toggle('active', b === btn));
        guideCards.forEach((card) => {
          card.style.display = cat === 'all' || card.dataset.guideItem === cat ? 'flex' : 'none';
        });
      });
    });
  }
}

/* ==========================================================================
   10. INDIVIDUAL ROLE-BASED PERSONAL CABINETS (LIVE RENDER API + NEON + B2)
   ========================================================================== */
const SNT_API_BASE = window.SNT_API_BASE || 'https://kysil-snt-api.onrender.com/api';
const SNT_TOKEN_KEY = 'snt_jwt_token';

const ROLE_LABELS = {
  student: 'Дійсний член СНТ',
  elder: 'Староста гуртка',
  curator: 'Куратор Спілки',
  admin: 'Рада СНТ (Адмін)'
};

let currentCabinetUser = null;
let cachedAdminUsers = [];
let cachedAdminCircles = [];
let cachedAdminOfficials = [];
let cachedAdminNews = [];

const OFFICIAL_CAT_UK = {
  leadership: 'Рада СНТ (Керівництво)',
  department: 'Голова відділу СНТ',
  curator: 'Куратор Спілки',
  other: 'Інша посадова особа'
};

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getAuthToken() {
  try { return localStorage.getItem(SNT_TOKEN_KEY) || ''; } catch (_) { return ''; }
}

function setAuthToken(tok) {
  try {
    if (tok) localStorage.setItem(SNT_TOKEN_KEY, tok);
    else localStorage.removeItem(SNT_TOKEN_KEY);
  } catch (_) {}
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = Object.assign({}, options.headers || {});
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${SNT_API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    setAuthToken('');
    showLoginGate();
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!res.ok) {
    throw new Error((data && data.detail) ? data.detail : `Помилка сервера (${res.status})`);
  }
  return data;
}

function showLoginGate() {
  currentCabinetUser = null;
  const gate = document.getElementById('cabinet-auth-gate');
  const workspace = document.getElementById('cabinet-dashboard-workspace');
  if (gate) gate.style.display = 'block';
  if (workspace) workspace.style.display = 'none';
}

function activateRoleView(role) {
  document.querySelectorAll('#admin-role-switcher .role-switch-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.role === role);
  });
  document.querySelectorAll('.role-view').forEach((v) => {
    v.classList.toggle('active', v.id === `dash-view-${role}`);
  });
}

function applyAuthenticatedUser(user) {
  currentCabinetUser = user;
  const gate = document.getElementById('cabinet-auth-gate');
  const workspace = document.getElementById('cabinet-dashboard-workspace');
  const switcher = document.getElementById('admin-role-switcher');
  if (gate) gate.style.display = 'none';
  if (workspace) workspace.style.display = 'block';

  const nameEl = document.getElementById('session-user-name');
  const roleBadge = document.getElementById('session-role-badge');
  const scopeEl = document.getElementById('session-scope-label');
  if (nameEl) nameEl.textContent = user.full_name;
  if (roleBadge) roleBadge.textContent = `● ${ROLE_LABELS[user.role] || user.role}`;
  if (scopeEl) {
    const parts = [`@${user.username}`, user.union_code, user.department_code].filter(Boolean);
    scopeEl.textContent = parts.join(' • ');
  }

  // Only Admin sees the multi-level switcher; everyone else sees ONLY their assigned personal cabinet!
  if (switcher) {
    switcher.style.display = user.role === 'admin' ? 'flex' : 'none';
  }
  activateRoleView(user.role);

  // Fill personal profile fields
  const stName = document.getElementById('student-profile-name');
  const stMeta = document.getElementById('student-profile-meta');
  const orcidIn = document.getElementById('my-orcid-input');
  if (stName) stName.textContent = user.full_name;
  if (stMeta) stMeta.textContent = [user.faculty_course, user.department_code].filter(Boolean).join(' • ') || 'Персональний профіль СНТ';
  if (orcidIn) orcidIn.value = user.orcid || '';

  const elderHeading = document.getElementById('elder-dept-heading');
  const repDept = document.getElementById('rep-dept-name');
  if (elderHeading && user.department_code) elderHeading.textContent = `Кабінет старости: ${user.department_code}`;
  if (repDept && user.department_code && !repDept.value) repDept.value = user.department_code;

  const curHeading = document.getElementById('curator-union-heading');
  if (curHeading && user.union_code) curHeading.textContent = `Куратор: ${user.union_code}`;

  refreshCabinetData();
}

async function handleCabinetLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username')?.value?.trim();
  const password = document.getElementById('login-password')?.value || '';
  const errBox = document.getElementById('login-error-msg');
  const btn = document.getElementById('login-submit-btn');
  if (errBox) errBox.style.display = 'none';
  if (btn) { btn.disabled = true; btn.textContent = 'Перевірка доступу...'; }
  const wakeTimer = setTimeout(() => {
    if (btn && btn.disabled) btn.textContent = 'Сервер СНТ запускається, зачекайте кілька секунд...';
  }, 2400);

  try {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    setAuthToken(data.access_token);
    document.getElementById('cabinet-login-form')?.reset();
    applyAuthenticatedUser(data.user);
    showToast(`Вітаємо, ${data.user.full_name}!`);
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Не вдалося увійти. Перевірте логін і пароль.';
      errBox.style.display = 'block';
    }
  } finally {
    clearTimeout(wakeTimer);
    if (btn) { btn.disabled = false; btn.textContent = 'Увійти в кабінет'; }
  }
}

function logoutCabinet() {
  setAuthToken('');
  showLoginGate();
  showToast('Ви вийшли з персонального кабінету.');
}

async function initDashboard() {
  const gate = document.getElementById('cabinet-auth-gate');
  if (!gate) return;

  document.querySelectorAll('#admin-role-switcher .role-switch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (currentCabinetUser && currentCabinetUser.role === 'admin') {
        activateRoleView(btn.dataset.role);
      }
    });
  });

  // Check if opened via personal QR login link (?qr_login=...)
  const params = new URLSearchParams(window.location.search);
  const qrTok = params.get('qr_login');
  if (qrTok) {
    const banner = document.getElementById('qr-login-banner');
    const errBox = document.getElementById('login-error-msg');
    if (banner) banner.style.display = 'block';
    try {
      const data = await apiRequest('/auth/qr-login', {
        method: 'POST',
        body: JSON.stringify({ qr_token: qrTok })
      });
      setAuthToken(data.access_token);
      window.history.replaceState({}, document.title, window.location.pathname);
      if (banner) banner.style.display = 'none';
      applyAuthenticatedUser(data.user);
      showToast(`Швидкий вхід за QR виконано! Вітаємо, ${data.user.full_name}`);
      return;
    } catch (err) {
      window.history.replaceState({}, document.title, window.location.pathname);
      if (banner) banner.style.display = 'none';
      if (errBox) {
        errBox.textContent = err.message || 'QR-код застарів або недійсний. Увійдіть за логіном і паролем.';
        errBox.style.display = 'block';
      }
      showLoginGate();
      return;
    }
  }

  if (!getAuthToken()) {
    showLoginGate();
    return;
  }

  try {
    const data = await apiRequest('/auth/me');
    applyAuthenticatedUser(data.user);
  } catch (_) {
    showLoginGate();
  }
}

function statusPillHtml(status) {
  if (status === 'approved') return '<span class="traffic-badge green">✓ Прийнято</span>';
  if (status === 'rejected') return '<span class="traffic-badge red">✕ Відхилено</span>';
  return '<span class="traffic-badge yellow">● Нова заявка</span>';
}

async function refreshCabinetData() {
  if (!currentCabinetUser) return;
  const role = currentCabinetUser.role;

  // Applications (elder / curator / admin)
  if (['elder', 'curator', 'admin'].includes(role)) {
    try {
      const apps = await apiRequest('/applications');
      const circleApps = apps.filter((a) => a.kind === 'circle');
      const activeApps = apps.filter((a) => a.kind === 'active');

      const kpiApps = document.getElementById('kpi-apps-count');
      if (kpiApps) kpiApps.textContent = String(apps.length);

      const elderInbox = document.getElementById('elder-applications-inbox');
      if (elderInbox) {
        if (!circleApps.length) {
          elderInbox.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Нових заявок до гуртків поки немає.</div>';
        } else {
          elderInbox.innerHTML = circleApps.map((a) => `
            <div style="padding: 0.9rem 1.1rem; border-radius: var(--radius-sm); background: var(--bg-card); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
              <div>
                <strong style="color: var(--text-primary);">${escHtml(a.student_name)}</strong>
                <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--accent-blue);">(${escHtml(a.course_faculty)})</span>
                <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">Гурток: <strong>${escHtml(a.target_name)}</strong></div>
                <div style="font-size: 0.78rem; color: var(--text-muted);">Telegram: ${escHtml(a.telegram)} ${a.email ? '• ' + escHtml(a.email) : ''}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                ${statusPillHtml(a.status)}
                <button type="button" class="btn-doc-download" style="padding: 0.3rem 0.65rem; font-size: 0.75rem;" onclick="updateAppStatus(${a.id}, 'approved')">✓ Прийняти</button>
                <button type="button" class="btn-doc-download" style="padding: 0.3rem 0.65rem; font-size: 0.75rem; color: var(--accent-red);" onclick="updateAppStatus(${a.id}, 'rejected')">✕</button>
              </div>
            </div>
          `).join('');
        }
      }

      const adminInbox = document.getElementById('admin-active-inbox');
      if (adminInbox) {
        if (!activeApps.length) {
          adminInbox.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Нових заявок до Активу відділів поки немає.</div>';
        } else {
          adminInbox.innerHTML = activeApps.map((a) => `
            <div style="padding: 0.9rem 1.1rem; border-radius: var(--radius-sm); background: var(--bg-card); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
              <div>
                <strong style="color: var(--text-primary);">${escHtml(a.student_name)}</strong>
                <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--accent-gold);">(${escHtml(a.course_faculty)})</span>
                <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">Відділ: <strong>${escHtml(a.target_name)}</strong></div>
                <div style="font-size: 0.78rem; color: var(--text-muted);">Telegram: ${escHtml(a.telegram)} ${a.motivation ? '• ' + escHtml(a.motivation) : ''}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
                ${statusPillHtml(a.status)}
                <button type="button" class="btn-doc-download" style="padding: 0.3rem 0.65rem; font-size: 0.75rem;" onclick="updateAppStatus(${a.id}, 'approved')">✓ Прийняти</button>
                <button type="button" class="btn-doc-download" style="padding: 0.3rem 0.65rem; font-size: 0.75rem; color: var(--accent-red);" onclick="updateAppStatus(${a.id}, 'rejected')">✕</button>
              </div>
            </div>
          `).join('');
        }
      }
    } catch (_) {}

    // Reports / Traffic Light
    try {
      const reports = await apiRequest('/reports');
      const kpiRep = document.getElementById('kpi-reports-count');
      if (kpiRep) kpiRep.textContent = String(reports.length);

      const badge = document.getElementById('report-status-badge');
      if (badge && reports.length > 0) {
        badge.className = 'traffic-badge green';
        badge.textContent = `● Світлофор: Звіт подано (${reports[0].report_month})`;
      }

      const curList = document.getElementById('curator-reports-list');
      if (curList) {
        if (!reports.length) {
          curList.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Зданих звітів у базі ще немає. Щойно староста надішле звіт, він з’явиться тут із зеленим або жовтим світлофором.</div>';
        } else {
          curList.innerHTML = reports.map((r) => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.95rem 1.2rem; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); flex-wrap: wrap; gap: 0.6rem;">
              <div>
                <strong style="color: var(--text-primary);">${escHtml(r.department_name)}</strong>
                <span style="font-family: var(--font-mono); font-size: 0.74rem; color: var(--text-muted);"> • ${escHtml(r.union_name)} • ${escHtml(r.report_month)}</span>
                <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">${escHtml(r.topic)} — ${escHtml(r.speakers_and_attendance)}</div>
              </div>
              <span class="traffic-badge ${r.status === 'green' ? 'green' : 'yellow'}">● ${r.status === 'green' ? 'Вчасно (до 5 числа)' : 'Подано після 5 числа'}</span>
            </div>
          `).join('');
        }
      }
    } catch (_) {}

    // Uploaded files in Backblaze B2
    try {
      const files = await apiRequest('/files');
      const kpiFiles = document.getElementById('kpi-files-count');
      if (kpiFiles) kpiFiles.textContent = String(files.length);

      const fList = document.getElementById('elder-files-list');
      if (fList && files.length) {
        fList.innerHTML = files.map((f) => `
          <div style="font-size: 0.82rem; color: var(--text-secondary); padding: 0.55rem 0.85rem; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-xs); display: flex; justify-content: space-between; gap: 0.5rem;">
            <span>📄 <strong>${escHtml(f.filename)}</strong> (${Math.max(1, Math.round((f.size_bytes || 0) / 1024))} КБ)</span>
            <span style="color: var(--accent-emerald); font-weight: 600;">Збережено в архіві ✓</span>
          </div>
        `).join('');
      }
    } catch (_) {}
  }

  // Direct readable database links (curator & admin)
  if (['curator', 'admin'].includes(role)) {
    try {
      const res = await apiRequest('/admin/view-links');
      const cardsHtml = (res.links || []).map((item) => `
        <div style="background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1rem; display: flex; flex-direction: column; justify-content: space-between; gap: 0.75rem; box-shadow: var(--shadow-xs);">
          <div>
            <strong style="font-size: 0.9rem; color: var(--text-primary); display: block; margin-bottom: 0.25rem;">${escHtml(item.title)}</strong>
            <div style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.45;">${escHtml(item.desc)}</div>
          </div>
          <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
            <a href="${escHtml(item.url)}" target="_blank" rel="noopener" class="btn-primary-pill" style="padding: 0.35rem 0.75rem; min-height: 32px; font-size: 0.76rem;">Відкрити ↗</a>
            <button type="button" class="btn-doc-download" style="padding: 0.35rem 0.7rem; font-size: 0.76rem;" onclick="copyToClipboard('${escHtml(item.url)}', 'Пряме посилання на таблицю скопійовано!')">Копіювати посилання</button>
          </div>
        </div>
      `).join('');
      const adminDb = document.getElementById('admin-db-links');
      const curDb = document.getElementById('curator-db-links');
      if (adminDb) adminDb.innerHTML = cardsHtml;
      if (curDb) curDb.innerHTML = cardsHtml;
    } catch (_) {}
  }

  // Admin: Personal accounts table + Circles & Officials directory
  if (role === 'admin') {
    try {
      const users = await apiRequest('/admin/users');
      cachedAdminUsers = users;
      const kpiUsers = document.getElementById('kpi-users-count');
      if (kpiUsers) kpiUsers.textContent = String(users.length);
      renderAdminUsersList(users);
    } catch (_) {}

    try {
      const [circles, officials, newsList] = await Promise.all([
        apiRequest('/admin/circles'),
        apiRequest('/admin/officials'),
        apiRequest('/admin/news')
      ]);
      cachedAdminCircles = circles || [];
      cachedAdminOfficials = officials || [];
      cachedAdminNews = newsList || [];
      const cCnt = document.getElementById('dir-circles-count');
      const oCnt = document.getElementById('dir-officials-count');
      if (cCnt) cCnt.textContent = String(cachedAdminCircles.length);
      if (oCnt) oCnt.textContent = String(cachedAdminOfficials.length);
      renderAdminCirclesList();
      renderAdminOfficialsList();
      renderAdminNewsList();
    } catch (_) {}
  }
}

function switchDirectoryTab(tab) {
  const cBtn = document.getElementById('dir-tab-circles');
  const oBtn = document.getElementById('dir-tab-officials');
  const cPanel = document.getElementById('dir-panel-circles');
  const oPanel = document.getElementById('dir-panel-officials');
  if (cBtn) cBtn.classList.toggle('active', tab === 'circles');
  if (oBtn) oBtn.classList.toggle('active', tab === 'officials');
  if (cPanel) cPanel.style.display = tab === 'circles' ? 'block' : 'none';
  if (oPanel) oPanel.style.display = tab === 'officials' ? 'block' : 'none';
}

function renderAdminCirclesList() {
  const box = document.getElementById('admin-circles-list');
  if (!box) return;
  const q = (document.getElementById('dir-circles-search')?.value || '').trim().toLowerCase();
  const uf = document.getElementById('dir-circles-union-filter')?.value || 'all';
  const filtered = cachedAdminCircles.filter((c) => {
    if (uf !== 'all' && c.union_key !== uf) return false;
    if (!q) return true;
    return [c.name, c.union_name, c.elder_name, c.elder_course, c.elder_telegram, c.elder_phone, c.supervisor, c.clinical_base]
      .filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  if (!filtered.length) {
    box.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Гуртків за вашим фільтром не знайдено.</div>';
    return;
  }
  box.innerHTML = filtered.map((c) => `
    <div style="padding: 0.9rem 1.05rem; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 0.85rem; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 240px;">
        <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 0.2rem;">
          <span class="circle-cat-badge">${escHtml(c.union_name)}</span>
          <strong style="color: var(--text-primary); font-size: 0.94rem;">${escHtml(c.name)}</strong>
        </div>
        <div style="font-size: 0.83rem; color: var(--text-secondary);">
          Староста: <strong>${escHtml(c.elder_name)}</strong>${c.elder_course ? ` (${escHtml(c.elder_course)})` : ''}
          ${c.elder_telegram ? ` • TG: <code>${escHtml(c.elder_telegram)}</code>` : ''}
          ${c.elder_phone ? ` • Тел: ${escHtml(c.elder_phone)}` : ''}
          ${c.elder_email ? ` • ${escHtml(c.elder_email)}` : ''}
        </div>
        <div style="font-size: 0.77rem; color: var(--text-muted); margin-top: 0.15rem;">
          ${c.supervisor ? `Керівник: ${escHtml(c.supervisor)}` : ''}${c.clinical_base ? ` • База: ${escHtml(c.clinical_base)}` : ''}
        </div>
      </div>
      <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem;" onclick="openCircleEditor(${c.id})">✏️ Редагувати</button>
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem; color: var(--accent-red);" onclick="deleteAdminCircle(${c.id}, '${escHtml(c.name)}')">🗑️ Видалити</button>
      </div>
    </div>
  `).join('');
}

function renderAdminOfficialsList() {
  const box = document.getElementById('admin-officials-list');
  if (!box) return;
  const q = (document.getElementById('dir-officials-search')?.value || '').trim().toLowerCase();
  const cf = document.getElementById('dir-officials-cat-filter')?.value || 'all';
  const filtered = cachedAdminOfficials.filter((o) => {
    if (cf !== 'all' && o.category !== cf) return false;
    if (!q) return true;
    return [o.full_name, o.position_title, o.course_faculty, o.union_name, o.telegram_handle, o.phone, o.email, o.notes]
      .filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  if (!filtered.length) {
    box.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Посадових осіб за вашим фільтром не знайдено.</div>';
    return;
  }
  box.innerHTML = filtered.map((o) => `
    <div style="padding: 0.9rem 1.05rem; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 0.85rem; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 240px;">
        <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 0.2rem;">
          <span class="circle-cat-badge">${escHtml(OFFICIAL_CAT_UK[o.category] || o.category)}</span>
          <strong style="color: var(--text-primary); font-size: 0.95rem;">${escHtml(o.full_name)}</strong>
          ${o.course_faculty ? `<span style="font-size: 0.78rem; color: var(--text-muted);">(${escHtml(o.course_faculty)})</span>` : ''}
        </div>
        <div style="font-size: 0.83rem; color: var(--text-secondary);">${escHtml(o.position_title)}</div>
        <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.15rem;">
          ${[o.telegram_handle ? 'TG: ' + o.telegram_handle : '', o.phone ? 'Тел: ' + o.phone : '', o.email || ''].filter(Boolean).map(escHtml).join(' • ') || 'Контакти не вказано'}
        </div>
      </div>
      <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem;" onclick="openOfficialEditor(${o.id})">✏️ Редагувати</button>
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem; color: var(--accent-red);" onclick="deleteAdminOfficial(${o.id}, '${escHtml(o.full_name)}')">🗑️ Видалити</button>
      </div>
    </div>
  `).join('');
}

function openCircleEditor(circleId) {
  const dlg = document.getElementById('dir-edit-dialog');
  const title = document.getElementById('dir-edit-title');
  const body = document.getElementById('dir-edit-body');
  if (!dlg || !body) return;
  const c = circleId ? cachedAdminCircles.find((x) => x.id === circleId) : null;
  if (title) title.textContent = c ? `Редагувати гурток: ${c.name}` : 'Додати новий науковий гурток (СНГ)';

  const unions = [
    ['surgical', 'Хірургічна спілка'],
    ['internal', 'Спілка внутрішньої медицини'],
    ['biomedical', 'Спілка фундаментальних дисциплін'],
    ['diagnostic', 'Діагностично-лабораторна спілка'],
    ['maternal', 'Педіатрично-акушерська спілка'],
    ['mental_public', 'Спілка психічного здоров’я та Public Health'],
    ['dental', 'Стоматологічний кластер'],
    ['pharmacy', 'Фармацевтичний кластер']
  ];
  const uOpts = unions.map(([k, lbl]) => `<option value="${k}" ${(c?.union_key || 'surgical') === k ? 'selected' : ''}>${lbl}</option>`).join('');

  body.innerHTML = `
    <form onsubmit="saveAdminCircle(event, ${c ? c.id : 'null'})">
      <div class="form-row">
        <div class="form-group"><label class="form-label">Галузева Спілка *</label><select name="union_key" class="form-select">${uOpts}</select></div>
        <div class="form-group"><label class="form-label">Назва кафедри / гуртка *</label><input name="name" class="form-input" value="${escHtml(c?.name || '')}" required placeholder="Кафедра ..."></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">ПІБ старости *</label><input name="elder_name" class="form-input" value="${escHtml(c?.elder_name || '')}" required placeholder="Олійник Марія"></div>
        <div class="form-group"><label class="form-label">Курс і факультет старости</label><input name="elder_course" class="form-input" value="${escHtml(c?.elder_course || '')}" placeholder="5 курс, Мед. №1"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Telegram старости</label><input name="elder_telegram" class="form-input" value="${escHtml(c?.elder_telegram || '@GurtkyNMU')}" placeholder="@username"></div>
        <div class="form-group"><label class="form-label">Телефон старости</label><input name="elder_phone" class="form-input" value="${escHtml(c?.elder_phone || '')}" placeholder="+380..."></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Email старости</label><input name="elder_email" class="form-input" value="${escHtml(c?.elder_email || '')}" placeholder="name@nmu.ua"></div>
        <div class="form-group"><label class="form-label">Тип і рівень курсів</label><input name="level" class="form-input" value="${escHtml(c?.level || 'Клінічна практика (4–6 курси)')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Завідувач кафедри</label><input name="head_of_dept" class="form-input" value="${escHtml(c?.head_of_dept || '')}"></div>
        <div class="form-group"><label class="form-label">Науковий керівник СНГ</label><input name="supervisor" class="form-input" value="${escHtml(c?.supervisor || '')}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Клінічна / навчальна база</label><input name="clinical_base" class="form-input" value="${escHtml(c?.clinical_base || '')}"></div>
        <div class="form-group"><label class="form-label">Графік засідань</label><input name="schedule" class="form-input" value="${escHtml(c?.schedule || 'Щомісяця за графіком кафедри')}"></div>
      </div>
      <div class="form-group"><label class="form-label">Короткий опис напряму</label><textarea name="description" class="form-textarea" rows="2">${escHtml(c?.description || '')}</textarea></div>
      <button type="submit" class="btn-submit-form">${c ? 'Зберегти зміни гуртка' : '+ Додати гурток на сайт'}</button>
    </form>
  `;
  dlg.showModal();
}

async function saveAdminCircle(e, circleId) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    if (circleId) {
      await apiRequest(`/admin/circles/${circleId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Дані гуртка та старости оновлено на всьому сайті!');
    } else {
      await apiRequest('/admin/circles', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Новий гурток додано до каталогу сайту!');
    }
    document.getElementById('dir-edit-dialog')?.close();
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteAdminCircle(circleId, name) {
  if (!window.confirm(`Видалити гурток «${name}» із каталогу сайту назавжди?`)) return;
  try {
    await apiRequest(`/admin/circles/${circleId}`, { method: 'DELETE' });
    showToast(`Гурток «${name}» видалено.`);
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

function openOfficialEditor(officialId) {
  const dlg = document.getElementById('dir-edit-dialog');
  const title = document.getElementById('dir-edit-title');
  const body = document.getElementById('dir-edit-body');
  if (!dlg || !body) return;
  const o = officialId ? cachedAdminOfficials.find((x) => x.id === officialId) : null;
  if (title) title.textContent = o ? `Редагувати: ${o.full_name}` : 'Додати посадову особу СНТ';

  const cats = Object.entries(OFFICIAL_CAT_UK)
    .map(([k, lbl]) => `<option value="${k}" ${(o?.category || 'department') === k ? 'selected' : ''}>${lbl}</option>`)
    .join('');

  body.innerHTML = `
    <form onsubmit="saveAdminOfficial(event, ${o ? o.id : 'null'})">
      <div class="form-row">
        <div class="form-group"><label class="form-label">Категорія *</label><select name="category" class="form-select">${cats}</select></div>
        <div class="form-group"><label class="form-label">ПІБ *</label><input name="full_name" class="form-input" value="${escHtml(o?.full_name || '')}" required placeholder="Мельник Дарина"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Посада / Відділ *</label><input name="position_title" class="form-input" value="${escHtml(o?.position_title || '')}" required placeholder="Керівник прес-служби та медіавідділу СНТ"></div>
        <div class="form-group"><label class="form-label">Курс і факультет</label><input name="course_faculty" class="form-input" value="${escHtml(o?.course_faculty || '')}" placeholder="3 курс, Мед. №2"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Telegram</label><input name="telegram_handle" class="form-input" value="${escHtml(o?.telegram_handle || '@sntnmu')}" placeholder="@username"></div>
        <div class="form-group"><label class="form-label">Телефон</label><input name="phone" class="form-input" value="${escHtml(o?.phone || '')}" placeholder="+380..."></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Email</label><input name="email" class="form-input" value="${escHtml(o?.email || 'snt.bogomolets@gmail.com')}" placeholder="name@nmu.ua"></div>
        <div class="form-group"><label class="form-label">Спілка / Підрозділ</label><input name="union_name" class="form-input" value="${escHtml(o?.union_name || '')}" placeholder="Відділи Активу СНТ"></div>
      </div>
      <div class="form-group"><label class="form-label">Примітка</label><textarea name="notes" class="form-textarea" rows="2">${escHtml(o?.notes || '')}</textarea></div>
      <button type="submit" class="btn-submit-form">${o ? 'Зберегти зміни' : '+ Додати в базу'}</button>
    </form>
  `;
  dlg.showModal();
}

async function saveAdminOfficial(e, officialId) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    if (officialId) {
      await apiRequest(`/admin/officials/${officialId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Дані посадової особи оновлено!');
    } else {
      await apiRequest('/admin/officials', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Посадову особу додано в базу!');
    }
    document.getElementById('dir-edit-dialog')?.close();
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteAdminOfficial(officialId, fullName) {
  if (!window.confirm(`Видалити «${fullName}» з бази посадових осіб?`)) return;
  try {
    await apiRequest(`/admin/officials/${officialId}`, { method: 'DELETE' });
    showToast(`Запис «${fullName}» видалено.`);
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

const NEWS_CAT_UK = {
  conferences: 'КОНФЕРЕНЦІЇ',
  unions: 'ГАЛУЗЕВІ СПІЛКИ',
  cnkk: 'КАДРОВИЙ РЕЗЕРВ',
  hub: 'НАУКОВИЙ ХАБ',
  partnership: 'ПАРТНЕРСТВО',
  journal: 'ЖУРНАЛ УНММЖ',
  mobility: 'МОБІЛЬНІСТЬ'
};

function renderAdminNewsList() {
  const box = document.getElementById('admin-news-list');
  if (!box) return;
  const q = (document.getElementById('admin-news-search')?.value || '').trim().toLowerCase();
  const filtered = cachedAdminNews.filter((n) => {
    if (!q) return true;
    return [n.title, n.lead, n.category_label, n.date_label].filter(Boolean).join(' ').toLowerCase().includes(q);
  });
  if (!filtered.length) {
    box.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Новин за вашим запитом не знайдено.</div>';
    return;
  }
  box.innerHTML = filtered.map((n) => `
    <div style="padding: 0.9rem 1.05rem; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 0.9rem; flex-wrap: wrap;">
      <div style="display: flex; align-items: center; gap: 0.85rem; flex: 1; min-width: 240px;">
        <img src="${escHtml(toRoot(n.image_url || 'assets/images/snt-hero.jpg'))}" alt="" style="width: 72px; height: 50px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border-subtle); flex-shrink: 0;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; margin-bottom: 0.2rem;">
            <span class="circle-cat-badge">${escHtml(n.category_label)}</span>
            <span class="traffic-badge ${n.is_published ? 'green' : 'yellow'}" style="font-size: 0.68rem;">${n.is_published ? 'Опубліковано' : 'Чернетка'}</span>
            <span style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--text-muted);">${escHtml(n.date_label)}</span>
          </div>
          <strong style="color: var(--text-primary); font-size: 0.93rem; display: block;">${escHtml(n.title)}</strong>
          <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.15rem;">${escHtml((n.lead || '').slice(0, 120))}</div>
        </div>
      </div>
      <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
        <a href="news-article.html?id=${encodeURIComponent(n.slug)}" target="_blank" class="btn-doc-download" style="padding: 0.34rem 0.65rem; font-size: 0.75rem;">Перегляд ↗</a>
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem;" onclick="openNewsEditor(${n.id})">✏️ Редагувати</button>
        <button type="button" class="btn-doc-download" style="padding: 0.34rem 0.7rem; font-size: 0.75rem; color: var(--accent-red);" onclick="deleteAdminNews(${n.id}, '${escHtml(n.title.slice(0, 38))}')">🗑️ Видалити</button>
      </div>
    </div>
  `).join('');
}

function openNewsEditor(newsId) {
  const dlg = document.getElementById('dir-edit-dialog');
  const title = document.getElementById('dir-edit-title');
  const body = document.getElementById('dir-edit-body');
  if (!dlg || !body) return;
  const n = newsId ? cachedAdminNews.find((x) => x.id === newsId) : null;
  if (title) title.textContent = n ? 'Редагувати новину порталу' : 'Опублікувати нову новину на сайті';

  const catOpts = Object.entries(NEWS_CAT_UK)
    .map(([k, lbl]) => `<option value="${k}" ${(n?.category || 'conferences') === k ? 'selected' : ''}>${lbl}</option>`)
    .join('');

  body.innerHTML = `
    <form onsubmit="saveAdminNews(event, ${n ? n.id : 'null'})">
      <div class="form-group">
        <label class="form-label">Заголовок новини *</label>
        <input name="title" class="form-input" value="${escHtml(n?.title || '')}" required placeholder="Наприклад: Відкрито реєстрацію на весняний воркшоп...">
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Рубрика *</label><select name="category" class="form-select">${catOpts}</select></div>
        <div class="form-group"><label class="form-label">Дата публікації</label><input name="date_label" class="form-input" value="${escHtml(n?.date_label || '')}" placeholder="Автоматично сьогоднішня дата"></div>
      </div>
      <div class="form-group">
        <label class="form-label">Короткий опис для картки (1–2 речення) *</label>
        <textarea name="lead" class="form-textarea" rows="2" required placeholder="Головна суть події...">${escHtml(n?.lead || '')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Повний текст новини (кожен абзац з нового рядка)</label>
        <textarea name="content_html" class="form-textarea" rows="5" placeholder="Детальний опис події, умови участі, посилання...">${escHtml(n?.content_html || '')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Фото-обкладинка новини</label>
        <div style="display: flex; gap: 0.55rem; flex-wrap: wrap; align-items: center;">
          <input name="image_url" id="news-cover-url-input" class="form-input" value="${escHtml(n?.image_url || 'assets/images/snt-hero.jpg')}" style="flex: 1; min-width: 220px;">
          <input type="file" id="news-cover-file-input" accept="image/jpeg,image/png,image/webp" style="display: none;" onchange="uploadNewsCoverPhoto(this)">
          <button type="button" class="btn-doc-download" onclick="document.getElementById('news-cover-file-input').click()">📷 Завантажити фото</button>
        </div>
        <div id="news-cover-upload-status" style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.3rem;">Можна завантажити своє фото (JPG/PNG/WEBP до 10 МБ) або залишити стандартну обкладинку.</div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Текст кнопки в кінці статті</label><input name="cta_text" class="form-input" value="${escHtml(n?.cta_text || 'Перейти до подій СНТ')}"></div>
        <div class="form-group"><label class="form-label">Куди веде кнопка</label><input name="cta_url" class="form-input" value="${escHtml(n?.cta_url || 'events.html')}"></div>
      </div>
      <div class="form-group" style="flex-direction: row; align-items: center; gap: 0.55rem;">
        <input type="checkbox" id="news-published-chk" name="is_published" ${n ? (n.is_published ? 'checked' : '') : 'checked'} style="width: 18px; height: 18px;">
        <label for="news-published-chk" class="form-label" style="margin: 0; cursor: pointer;">Показувати новину на сайті одразу (Опубліковано)</label>
      </div>
      <button type="submit" class="btn-submit-form">${n ? 'Зберегти зміни новини' : '+ Опублікувати новину на сайті'}</button>
    </form>
  `;
  dlg.showModal();
}

async function uploadNewsCoverPhoto(input) {
  const file = input?.files?.[0];
  const st = document.getElementById('news-cover-upload-status');
  const urlInput = document.getElementById('news-cover-url-input');
  if (!file) return;
  if (st) { st.style.color = 'var(--text-muted)'; st.textContent = `Завантаження фото ${file.name}...`; }
  try {
    const fd = new FormData();
    fd.append('file', file);
    const data = await apiRequest('/admin/news/upload-cover', { method: 'POST', body: fd });
    if (urlInput) urlInput.value = data.image_url;
    if (st) { st.style.color = 'var(--accent-emerald)'; st.textContent = `✓ Фото завантажено: ${data.filename}`; }
    showToast('Фото-обкладинку завантажено!');
  } catch (err) {
    if (st) { st.style.color = 'var(--accent-red)'; st.textContent = `Помилка: ${err.message}`; }
    showToast(err.message);
  }
}

async function saveAdminNews(e, newsId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  payload.is_published = !!document.getElementById('news-published-chk')?.checked;
  try {
    if (newsId) {
      await apiRequest(`/admin/news/${newsId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Новину оновлено на сайті!');
    } else {
      await apiRequest('/admin/news', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Новину опубліковано на головній та в архіві!');
    }
    document.getElementById('dir-edit-dialog')?.close();
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteAdminNews(newsId, titleSnippet) {
  if (!window.confirm(`Видалити новину «${titleSnippet}...» із сайту?`)) return;
  try {
    await apiRequest(`/admin/news/${newsId}`, { method: 'DELETE' });
    showToast('Новину видалено.');
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

function renderAdminUsersList(users) {
  const uList = document.getElementById('admin-users-list');
  if (!uList) return;
  if (!users.length) {
    uList.innerHTML = '<div style="font-size: 0.85rem; color: var(--text-muted);">Акаунтів за вашим запитом не знайдено.</div>';
    return;
  }
  uList.innerHTML = users.map((u) => `
    <div style="padding: 0.85rem 1rem; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
      <div>
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <strong style="color: var(--text-primary);">${escHtml(u.full_name)}</strong>
          <code style="font-family: var(--font-mono); font-size: 0.76rem; background: var(--bg-card); padding: 0.1rem 0.45rem; border-radius: 4px; border: 1px solid var(--border-subtle);">${escHtml(u.username)}</code>
          <span class="traffic-badge ${u.is_active ? 'green' : 'red'}" style="font-size: 0.72rem;">${escHtml(ROLE_LABELS[u.role] || u.role)}${u.is_active ? '' : ' • Вимкнено'}</span>
        </div>
        <div style="font-size: 0.79rem; color: var(--text-muted); margin-top: 0.2rem;">${escHtml([u.union_code, u.department_code].filter(Boolean).join(' • '))}</div>
      </div>
      <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
        ${u.is_active ? `<button type="button" class="btn-primary-pill" style="padding: 0.32rem 0.65rem; min-height: 30px; font-size: 0.75rem;" onclick="openUserQrModal(${u.id})">📱 QR для входу</button>` : ''}
        <button type="button" class="btn-doc-download" style="padding: 0.32rem 0.65rem; font-size: 0.75rem;" onclick="resetUserPassword(${u.id}, '${escHtml(u.username)}')">🔑 Новий пароль</button>
        ${u.id !== currentCabinetUser.id ? `
          <button type="button" class="btn-doc-download" style="padding: 0.32rem 0.65rem; font-size: 0.75rem;" onclick="toggleUserActive(${u.id}, ${!u.is_active})">${u.is_active ? 'Вимкнути' : 'Увімкнути'}</button>
          <button type="button" class="btn-doc-download" style="padding: 0.32rem 0.65rem; font-size: 0.75rem; color: var(--accent-red);" onclick="deleteUserAccount(${u.id}, '${escHtml(u.username)}')">Видалити</button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

function filterAdminUsers(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    renderAdminUsersList(cachedAdminUsers);
    return;
  }
  const filtered = cachedAdminUsers.filter((u) =>
    [u.full_name, u.username, u.department_code, u.union_code, ROLE_LABELS[u.role]]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  );
  renderAdminUsersList(filtered);
}

async function openUserQrModal(userId) {
  const dialog = document.getElementById('qr-login-dialog');
  const body = document.getElementById('qr-dialog-body');
  if (!dialog || !body) return;
  body.innerHTML = '<div style="padding: 1.5rem; color: var(--text-muted);">Генеруємо персональний QR-код...</div>';
  dialog.showModal();
  try {
    const res = await apiRequest(`/admin/users/${userId}/qr`, { method: 'POST' });
    const u = res.user;
    const qr = res.qr;
    const msgText = `Швидкий вхід у Кабінет СНТ ім. О.А. Киселя (${ROLE_LABELS[u.role] || u.role}):\n${qr.qr_login_url}\n(Посилання та QR діють ${qr.expires_days} днів)`;
    body.innerHTML = `
      <p style="font-size: 0.92rem; color: var(--text-secondary); margin-bottom: 1rem;">
        <strong>${escHtml(u.full_name)}</strong> (${escHtml(ROLE_LABELS[u.role] || u.role)})<br>
        <span style="font-size: 0.8rem; color: var(--text-muted);">Людина просто наводить камеру телефону на цей QR і одразу потрапляє у свій кабінет (діє ${qr.expires_days} днів).</span>
      </p>
      <img src="${escHtml(qr.qr_image_url)}" alt="QR-код для входу" style="width: 220px; height: 220px; margin: 0 auto 1rem; border: 1px solid var(--border-subtle); border-radius: 12px; padding: 8px; background: #fff;">
      <div style="display: flex; gap: 0.6rem; justify-content: center; flex-wrap: wrap;">
        <a href="${escHtml(qr.qr_image_url)}" download="kysil_qr_${escHtml(u.username)}.png" target="_blank" class="btn-primary-pill">⬇️ Завантажити QR (PNG)</a>
        <button type="button" class="btn-doc-download" id="qr-modal-copy-link">🔗 Копіювати посилання для входу</button>
      </div>
    `;
    document.getElementById('qr-modal-copy-link')?.addEventListener('click', () => {
      copyToClipboard(msgText, 'Посилання для миттєвого входу скопійовано!');
    });
  } catch (err) {
    body.innerHTML = `<div style="padding: 1rem; color: var(--accent-red);">${escHtml(err.message)}</div>`;
  }
}

async function saveMyProfile(e) {
  e.preventDefault();
  const orcid = document.getElementById('my-orcid-input')?.value?.trim() || '';
  const new_password = document.getElementById('my-new-pass-input')?.value || '';
  try {
    const data = await apiRequest('/me', {
      method: 'PATCH',
      body: JSON.stringify({ orcid, new_password: new_password || null })
    });
    currentCabinetUser = data.user;
    const passIn = document.getElementById('my-new-pass-input');
    if (passIn) passIn.value = '';
    showToast('Профіль успішно оновлено в базі даних!');
  } catch (err) {
    showToast(err.message);
  }
}

async function updateAppStatus(appId, status) {
  try {
    await apiRequest(`/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast(status === 'approved' ? 'Заявку прийнято!' : 'Заявку відхилено.');
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function submitMonthlyReport(e) {
  e.preventDefault();
  const payload = {
    department_name: document.getElementById('rep-dept-name')?.value?.trim(),
    meeting_date_location: document.getElementById('rep-date-loc')?.value?.trim(),
    topic: document.getElementById('rep-topic')?.value,
    speakers_and_attendance: document.getElementById('rep-attendance')?.value?.trim(),
    social_link: document.getElementById('rep-link')?.value?.trim() || null
  };
  try {
    const res = await apiRequest('/reports', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    document.getElementById('monthly-report-form')?.reset();
    showToast(`Щомісячний звіт (${res.report_month}) успішно збережено!`);
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

function fillRandomPassword(inputId) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@';
  let pwd = '';
  for (let i = 0; i < 12; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  const el = document.getElementById(inputId);
  if (el) el.value = pwd;
}

async function adminCreateUser(e) {
  e.preventDefault();
  const full_name = document.getElementById('new-user-name')?.value?.trim();
  const role = document.getElementById('new-user-role')?.value;
  const union_code = document.getElementById('new-user-union')?.value;
  const department_code = document.getElementById('new-user-dept')?.value?.trim();
  const username = document.getElementById('new-user-login')?.value?.trim().toLowerCase();
  const password = document.getElementById('new-user-pass')?.value || '';

  try {
    const res = await apiRequest('/admin/users', {
      method: 'POST',
      body: JSON.stringify({ full_name, role, union_code, department_code, username, password })
    });
    const qr = res.qr || {};
    const box = document.getElementById('newly-created-credentials');
    const shareText = `Персональний доступ до Кабінету СНТ ім. О.А. Киселя:\nШвидкий вхід (1 клік): ${qr.qr_login_url || 'https://brslvdrkchv.github.io/KYSIL/cabinet.html'}\nАбо вручну:\nПортал: https://brslvdrkchv.github.io/KYSIL/cabinet.html\nРоль: ${ROLE_LABELS[role] || role}\nЛогін: ${username}\nПароль: ${password}`;
    if (box) {
      box.style.display = 'block';
      box.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap;">
          ${qr.qr_image_url ? `<img src="${escHtml(qr.qr_image_url)}" alt="QR-код для входу" style="width: 148px; height: 148px; border-radius: 12px; border: 1px solid #a7f3d0; background: #fff; padding: 6px; flex-shrink: 0;">` : ''}
          <div style="flex: 1; min-width: 230px;">
            <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.35rem;">✓ Персональний акаунт створено! Можна сканувати QR або передати доступи:</strong>
            <div style="font-family: var(--font-mono); font-size: 0.84rem; color: var(--text-primary); margin-bottom: 0.7rem;">
              Логін: <strong>${escHtml(username)}</strong> &nbsp;|&nbsp; Пароль: <strong>${escHtml(password)}</strong>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <button type="button" class="btn-primary-pill" id="copy-new-creds-btn">📋 Копіювати все для передачі</button>
              ${qr.qr_image_url ? `<a href="${escHtml(qr.qr_image_url)}" download="kysil_qr_${escHtml(username)}.png" target="_blank" class="btn-doc-download">⬇️ Завантажити QR</a>` : ''}
              ${qr.qr_login_url ? `<button type="button" class="btn-doc-download" id="copy-new-qr-link-btn">🔗 Посилання для входу</button>` : ''}
            </div>
          </div>
        </div>
      `;
      document.getElementById('copy-new-creds-btn')?.addEventListener('click', () => {
        copyToClipboard(shareText, 'Доступи скопійовано — можна надсилати людині в Telegram!');
      });
      document.getElementById('copy-new-qr-link-btn')?.addEventListener('click', () => {
        copyToClipboard(qr.qr_login_url, 'Посилання для швидкого входу скопійовано!');
      });
    }
    document.getElementById('admin-create-user-form')?.reset();
    showToast(`Акаунт ${username} і QR-код для входу готові!`);
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function toggleUserActive(userId, newActive) {
  try {
    await apiRequest(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: newActive })
    });
    showToast(newActive ? 'Акаунт увімкнено.' : 'Акаунт вимкнено.');
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function resetUserPassword(userId, username) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@';
  let pwd = '';
  for (let i = 0; i < 12; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  try {
    await apiRequest(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ password: pwd })
    });
    const shareText = `Оновлений пароль до Кабінету СНТ ім. О.А. Киселя:\nПортал: https://brslvdrkchv.github.io/KYSIL/cabinet.html\nЛогін: ${username}\nНовий пароль: ${pwd}`;
    copyToClipboard(shareText, `Новий пароль для @${username} (${pwd}) збережено і скопійовано!`);
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteUserAccount(userId, username) {
  if (!window.confirm(`Видалити персональний акаунт @${username}?`)) return;
  try {
    await apiRequest(`/admin/users/${userId}`, { method: 'DELETE' });
    showToast(`Акаунт @${username} видалено.`);
    refreshCabinetData();
  } catch (err) {
    showToast(err.message);
  }
}

async function uploadCertBgFile(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('cert-bg-status');
  const hiddenId = document.getElementById('cert-bg-asset-id');
  const clearBtn = document.getElementById('cert-bg-clear-btn');
  if (!file) return;
  if (statusEl) {
    statusEl.style.color = 'var(--text-muted)';
    statusEl.textContent = `Завантаження макета «${file.name}» у хмару...`;
  }
  try {
    const fd = new FormData();
    fd.append('file', file);
    const data = await apiRequest('/admin/certificates/upload-bg', { method: 'POST', body: fd });
    if (hiddenId) hiddenId.value = String(data.file_id || '');
    if (clearBtn) clearBtn.style.display = 'inline-flex';
    if (statusEl) {
      statusEl.style.color = 'var(--accent-emerald)';
      statusEl.textContent = `✓ Фон завантажено: ${data.filename} (буде використано як макет сертифіката)`;
    }
    showToast('Макет фону сертифіката успішно завантажено!');
  } catch (err) {
    if (hiddenId) hiddenId.value = '';
    if (statusEl) {
      statusEl.style.color = 'var(--accent-red)';
      statusEl.textContent = `Помилка завантаження: ${err.message}`;
    }
    showToast(err.message);
  }
}

function clearCertBgFile() {
  const hiddenId = document.getElementById('cert-bg-asset-id');
  const fileInput = document.getElementById('cert-bg-file');
  const clearBtn = document.getElementById('cert-bg-clear-btn');
  const statusEl = document.getElementById('cert-bg-status');
  if (hiddenId) hiddenId.value = '';
  if (fileInput) fileInput.value = '';
  if (clearBtn) clearBtn.style.display = 'none';
  if (statusEl) {
    statusEl.style.color = 'var(--text-muted)';
    statusEl.textContent = 'Якщо фон завантажено, система нанесе ПІБ, подію, дату та QR-код прямо на ваш макет A4.';
  }
}

window.uploadCertBgFile = uploadCertBgFile;
window.clearCertBgFile = clearCertBgFile;

async function issueQrCertificate(e) {
  e.preventDefault();
  const holder_name = document.getElementById('cert-holder')?.value?.trim();
  const event_or_status = document.getElementById('cert-event')?.value?.trim();
  const template_key = document.getElementById('cert-template')?.value || 'standard';
  const rawBgId = document.getElementById('cert-bg-asset-id')?.value?.trim();
  const bg_asset_id = rawBgId ? parseInt(rawBgId, 10) : null;
  try {
    const res = await apiRequest('/certificates', {
      method: 'POST',
      body: JSON.stringify({ holder_name, event_or_status, template_key, bg_asset_id })
    });
    const box = document.getElementById('issued-cert-result');
    if (box) {
      box.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; padding: 1rem; background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md);">
          <img src="${escHtml(res.qr_url)}" alt="QR" style="width: 108px; height: 108px; border: 1px solid var(--border-subtle); border-radius: 10px; background: #fff; padding: 4px;">
          <div style="font-size: 0.85rem; flex: 1; min-width: 220px;">
            <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.25rem;">✓ Сертифікат зареєстровано: ${escHtml(res.cert_code)}</strong>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-bottom: 0.5rem;">Дизайн: ${escHtml(res.template_label || 'Стандартний СНТ НМУ')}</div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              ${res.pdf_url ? `<a href="${escHtml(res.pdf_url)}" target="_blank" rel="noopener" class="btn-primary-pill" style="padding: 0.4rem 0.85rem; min-height: 34px;">⬇️ Завантажити PDF</a>` : ''}
              <a href="${escHtml(res.verify_page_url || res.verify_url)}" target="_blank" rel="noopener" class="btn-doc-download" style="padding: 0.4rem 0.8rem;">🔍 Сторінка перевірки ↗</a>
              <button type="button" class="btn-doc-download" style="padding: 0.4rem 0.8rem;" onclick="copyToClipboard('${escHtml(res.verify_page_url || res.verify_url)}', 'Посилання на перевірку сертифіката скопійовано!')">🔗 Копіювати посилання</button>
            </div>
          </div>
        </div>
      `;
    }
    showToast(`Сертифікат ${res.cert_code} і PDF-файл готові!`);
  } catch (err) {
    showToast(err.message);
  }
}

async function uploadAnnualPlanFile(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('plan-upload-status');
  if (!file) return;
  if (statusEl) statusEl.textContent = `Завантаження ${file.name} в архів...`;
  try {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', 'annual_plan');
    const data = await apiRequest('/files/upload', { method: 'POST', body: fd });
    if (statusEl) {
      statusEl.style.color = 'var(--accent-emerald)';
      statusEl.textContent = `✓ Збережено в архіві СНТ: ${data.filename}`;
    }
    showToast(`Файл "${file.name}" успішно збережено!`);
    refreshCabinetData();
  } catch (err) {
    if (statusEl) {
      statusEl.style.color = 'var(--accent-red)';
      statusEl.textContent = `Помилка: ${err.message}`;
    }
    showToast(err.message);
  }
}

async function exportSummaryExcel() {
  try {
    const res = await fetch(`${SNT_API_BASE}/admin/export/excel`, {
      headers: { Authorization: `Bearer ${getAuthToken()}` }
    });
    if (!res.ok) throw new Error('Потрібні права Куратора або Адміністратора');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SNT_KYSIL_Monthly_Summary.xlsx';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Зведену таблицю Excel (.xlsx) завантажено!');
  } catch (err) {
    showToast(err.message);
  }
}

function copyToClipboard(text, message) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  showToast(message || 'Скопійовано в буфер обміну!');
}

function showToast(text) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(window.__sntToastTimer);
  window.__sntToastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}

/* ==========================================================================
   11. SUMVIA CONFERENCE COUNTDOWN
   ========================================================================== */
function initSumviaCountdown() {
  const el = document.getElementById('ayms-countdown');
  if (!el) return;
  const target = new Date(el.dataset.target || '2027-04-15T09:00:00+03:00').getTime();
  const update = () => {
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    const set = (k, v) => {
      const node = el.querySelector(`[data-cd="${k}"]`);
      if (node) node.textContent = String(v).padStart(2, '0');
    };
    set('days', days);
    set('hours', hours);
    set('mins', mins);
    set('secs', secs);
  };
  update();
  setInterval(update, 1000);
}

/* Page-Ready Hook (fires right as Sumvia Preloader curtains split open) */
const __svPageReadyQueue = [];
function onSumviaPageReady(fn) {
  if (typeof fn !== 'function') return;
  if (document.documentElement.classList.contains('sv-page-ready')) {
    fn();
  } else {
    __svPageReadyQueue.push(fn);
  }
}
function flushSumviaPageReady() {
  document.documentElement.classList.remove('sv-preloading');
  document.documentElement.classList.add('sv-page-ready');
  while (__svPageReadyQueue.length) {
    const fn = __svPageReadyQueue.shift();
    try { fn(); } catch (_) {}
  }
}

let __sntCatalogSyncPromise = null;

document.addEventListener('DOMContentLoaded', () => {
  initSumviaCountdown();
  __sntCatalogSyncPromise = syncLivePublicCatalog();
  initSumviaPreloader();
  initSumviaMotion();
});

/* Live sync of Circles & Department Heads from backend so Admin edits reflect site-wide */
async function syncLivePublicCatalog() {
  try {
    const res = await fetch(`${SNT_API_BASE}/public/catalog`);
    if (!res.ok) return;
    const data = await res.json();

    if (Array.isArray(data.circles) && data.circles.length && typeof SNT_CIRCLES !== 'undefined') {
      SNT_CIRCLES.length = 0;
      data.circles.forEach((c) => {
        SNT_CIRCLES.push({
          id: c.slug,
          unionId: c.union_key,
          union: c.union_key,
          unionName: c.union_name,
          name: c.name,
          type: c.circle_type || 'СНГ',
          level: c.level || 'Клінічна практика (4–6 курси)',
          head: c.head_of_dept || '',
          supervisor: c.supervisor || '',
          elder: c.elder_display || c.elder_name,
          elderTelegram: c.elder_telegram_url || 'https://t.me/GurtkyNMU',
          base: c.clinical_base || '',
          schedule: c.schedule || 'Щомісяця за графіком кафедри',
          description: c.description || '',
          desc: c.description || ''
        });
      });
    }

    if (Array.isArray(data.news) && data.news.length && typeof SNT_NEWS !== 'undefined') {
      SNT_NEWS.length = 0;
      data.news.forEach((n) => {
        SNT_NEWS.push({
          id: n.slug,
          title: n.title,
          category: n.category,
          categoryLabel: n.category_label,
          date: n.date_label,
          image: n.image_url,
          lead: n.lead,
          contentHtml: n.content_html,
          ctaText: n.cta_text || 'Детальніше про СНТ',
          ctaUrl: n.cta_url || 'events.html'
        });
      });
      if (typeof initNewsViews === 'function') {
        initNewsViews();
        if (typeof window.observeSumviaReveals === 'function') {
          window.observeSumviaReveals(document.getElementById('home-news-grid') || document.getElementById('archive-news-grid') || document);
        }
      }
    }

    if (Array.isArray(data.officials) && typeof SNT_DEPARTMENTS !== 'undefined') {
      data.officials
        .filter((o) => o.category === 'department' && o.ref_key)
        .forEach((o) => {
          const dept = SNT_DEPARTMENTS.find((d) => d.id === o.ref_key);
          if (dept) {
            dept.headPerson = o.course_faculty ? `${o.full_name} (${o.course_faculty})` : o.full_name;
            if (o.telegram_handle) {
              dept.headHandle = o.telegram_handle.startsWith('@') ? o.telegram_handle : '@' + o.telegram_handle.replace(/^https?:\/\/t\.me\//, '');
              dept.headTelegram = `https://t.me/${dept.headHandle.replace(/^@/, '')}`;
            }
            if (o.email) dept.headEmail = o.email;
          }
        });
    }

    // Re-render live catalog, circle profile, or join selects if present on the current page
    if (typeof initCirclesCatalog === 'function' && document.getElementById('circles-grid')) {
      initCirclesCatalog();
    }
    if (typeof initSingleCirclePage === 'function' && document.getElementById('circle-profile-root')) {
      initSingleCirclePage();
    }
    if (typeof initDualRegistrationPage === 'function' && document.getElementById('join-page-root')) {
      initDualRegistrationPage();
    }
  } catch (_) {}
}

/* ==========================================================================
   12. SUMVIA CINEMATIC ENTRANCE PRELOADER (SLOW-NET ASSET SHIELD)
   ========================================================================== */
function initSumviaPreloader() {
  const preloader = document.getElementById('sumvia-preloader');
  if (!preloader) {
    if (window.__svPreloaderFailsafe) clearTimeout(window.__svPreloaderFailsafe);
    flushSumviaPageReady();
    return;
  }

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFast = preloader.dataset.mode === 'fast' || reduced;
  const statusEl = document.getElementById('sv-preloader-status');
  const pctEl = document.getElementById('sv-preloader-percent');
  const fillEl = document.getElementById('sv-preloader-fill');

  const startTs = performance.now();
  const minDuration = reduced ? 650 : (isFast ? 620 : 1750);
  const maxDuration = reduced ? 3200 : (isFast ? 2800 : 5200);

  let targetPct = 26;
  let displayPct = 4;
  let stageLabel = isFast ? 'ПЕРЕХІД ТА ПІДГОТОВКА РОЗДІЛУ...' : 'ПІДГОТОВКА ПОРТАЛУ ТА ШРИФТІВ...';
  let readinessComplete = false;
  let finished = false;

  const setMilestone = (pct, label) => {
    if (pct > targetPct) targetPct = pct;
    if (label) stageLabel = label;
  };

  // Real background readiness promises (fonts + critical images + window.load + live catalog race)
  const fontsPromise = (document.fonts && document.fonts.ready)
    ? document.fonts.ready.catch(() => {})
    : Promise.resolve();

  const windowLoadPromise = document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));

  const criticalImagesPromise = (() => {
    const imgs = Array.from(document.querySelectorAll('img')).slice(0, 10);
    if (!imgs.length) return Promise.resolve();
    const checks = imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => {
          if (typeof img.decode === 'function') img.decode().catch(() => {}).finally(resolve);
          else resolve();
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    });
    return Promise.all(checks);
  })();

  const catalogRace = __sntCatalogSyncPromise
    ? Promise.race([
        __sntCatalogSyncPromise.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, isFast ? 650 : 1500))
      ])
    : Promise.resolve();

  fontsPromise.then(() => setMilestone(54, 'ЗАВАНТАЖЕННЯ МЕДІА ТА ОФОРМЛЕННЯ...'));
  Promise.all([windowLoadPromise, criticalImagesPromise]).then(() => {
    setMilestone(84, 'СИНХРОНІЗАЦІЯ КАТАЛОГУ ГУРТКІВ...');
  });

  const allAssetsReady = Promise.all([
    fontsPromise,
    windowLoadPromise,
    criticalImagesPromise,
    catalogRace
  ]);

  const hardCap = new Promise((resolve) => setTimeout(resolve, maxDuration));

  Promise.race([allAssetsReady, hardCap]).then(() => {
    readinessComplete = true;
    setMilestone(100, 'ГОТОВО ДО РОБОТИ');
  });

  function beginExit() {
    if (finished) return;
    finished = true;
    if (window.__svPreloaderFailsafe) clearTimeout(window.__svPreloaderFailsafe);
    if (pctEl) pctEl.textContent = '100%';
    if (fillEl) fillEl.style.transform = 'scaleX(1)';
    if (statusEl) statusEl.textContent = 'ГОТОВО ДО РОБОТИ';

    try { sessionStorage.setItem('kysil_intro_seen', '1'); } catch (_) {}

    setTimeout(() => {
      preloader.classList.add('sv-preloader--revealing');
      setTimeout(() => {
        preloader.classList.add('sv-preloader--done');
        flushSumviaPageReady();
        setTimeout(() => {
          if (preloader.parentNode) preloader.remove();
        }, 1250);
      }, 240);
    }, isFast ? 90 : 170);
  }

  function tick(now) {
    if (finished) return;
    const elapsed = now - startTs;

    // Gentle steady creep while real assets load so slow-net users always see live motion
    const timeFloor = Math.min(92, (elapsed / Math.max(minDuration, 900)) * 78);
    const goal = readinessComplete && elapsed >= minDuration
      ? 100
      : Math.min(95, Math.max(targetPct, timeFloor));

    const easeStep = goal === 100 ? 0.16 : 0.085;
    displayPct += (goal - displayPct) * easeStep;
    if (goal === 100 && displayPct > 99.3) displayPct = 100;

    const shown = Math.min(100, Math.round(displayPct));
    if (pctEl) pctEl.textContent = `${String(shown).padStart(2, '0')}%`;
    if (fillEl) fillEl.style.transform = `scaleX(${Math.max(0.02, displayPct / 100)})`;
    if (statusEl && statusEl.textContent !== stageLabel) statusEl.textContent = stageLabel;

    if (readinessComplete && elapsed >= minDuration && shown >= 100) {
      beginExit();
      return;
    }

    if (elapsed >= maxDuration + 400) {
      beginExit();
      return;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

/* ==========================================================================
   13. SUMVIA HEAVY MOTION ENGINE (SCROLL-DRIVEN PARALLAX, REVEALS, MAGNETICS)
   ========================================================================== */
function initSumviaMotion() {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Compositor-Only Reading Progress Bar (Native CSS Scroll-Timeline + JS scaleX Fallback)
  const bar = document.createElement('div');
  bar.className = 'sumvia-scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  const supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline', 'scroll()');
  const header = document.querySelector('.site-header');

  let scrollTicking = false;
  let lastScrollY = window.scrollY;
  let scrollVelocity = 0;

  const updateScrollState = () => {
    scrollTicking = false;
    const y = window.scrollY;
    scrollVelocity = Math.min(120, Math.abs(y - lastScrollY));
    lastScrollY = y;

    if (header) header.classList.toggle('is-scrolled', y > 28);

    if (!supportsScrollTimeline) {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / max));
      bar.style.transform = `scaleX(${ratio})`;
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollState);
    }
  }, { passive: true });
  updateScrollState();

  // 2. Ticker Band Accessible Pause Button + Kinetic Scroll-Velocity Boost
  const tickerBand = document.querySelector('.sumvia-ticker-band');
  const tickerTrack = document.querySelector('.sumvia-ticker-track');
  const tickerPauseBtn = document.getElementById('ticker-pause-btn');
  let tickerPaused = reduced;

  if (tickerBand && tickerPauseBtn) {
    const syncTickerPause = () => {
      tickerBand.classList.toggle('is-paused', tickerPaused);
      tickerPauseBtn.innerHTML = tickerPaused ? SV_SVG_PLAY : SV_SVG_PAUSE;
      tickerPauseBtn.setAttribute('aria-label', tickerPaused ? 'Відновити біжучий рядок' : 'Призупинити біжучий рядок');
      tickerPauseBtn.title = tickerPaused ? 'Відтворити' : 'Пауза';
    };
    tickerPauseBtn.addEventListener('click', () => {
      tickerPaused = !tickerPaused;
      syncTickerPause();
    });
    syncTickerPause();
  }

  if (!reduced && tickerTrack && typeof tickerTrack.getAnimations === 'function') {
    let curRate = 1;
    let kineticRaf = null;
    const stepTickerRate = () => {
      const anim = tickerTrack.getAnimations()[0];
      if (anim && !tickerPaused) {
        const targetRate = 1 + Math.min(2.2, scrollVelocity * 0.032);
        curRate += (targetRate - curRate) * 0.12;
        scrollVelocity *= 0.86;
        try { anim.playbackRate = Number(curRate.toFixed(3)); } catch (_) {}
      }
      if (Math.abs(curRate - 1) > 0.015 || scrollVelocity > 0.5) {
        kineticRaf = requestAnimationFrame(stepTickerRate);
      } else {
        if (anim) { try { anim.playbackRate = 1; } catch (_) {} }
        kineticRaf = null;
      }
    };
    window.addEventListener('scroll', () => {
      if (!kineticRaf && !tickerPaused) kineticRaf = requestAnimationFrame(stepTickerRate);
    }, { passive: true });
  }

  if (reduced || !('IntersectionObserver' in window)) return;

  // 3. Heavy Sustained Editorial Scroll-Reveals (Cards, Masked Headings, Photo Curtain Wipes)
  const revealIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          el.classList.add('sv-visible');
          el.querySelectorAll('.sv-reveal-photo, .sv-reveal-mask').forEach((child) => {
            child.classList.add('sv-visible');
            revealIo.unobserve(child);
          });
          revealIo.unobserve(el);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px 70px 0px' }
  );

  const revealCardSelectors = [
    '.section-header',
    '.nmu-news-card',
    '.dual-join-card',
    '.union-nav-card',
    '.partner-logo-item',
    '.tree-card',
    '.pillar-card',
    '.doc-card',
    '.structure-card',
    '.event-subcard',
    '.conf-hero-card',
    '.sumvia-countdown-bar',
    '.sumvia-red-cta',
    '.history-hero-box',
    '.cnkk-banner',
    '.journal-container',
    '.calc-card',
    '.circle-block-card'
  ];

  const revealMaskSelectors = [
    '.section-title',
    '.sumvia-red-cta-title',
    '.journal-heading',
    '.conf-title-large'
  ];

  const revealPhotoSelectors = [
    '.nmu-news-thumb',
    '.history-portrait-wrap',
    '.article-cover'
  ];

  function bindReveals(root = document) {
    const foldLimit = window.innerHeight * 0.94;

    root.querySelectorAll('.section-head-split').forEach((el) => {
      if (el.dataset.svBound) return;
      el.dataset.svBound = '1';
      if (el.getBoundingClientRect().top < foldLimit) return;
      el.classList.add('sv-reveal-header');
      revealIo.observe(el);
    });

    root.querySelectorAll(revealMaskSelectors.join(',')).forEach((el) => {
      if (el.dataset.svBound) return;
      el.dataset.svBound = '1';
      if (el.getBoundingClientRect().top < foldLimit) return;
      el.classList.add('sv-reveal-mask');
      revealIo.observe(el);
    });

    root.querySelectorAll(revealPhotoSelectors.join(',')).forEach((el) => {
      if (el.dataset.svBound) return;
      el.dataset.svBound = '1';
      if (el.getBoundingClientRect().top < foldLimit) return;
      el.classList.add('sv-reveal-photo');
      const card = el.closest('.nmu-news-card');
      if (card && card.parentElement) {
        const idx = Array.from(card.parentElement.children).indexOf(card);
        el.style.setProperty('--sv-delay', `${Math.min(Math.max(0, idx) * 95, 480)}ms`);
      }
      revealIo.observe(el);
    });

    root.querySelectorAll(revealCardSelectors.join(',')).forEach((el) => {
      if (el.dataset.svBound) return;
      el.dataset.svBound = '1';
      if (el.getBoundingClientRect().top < foldLimit) return;
      el.classList.add('sv-reveal');
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
      const idx = Math.max(0, siblings.indexOf(el));
      el.style.setProperty('--sv-delay', `${Math.min(idx * 95, 570)}ms`);
      revealIo.observe(el);
    });
  }

  window.observeSumviaReveals = bindReveals;
  bindReveals(document);

  // Safety sweep on scroll/hashchange so fast scrolling or anchor jumps never leave an element hidden
  const sweepAboveFold = () => {
    const limit = window.innerHeight * 0.98;
    document.querySelectorAll('.sv-reveal:not(.sv-visible), .sv-reveal-header:not(.sv-visible), .sv-reveal-mask:not(.sv-visible), .sv-reveal-photo:not(.sv-visible)').forEach((el) => {
      if (el.getBoundingClientRect().top < limit) {
        el.classList.add('sv-visible');
        revealIo.unobserve(el);
      }
    });
  };
  window.addEventListener('scroll', sweepAboveFold, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(sweepAboveFold, 120));

  // 4. Hero Depth Parallax + Cross-Browser View-Timeline Parallax Fallback
  const heroOrb = document.querySelector('.sv-hero-orb');
  const heroOrbit1 = document.querySelector('.sv-orbit-1');
  const heroOrbit2 = document.querySelector('.sv-orbit-2');
  const heroSectionEl = document.querySelector('.hero-slider-section');

  const supportsViewTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const footerWordmark = document.querySelector('.sumvia-footer-wordmark');
  const footerSun = document.querySelector('.sumvia-footer-sun');
  const footerLetters = document.querySelector('.sumvia-footer-letters');

  let parallaxRaf = null;
  const runScrollParallax = () => {
    parallaxRaf = null;
    const vh = window.innerHeight || 800;

    if (heroSectionEl && (heroOrb || heroOrbit1)) {
      const r = heroSectionEl.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const progress = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height)));
        if (heroOrb) heroOrb.style.translate = `0 ${Math.round(progress * 74)}px`;
        if (heroOrbit1) heroOrbit1.style.translate = `${Math.round(progress * -32)}px ${Math.round(progress * 48)}px`;
        if (heroOrbit2) heroOrbit2.style.translate = `${Math.round(progress * 26)}px ${Math.round(progress * 28)}px`;
      }
    }

    // Fallback for browsers without native CSS Scroll-Driven view() timelines
    if (!supportsViewTimeline && footerWordmark && footerSun && footerLetters) {
      const fr = footerWordmark.getBoundingClientRect();
      if (fr.top < vh && fr.bottom > 0) {
        const p = Math.max(0, Math.min(1, (vh - fr.top) / (vh * 0.72)));
        footerSun.style.translate = `0 ${Math.round((1 - p) * 70)}px`;
        footerLetters.style.translate = `0 ${Math.round((1 - p) * 32)}px`;
      }
    }
  };

  window.addEventListener('scroll', () => {
    if (!parallaxRaf) parallaxRaf = requestAnimationFrame(runScrollParallax);
  }, { passive: true });
  runScrollParallax();

  // 5. Heavy Tactile Desktop Interactions (Magnetic Pill CTAs + 3D Architectural Tilt)
  if (finePointer) {
    document.querySelectorAll('.btn-hero-main, .btn-hero-secondary, .slider-arrow-btn, .link-view-all').forEach((btn) => {
      btn.classList.add('sv-magnetic');
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        btn.classList.add('is-magnet-active');
        btn.style.setProperty('--mag-x', `${(relX * 12).toFixed(1)}px`);
        btn.style.setProperty('--mag-y', `${(relY * 10).toFixed(1)}px`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.classList.remove('is-magnet-active');
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      });
    });

    document.querySelectorAll('.hero-main-card, .dual-join-card, .conf-hero-card, .sumvia-red-cta').forEach((card) => {
      card.classList.add('sv-tilt-card');
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const nx = (x / Math.max(1, rect.width)) - 0.5;
        const ny = (y / Math.max(1, rect.height)) - 0.5;
        card.classList.add('is-tilting');
        card.style.setProperty('--tilt-rx', `${(-ny * 5.2).toFixed(2)}deg`);
        card.style.setProperty('--tilt-ry', `${(nx * 5.2).toFixed(2)}deg`);
        card.style.setProperty('--spot-x', `${x.toFixed(0)}px`);
        card.style.setProperty('--spot-y', `${y.toFixed(0)}px`);
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--tilt-rx', '0deg');
        card.style.setProperty('--tilt-ry', '0deg');
      });
    });
  }

  // 6. Sustained Sumvia Number Count-Up (1650ms Expo Deceleration, Synced after Preloader)
  function animateNumberEl(el) {
    if (el.dataset.svCounted) return;
    el.dataset.svCounted = '1';
    const raw = el.textContent.trim();
    const match = raw.match(/^(\d+(?:\s\d+)*)(\s*.*)$/);
    if (!match) return;
    const targetVal = parseInt(match[1].replace(/\s+/g, ''), 10);
    const suffix = match[2] || '';
    if (!Number.isFinite(targetVal) || targetVal <= 1) return;
    const useSpace = match[1].includes(' ');
    const startVal = targetVal >= 1800 && targetVal <= 2100 ? Math.max(0, targetVal - 145) : 0;
    const start = performance.now();
    const dur = 1650;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const cur = Math.round(startVal + (targetVal - startVal) * eased);
      const formatted = useSpace ? cur.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(cur);
      el.textContent = `${formatted}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const numIo = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        numIo.unobserve(entry.target);
        animateNumberEl(entry.target);
      });
    },
    { threshold: 0.2 }
  );

  onSumviaPageReady(() => {
    setTimeout(() => {
      document.querySelectorAll('.bento-kpi-value, .stat-num, .feature-number').forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          animateNumberEl(el);
        } else {
          numIo.observe(el);
        }
      });
    }, 320);
  });
}

window.handleCabinetLogin = handleCabinetLogin;
window.logoutCabinet = logoutCabinet;
window.refreshCabinetData = refreshCabinetData;
window.saveMyProfile = saveMyProfile;
window.updateAppStatus = updateAppStatus;
window.submitMonthlyReport = submitMonthlyReport;
window.fillRandomPassword = fillRandomPassword;
window.adminCreateUser = adminCreateUser;
window.filterAdminUsers = filterAdminUsers;
window.openUserQrModal = openUserQrModal;
window.toggleUserActive = toggleUserActive;
window.resetUserPassword = resetUserPassword;
window.deleteUserAccount = deleteUserAccount;
window.switchDirectoryTab = switchDirectoryTab;
window.renderAdminCirclesList = renderAdminCirclesList;
window.renderAdminOfficialsList = renderAdminOfficialsList;
window.openCircleEditor = openCircleEditor;
window.saveAdminCircle = saveAdminCircle;
window.deleteAdminCircle = deleteAdminCircle;
window.openOfficialEditor = openOfficialEditor;
window.saveAdminOfficial = saveAdminOfficial;
window.deleteAdminOfficial = deleteAdminOfficial;
window.renderAdminNewsList = renderAdminNewsList;
window.openNewsEditor = openNewsEditor;
window.uploadNewsCoverPhoto = uploadNewsCoverPhoto;
window.saveAdminNews = saveAdminNews;
window.deleteAdminNews = deleteAdminNews;
window.issueQrCertificate = issueQrCertificate;
window.uploadAnnualPlanFile = uploadAnnualPlanFile;
window.exportSummaryExcel = exportSummaryExcel;
window.copyToClipboard = copyToClipboard;
window.showToast = showToast;

if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
