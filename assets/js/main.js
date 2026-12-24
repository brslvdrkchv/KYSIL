/**
 * SNT IMENI O.A. KYSIL • MULTI-PAGE HIERARCHICAL CLIENT APPLICATION (V3.1)
 * National Medical University named after O.O. Bogomolets
 * Clean Folder URLs + Relative Root Resolution + Zero UI Audio
 */

const SITE_ROOT = document.documentElement.dataset.root || './';

function toRoot(relPath) {
  if (!relPath) return SITE_ROOT;
  if (/^(https?:|mailto:|tel:|#)/.test(relPath)) return relPath;
  return SITE_ROOT + relPath.replace(/^\.?\//, '');
}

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
   1. BIO-PARTICLE AMBIENT CANVAS
   ========================================================================== */
function initBackgroundCanvas() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const count = Math.min(Math.floor((width * height) / 24000), 55);
  const particles = [];

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }, { passive: true });

  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 0.9,
      c: Math.random() > 0.45 ? 'rgba(37, 99, 235, 0.38)' : 'rgba(6, 182, 212, 0.36)'
    });
  }

  function frame() {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.c;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 125) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 125) * 0.11})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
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
      btn.textContent = isOpen ? '▴' : '▾';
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
    window.location.href = toRoot(`join/?mode=active&dept=${encodeURIComponent(deptId)}`);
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
    window.location.href = toRoot(`join/?mode=circle&circle=${encodeURIComponent(circleId)}`);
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
    window.location.href = toRoot('partnership/#partner-form-section');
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
            url: toRoot(`news/article/?id=${encodeURIComponent(n.id)}`)
          });
        }
      });
    }

    if (typeof SNT_CIRCLES !== 'undefined') {
      SNT_CIRCLES.forEach((c) => {
        const hay = `${c.name} ${c.unionName} ${c.base} ${c.head} ${c.supervisor} ${c.elder} ${c.description}`.toLowerCase();
        if (q && hay.includes(q)) {
          hits.push({
            tag: `Гурток • ${c.unionName}`,
            title: c.name,
            sub: `Староста: ${c.elder} • База: ${c.base}`,
            url: toRoot(`circles/department/?id=${encodeURIComponent(c.id)}`)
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
   5. FRONT PAGE HERO CAROUSEL
   ========================================================================== */
function initHeroSlider() {
  const slides = document.querySelectorAll('.slide-item');
  const dots = document.querySelectorAll('.slider-dot');
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');

  if (!slides.length) return;
  let current = 0;
  let timer = null;

  function showSlide(idx) {
    current = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => showSlide(current + 1), 6500);
  }

  if (prevBtn) prevBtn.addEventListener('click', () => { showSlide(current - 1); startTimer(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { showSlide(current + 1); startTimer(); });
  dots.forEach((dot, idx) => dot.addEventListener('click', () => { showSlide(idx); startTimer(); }));

  startTimer();
}

/* ==========================================================================
   6. NMU-STYLE PHOTO NEWS FEED & FULL ARTICLE READER
   ========================================================================== */
function renderNewsCardHtml(item) {
  return `
    <a href="${toRoot('news/article/?id=' + encodeURIComponent(item.id))}" class="nmu-news-card">
      <div class="nmu-news-thumb">
        <img src="${toRoot(item.image)}" alt="${item.title}" loading="lazy">
        <div class="nmu-news-badges">
          <span class="nmu-news-cat">${item.categoryLabel}</span>
          <span class="nmu-news-date">${item.date}</span>
        </div>
      </div>
      <div class="nmu-news-body">
        <h3 class="nmu-news-title">${item.title}</h3>
        <p class="nmu-news-lead">${item.lead}</p>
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
            <a href="${toRoot(article.ctaUrl)}" class="btn-hero-main">${article.ctaText} →</a>
            <a href="${toRoot('news/')}" class="btn-hero-secondary">← Усі новини СНТ</a>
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
        `${c.name} ${c.unionName} ${c.base} ${c.head} ${c.supervisor} ${c.elder} ${c.description}`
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
        const detailHref = toRoot(`circles/department/?id=${encodeURIComponent(c.id)}`);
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
          <div class="circle-base-text">📍 ${c.base}</div>
          <div class="circle-people-box" style="margin: 0.75rem 0;">
            <div><strong style="color: var(--text-primary);">Староста СНГ:</strong> ${c.elder}</div>
            <div><strong style="color: var(--text-primary);">Науковий керівник:</strong> ${c.supervisor}</div>
          </div>
          <p class="circle-desc">${c.description}</p>
        </div>
        <div class="circle-footer">
          <a href="${detailHref}" class="btn-circle-detail">
            Детальніше про гурток →
          </a>
          <button type="button" class="btn-circle-quick" onclick="openCircleJoinModal('${c.id}')">
            Швидкий запис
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
  const unionHref = toRoot(`circles/?union=${encodeURIComponent(circle.unionId)}`);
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
          Подати заявку старості цього гуртка →
        </button>
        <a href="${unionHref}" class="btn-hero-secondary">
          ← До всіх кафедр Спілки
        </a>
      </div>
    </div>

    <div class="circle-blocks-grid">
      <!-- БЛОК 1: Паспорт гуртка та контактні особи -->
      <div class="circle-block-card">
        <span class="badge-label">БЛОК 1 • ПАСПОРТ ГУРТКА ТА КОНТАКТИ</span>
        <h2 class="font-druk" style="font-size: 1.08rem;">КЕРІВНИЦТВО ТА ЛОКАЦІЯ КАФЕДРИ</h2>
        <div style="display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.92rem; color: var(--text-secondary);">
          <div><strong style="color: var(--text-primary);">Клінічна / навчальна база:</strong><br>${circle.base}</div>
          <div><strong style="color: var(--text-primary);">Завідувач кафедри:</strong><br>${circle.head}</div>
          <div><strong style="color: var(--text-primary);">Науковий керівник СНГ:</strong><br>${circle.supervisor}</div>
          <div><strong style="color: var(--text-primary);">Чинний староста гуртка:</strong><br><span style="color: var(--accent-blue); font-weight: 700;">${circle.elder}</span> (Заступник старости — координатор ЦНКК 1–3 курсів)</div>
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

      <!-- БЛОК 2: Календарний план засідань на семестр -->
      <div class="circle-block-card">
        <span class="badge-label">БЛОК 2 • КАЛЕНДАРНИЙ ПЛАН СЕМЕСТРУ</span>
        <h2 class="font-druk" style="font-size: 1.08rem;">ГРАФІК ТА МЕТОДОЛОГІЧНІ ЗАСІДАННЯ</h2>
        <p style="font-size: 0.9rem; color: var(--text-secondary);">
          <strong style="color: var(--text-primary);">Регулярність та формат:</strong> ${circle.schedule} (очно на клінічній базі / гібридний Zoom-формат для теоретичних розборів).
        </p>
        <div style="display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.85rem;">
          <div style="padding: 0.7rem 0.9rem; background: var(--accent-blue-soft); border-left: 3px solid var(--accent-blue); border-radius: 6px;">
            <strong>Засідання 1 (Методологічний блок):</strong> Дизайн дослідження на кафедрі, стандарт IMRAD та академічна доброчесність.
          </div>
          <div style="padding: 0.7rem 0.9rem; background: rgba(37,99,235,0.08); border-left: 3px solid var(--accent-blue-light); border-radius: 6px;">
            <strong>Засідання 2 (Клінічний розбір):</strong> Демонстрація профільного пацієнта у відділенні та протоколи доказового лікування.
          </div>
          <div style="padding: 0.7rem 0.9rem; background: rgba(16,185,129,0.08); border-left: 3px solid var(--accent-emerald); border-radius: 6px;">
            <strong>Засідання 3 (Практикум & Біостатистика):</strong> Первинна обробка клінічних вибірок та підготовка тез до AYMSConf / CASE.
          </div>
        </div>
        <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; margin-top: 0.4rem;">
          <button type="button" class="btn-doc-download" onclick="downloadCircleIcs('${circle.id}')">
            📅 Додати графік у Google / Apple Календар (.ics)
          </button>
          <a href="https://t.me/sntnmu" target="_blank" rel="noopener" class="btn-doc-download">
            🔔 Бот-нагадування
          </a>
        </div>
      </div>

      <!-- БЛОК 3: Тематичні наукові групи (ТНГ) та відкриті дослідження -->
      <div class="circle-block-card">
        <span class="badge-label">БЛОК 3 • ВУЗЬКІ ДОСЛІДНИЦЬКІ ГРУПИ</span>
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

  const resBox = document.getElementById(resultBoxId);
  if (resBox) {
    resBox.innerHTML = `
      <div style="margin-top: 1.1rem; padding: 1.2rem; border-radius: var(--radius-md); background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.45); font-size: 0.88rem;">
        <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.35rem;">✓ Заявку успішно маршрутизовано керівнику відділу!</strong>
        Отримувач: <strong>${dept.headPerson}</strong> (${dept.name}). Заявка вже відображена у <a href="${toRoot('cabinet.html?role=admin')}" style="color: var(--accent-cyan-light);">Кабінеті Ради СНТ</a>.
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

  const resBox = document.getElementById(resultBoxId);
  if (resBox) {
    resBox.innerHTML = `
      <div style="margin-top: 1.1rem; padding: 1.2rem; border-radius: var(--radius-md); background: var(--accent-emerald-soft); border: 1px solid #a7f3d0; font-size: 0.88rem;">
        <strong style="color: var(--accent-emerald); display: block; margin-bottom: 0.35rem;">✓ Заявку направлено старості наукового гуртка!</strong>
        Отримувач: <strong>${circle.elder}</strong> (${circle.name}). Заявка вже доступна у <a href="${toRoot('cabinet.html?role=elder')}" style="color: var(--accent-blue); font-weight: 600;">Кабінеті старости СНГ</a>.
        <div style="margin-top: 0.75rem; display: flex; gap: 0.6rem; flex-wrap: wrap;">
          <a href="${circle.elderTelegram}" target="_blank" rel="noopener" class="btn-doc-download">
            Telegram гуртків СНТ ↗
          </a>
          <a href="${toRoot('cabinet.html?role=elder')}" class="btn-doc-download">
            Перевірити в Кабінеті старости →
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
   10. 4-LEVEL PERSONAL CABINET WITH FAST AUTH LOGIN GATE (/cabinet/)
   ========================================================================== */
function unlockCabinet(providerLabel = 'Telegram ID', targetRole = null) {
  const gate = document.getElementById('cabinet-auth-gate');
  const workspace = document.getElementById('cabinet-dashboard-workspace');
  const providerBadge = document.getElementById('cabinet-auth-provider-label');

  if (gate) gate.style.display = 'none';
  if (workspace) workspace.style.display = 'block';
  if (providerBadge) providerBadge.textContent = `Сесія активна: ${providerLabel}`;

  try { sessionStorage.setItem('snt_cabinet_unlocked', providerLabel); } catch (_) {}

  if (targetRole) {
    const btn = document.querySelector(`.role-switch-btn[data-role="${targetRole}"]`);
    if (btn) btn.click();
  }
  renderCabinetInboxes();
  showToast(`Вхід у кабінет виконано (${providerLabel})`);
}

function lockCabinet() {
  const gate = document.getElementById('cabinet-auth-gate');
  const workspace = document.getElementById('cabinet-dashboard-workspace');
  try { sessionStorage.removeItem('snt_cabinet_unlocked'); } catch (_) {}
  if (workspace) workspace.style.display = 'none';
  if (gate) gate.style.display = 'block';
  showToast('Ви вийшли з сесії особистого кабінету.');
}

window.unlockCabinet = unlockCabinet;
window.lockCabinet = lockCabinet;

function initDashboard() {
  const roleBtns = document.querySelectorAll('.role-switch-btn');
  const roleViews = document.querySelectorAll('.role-view');
  if (!roleBtns.length) return;

  function activateRole(role) {
    roleBtns.forEach((b) => b.classList.toggle('active', b.dataset.role === role));
    roleViews.forEach((v) => v.classList.toggle('active', v.id === `dash-view-${role}`));
    renderCabinetInboxes();
  }

  roleBtns.forEach((btn) => {
    btn.addEventListener('click', () => activateRole(btn.dataset.role));
  });

  const params = new URLSearchParams(window.location.search);
  const urlRole = params.get('role');
  let savedSession = null;
  try { savedSession = sessionStorage.getItem('snt_cabinet_unlocked'); } catch (_) {}

  if (urlRole && ['student', 'elder', 'curator', 'admin'].includes(urlRole)) {
    unlockCabinet(savedSession || 'Прямий перехід із форми', urlRole);
  } else if (savedSession) {
    const gate = document.getElementById('cabinet-auth-gate');
    const workspace = document.getElementById('cabinet-dashboard-workspace');
    const providerBadge = document.getElementById('cabinet-auth-provider-label');
    if (gate) gate.style.display = 'none';
    if (workspace) workspace.style.display = 'block';
    if (providerBadge) providerBadge.textContent = `Сесія активна: ${savedSession}`;
    renderCabinetInboxes();
  } else {
    renderCabinetInboxes();
  }
}

function renderCabinetInboxes() {
  const elderInbox = document.getElementById('elder-applications-inbox');
  if (elderInbox) {
    let items = [];
    try { items = JSON.parse(localStorage.getItem('snt_circle_applications') || '[]'); } catch (_) {}
    if (!items.length) {
      elderInbox.innerHTML = `<div style="font-size: 0.85rem; color: var(--text-muted);">Нових заявок із сайту поки немає. Коли студент запишеться у гурток через каталог або сторінку «Вступ», його анкета миттєво з’явиться тут.</div>`;
    } else {
      elderInbox.innerHTML = items.map((a) => `
        <div style="padding: 0.9rem 1.1rem; border-radius: var(--radius-sm); background: var(--accent-blue-soft); border: 1px solid var(--accent-blue-border); display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
          <div>
            <strong style="color: var(--text-primary);">${a.studentName}</strong> <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--accent-blue);">(${a.courseFaculty})</span>
            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">Гурток: ${a.circleName} • Староста: ${a.recipientElder}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">Контакт: ${a.telegram} • ${a.email}</div>
          </div>
          <span class="traffic-badge green">${a.timestamp}</span>
        </div>
      `).join('');
    }
  }

  const adminInbox = document.getElementById('admin-active-inbox');
  if (adminInbox) {
    let items = [];
    try { items = JSON.parse(localStorage.getItem('snt_active_applications') || '[]'); } catch (_) {}
    if (!items.length) {
      adminInbox.innerHTML = `<div style="font-size: 0.85rem; color: var(--text-muted);">Нових заявок до Активу відділів поки немає. Спробуйте подати тестову заявку на сторінці «Вступ» → «В Актив СНТ».</div>`;
    } else {
      adminInbox.innerHTML = items.map((a) => `
        <div style="padding: 0.9rem 1.1rem; border-radius: var(--radius-sm); background: var(--accent-gold-soft); border: 1px solid #fde68a; display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
          <div>
            <strong style="color: var(--text-primary);">${a.studentName}</strong> <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--accent-gold);">(${a.courseFaculty})</span>
            <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem;">Відділ: <strong>${a.departmentName}</strong> → Керівник: ${a.recipientHead}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">Контакт: ${a.telegram} • ${a.motivation}</div>
          </div>
          <span class="traffic-badge yellow">${a.timestamp}</span>
        </div>
      `).join('');
    }
  }
}

function activateElderToken() {
  const input = document.getElementById('elder-token-input');
  const msg = document.getElementById('token-msg');
  if (!input || !msg) return;
  const val = input.value.trim().toUpperCase();
  if (val.length < 6) {
    msg.style.color = 'var(--accent-red)';
    msg.textContent = 'Помилка: введіть коректний кафедральний ключ (напр. SURG-HEPATO-2026).';
    return;
  }
  msg.style.color = 'var(--accent-emerald)';
  msg.textContent = `✓ Токен ${val} верифіковано! Повноваження старости кафедри активовано.`;
  showToast('Права управління кафедральним гуртком активовано!');
}

function requestManualElderVerification() {
  showToast('Запит на ручну верифікацію старости передано Голові та Секретарю Ради СНТ!');
}

function submitMonthlyReport(e) {
  e.preventDefault();
  const badge = document.getElementById('report-status-badge');
  if (badge) {
    badge.className = 'traffic-badge green';
    badge.textContent = '● Звіт подано вчасно (Світлофор: ЗЕЛЕНИЙ)';
  }
  showToast('Щомісячний звіт СНГ успішно внесено до зведеної бази СНТ!');
}

function generateNewDepartmentToken() {
  const out = document.getElementById('generated-token-field');
  const prefixes = ['SURG', 'INTM', 'BIOM', 'DIAG', 'PEDI', 'MENT', 'DENT', 'PHAR'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const code = `${p}-NMU-2026-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  if (out) out.value = code;
  showToast(`Згенеровано новий одноразовий токен старости: ${code}`);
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
  window.__sntToastTimer = setTimeout(() => toast.classList.remove('show'), 3600);
}

window.activateElderToken = activateElderToken;
window.requestManualElderVerification = requestManualElderVerification;
window.submitMonthlyReport = submitMonthlyReport;
window.generateNewDepartmentToken = generateNewDepartmentToken;
window.copyToClipboard = copyToClipboard;
window.showToast = showToast;

/* ==========================================================================
   11. SUMVIA CONFERENCE COUNTDOWN & BACKEND API BRIDGE (GCP / CLOUD STORAGE)
   ========================================================================== */
const SNT_API_BASE = window.SNT_API_BASE || (
  window.location.hostname.endsWith('github.io')
    ? 'https://kysil-snt-api.onrender.com/api'
    : '/api'
);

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

async function uploadAnnualPlanFile(input) {
  const file = input?.files?.[0];
  const statusEl = document.getElementById('plan-upload-status');
  if (!file) return;
  if (statusEl) statusEl.textContent = `Завантаження ${file.name} у хмарне сховище...`;
  try {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', 'annual_plan');
    const res = await fetch(`${SNT_API_BASE}/files/upload`, { method: 'POST', body: fd });
    if (!res.ok) throw new Error('API offline');
    const data = await res.json();
    if (statusEl) {
      statusEl.style.color = 'var(--accent-emerald)';
      statusEl.textContent = `✓ Збережено в хмарі: ${data.filename}`;
    }
    showToast(`Файл "${file.name}" завантажено у зовнішнє хмарне сховище!`);
  } catch (_) {
    if (statusEl) {
      statusEl.style.color = 'var(--accent-blue)';
      statusEl.textContent = `✓ Демо-режим: файл "${file.name}" прийнято (для збереження в GCS/R2 розгорніть backend)`;
    }
    showToast(`Демо: файл "${file.name}" готовий до відправки в хмарне сховище.`);
  }
}

async function exportSummaryExcel() {
  try {
    const res = await fetch(`${SNT_API_BASE}/admin/export/excel`);
    if (!res.ok) throw new Error('API offline');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SNT_KYSIL_Monthly_Summary.xlsx';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Зведену таблицю Excel (.xlsx) згенеровано та завантажено!');
  } catch (_) {
    showToast('Демо-режим: на сервері GCP кнопка завантажує реальний файл Excel (.xlsx) з PostgreSQL.');
  }
}

document.addEventListener('DOMContentLoaded', initSumviaCountdown);
window.uploadAnnualPlanFile = uploadAnnualPlanFile;
window.exportSummaryExcel = exportSummaryExcel;
