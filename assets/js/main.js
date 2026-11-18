/**
 * SNT IMENI KYSIL • INTERACTIVE CLIENT APPLICATION (V2 SPECIFICATION)
 * National Medical University named after O.O. Bogomolets
 */

document.addEventListener('DOMContentLoaded', () => {
  initBackgroundCanvas();
  initHeroSlider();
  initSubTabs();
  initCirclesCatalog();
  initSampleSizeCalculator();
  initImradAccordion();
  initDashboard();
  initModals();
  initAudioFx();
  initNavScroll();
});

/* ==========================================================================
   1. NEURAL / BIO-PARTICLE BACKGROUND CANVAS
   ========================================================================== */
function initBackgroundCanvas() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const particles = [];
  const particleCount = Math.min(Math.floor((width * height) / 18000), 75);
  const maxDistance = 140;

  const mouse = { x: null, y: null, radius: 120 };

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.45;
      this.vy = (Math.random() - 0.5) * 0.45;
      this.radius = Math.random() * 2 + 1;
      this.color = Math.random() > 0.4 ? 'rgba(37, 99, 235, ' : 'rgba(6, 182, 212, ';
      this.alpha = Math.random() * 0.5 + 0.2;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;

      if (mouse.x !== null && mouse.y !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < mouse.radius) {
          const force = (mouse.radius - dist) / mouse.radius;
          this.x -= (dx / dist) * force * 1.5;
          this.y -= (dy / dist) * force * 1.5;
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.color + this.alpha + ')';
      ctx.fill();
    }
  }

  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();

      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDistance) {
          const opacity = (1 - dist / maxDistance) * 0.22;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(59, 130, 246, ${opacity})`;
          ctx.lineWidth = 0.8;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

/* ==========================================================================
   2. DYNAMIC HERO SLIDER (INTERACTIVE CAROUSEL)
   ========================================================================== */
function initHeroSlider() {
  const slides = document.querySelectorAll('.slide-item');
  const dots = document.querySelectorAll('.slider-dot');
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');

  if (!slides.length) return;

  let currentSlide = 0;
  let slideInterval = null;

  function showSlide(index) {
    slides.forEach((s) => s.classList.remove('active'));
    dots.forEach((d) => d.classList.remove('active'));

    currentSlide = (index + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    if (dots[currentSlide]) dots[currentSlide].classList.add('active');
  }

  function next() {
    showSlide(currentSlide + 1);
  }

  function prev() {
    showSlide(currentSlide - 1);
  }

  function startAutoPlay() {
    stopAutoPlay();
    slideInterval = setInterval(next, 6000);
  }

  function stopAutoPlay() {
    if (slideInterval) clearInterval(slideInterval);
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      playUiSound('click');
      next();
      startAutoPlay();
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      playUiSound('click');
      prev();
      startAutoPlay();
    });
  }

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      playUiSound('click');
      showSlide(idx);
      startAutoPlay();
    });
  });

  const sliderTrack = document.querySelector('.slider-track');
  if (sliderTrack) {
    sliderTrack.addEventListener('mouseenter', stopAutoPlay);
    sliderTrack.addEventListener('mouseleave', startAutoPlay);
  }

  startAutoPlay();
}

/* ==========================================================================
   3. SUB-TABS LOGIC (ПРО СНТ & НАУКОВИЙ ХАБ)
   ========================================================================== */
function initSubTabs() {
  const tabBars = document.querySelectorAll('.subtabs-bar');

  tabBars.forEach((bar) => {
    const buttons = bar.querySelectorAll('.subtab-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const parentSection = bar.closest('section');
        if (!parentSection || !targetId) return;

        playUiSound('click');

        // Toggle buttons in this bar
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        // Toggle panes in this section
        const panes = parentSection.querySelectorAll('.tab-pane');
        panes.forEach((p) => p.classList.remove('active'));

        const targetPane = document.getElementById(targetId);
        if (targetPane) targetPane.classList.add('active');
      });
    });
  });
}

/* ==========================================================================
   4. CIRCLES CATALOG (SMART SEARCH, MULTI-FILTER, DETAIL MODAL)
   ========================================================================== */
function initCirclesCatalog() {
  const container = document.getElementById('circles-grid');
  const searchInput = document.getElementById('circle-search');
  const countBadge = document.getElementById('circles-count');
  const unionButtons = document.querySelectorAll('.filter-union-btn');
  const levelSelect = document.getElementById('filter-level');
  const typeSelect = document.getElementById('filter-type');

  if (!container || typeof SNT_CIRCLES === 'undefined') return;

  let currentUnion = 'all';
  let currentLevel = 'all';
  let currentType = 'all';
  let searchQuery = '';

  function render() {
    const query = searchQuery.toLowerCase().trim();

    const filtered = SNT_CIRCLES.filter((item) => {
      const matchUnion = currentUnion === 'all' || item.unionId === currentUnion;
      const matchLevel =
        currentLevel === 'all' ||
        (currentLevel === 'start' && item.level.includes('1–3')) ||
        (currentLevel === 'clinical' && item.level.includes('4–6'));
      const matchType = currentType === 'all' || item.type === currentType;

      const matchSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.unionName.toLowerCase().includes(query) ||
        item.base.toLowerCase().includes(query) ||
        item.head.toLowerCase().includes(query) ||
        item.supervisor.toLowerCase().includes(query) ||
        item.elder.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return matchUnion && matchLevel && matchType && matchSearch;
    });

    if (countBadge) {
      countBadge.textContent = `Знайдено: ${filtered.length} із ${SNT_CIRCLES.length} кафедр`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
          <p style="font-family: var(--font-druk); font-size: 1.1rem; color: #ffffff; margin-bottom: 0.5rem;">
            Гуртків не знайдено
          </p>
          <p style="font-size: 0.9rem;">Спробуйте змінити фільтри або пошуковий запит</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map(
        (c) => `
        <div class="circle-card" data-union="${c.unionId}">
          <div>
            <div class="circle-card-top">
              <span class="circle-cat-badge">${c.unionName}</span>
              <span class="circle-level-badge">${c.type} • ${c.level.split(' ')[0]}</span>
            </div>
            <h3 class="circle-title">${c.name}</h3>
            <div class="circle-base-text">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${c.base.split(',')[0]}</span>
            </div>
            <p class="circle-desc">${c.description}</p>
          </div>
          <div class="circle-footer">
            <button class="btn-circle-detail" onclick="openCircleDetail('${c.id}')">
              Детальніше про гурток ↗
            </button>
            <button class="btn-circle-join" onclick="openCircleApply('${c.name.replace(/'/g, "\\'")}')">
              Швидкий запис
            </button>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Filter Event Listeners
  unionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      unionButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentUnion = btn.getAttribute('data-filter') || 'all';
      playUiSound('click');
      render();
    });
  });

  if (levelSelect) {
    levelSelect.addEventListener('change', (e) => {
      currentLevel = e.target.value;
      render();
    });
  }

  if (typeSelect) {
    typeSelect.addEventListener('change', (e) => {
      currentType = e.target.value;
      render();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });
  }

  window.filterByUnionFromNav = function (unionId) {
    unionButtons.forEach((btn) => {
      if (btn.getAttribute('data-filter') === unionId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    currentUnion = unionId;
    render();
    const section = document.getElementById('circles');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  render();
}

/* Circle Detail Modal Renderer */
window.openCircleDetail = function (circleId) {
  const circle = SNT_CIRCLES.find((c) => c.id === circleId);
  if (!circle) return;

  const modal = document.getElementById('circle-detail-modal');
  const body = document.getElementById('circle-detail-content');
  if (!modal || !body) return;

  playUiSound('click');

  body.innerHTML = `
    <div style="margin-bottom: 1.5rem;">
      <span class="badge-label">${circle.unionName}</span>
      <h2 style="font-family: var(--font-druk); font-size: 1.4rem; color: #ffffff; line-height: 1.25; margin: 0.8rem 0 0.4rem;">
        ${circle.name}
      </h2>
      <p style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--accent-cyan);">
        Осередок: ${circle.type} • ${circle.level}
      </p>
    </div>

    <!-- БЛОК 1: Паспорт гуртка та контактні особи -->
    <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1.4rem; margin-bottom: 1.5rem;">
      <h4 style="font-family: var(--font-druk); font-size: 0.85rem; color: var(--accent-gold); margin-bottom: 0.8rem;">
        БЛОК 1: ПАСПОРТ ГУРТКА ТА КЕРІВНИЦТВО
      </h4>
      <p style="font-size: 0.88rem; margin-bottom: 0.4rem;"><strong>Завідувач кафедри:</strong> ${circle.head}</p>
      <p style="font-size: 0.88rem; margin-bottom: 0.4rem;"><strong>Науковий керівник СНГ:</strong> ${circle.supervisor}</p>
      <p style="font-size: 0.88rem; margin-bottom: 0.4rem;"><strong>Діючий староста:</strong> ${circle.elder}</p>
      <p style="font-size: 0.88rem; margin-bottom: 0.8rem;"><strong>Клінічна база:</strong> ${circle.base}</p>
      <div style="display: flex; gap: 0.8rem; flex-wrap: wrap;">
        <a href="${circle.elderTelegram}" target="_blank" rel="noopener" class="btn-doc-download">
          Написати старості в Telegram ↗
        </a>
        <a href="${circle.telegramChat}" target="_blank" rel="noopener" class="btn-doc-download">
          Канал гуртків @GurtkyNMU ↗
        </a>
      </div>
    </div>

    <!-- БЛОК 2: Календарний план засідань на семестр -->
    <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1.4rem; margin-bottom: 1.5rem;">
      <h4 style="font-family: var(--font-druk); font-size: 0.85rem; color: var(--accent-cyan); margin-bottom: 0.8rem;">
        БЛОК 2: КАЛЕНДАРНИЙ ПЛАН ТА ГРАФІК ЗАСІДАНЬ
      </h4>
      <p style="font-size: 0.88rem; margin-bottom: 0.6rem;"><strong>Періодичність:</strong> ${circle.schedule}</p>
      <div style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6;">
        <p>• Обов’язковий методологічний блок: IMRAD, біостатистика (Шапіро-Вілк, t-критерій), дизайн досліджень.</p>
        <p>• Профільні клінічні розбори та асистенції у відділеннях кафедри.</p>
      </div>
      <div style="margin-top: 1rem;">
        <button class="btn-hero-secondary" style="padding: 0.5rem 1rem; font-size: 0.75rem;" onclick="copyToClipboard('${circle.name} засідання: ${circle.schedule}', 'Графік додано в буфер!')">
          Додати графік у Google/Apple Календар
        </button>
      </div>
    </div>

    <!-- БЛОК 3: Тематичні наукові групи (ТНГ) -->
    <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 1.4rem; margin-bottom: 1.5rem;">
      <h4 style="font-family: var(--font-druk); font-size: 0.85rem; color: var(--accent-purple); margin-bottom: 0.8rem;">
        БЛОК 3: ТЕМАТИЧНІ НАУКОВІ ГРУПИ (ТНГ)
      </h4>
      <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 0.6rem;">Діючі вузькі дослідницькі групи при кафедрі:</p>
      <ul style="padding-left: 1.2rem; font-size: 0.85rem; color: #ffffff;">
        ${circle.tngGroups.map((g) => `<li>${g}</li>`).join('')}
      </ul>
    </div>

    <!-- БЛОК 4: Вимоги для набуття членства -->
    <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: var(--radius-md); padding: 1.4rem; margin-bottom: 1.5rem;">
      <h4 style="font-family: var(--font-druk); font-size: 0.85rem; color: var(--accent-emerald); margin-bottom: 0.6rem;">
        БЛОК 4: ВИМОГИ ДЛЯ НАБУТТЯ ЧЛЕНСТВА ТА СЕРТИФІКАЦІЇ
      </h4>
      <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6;">
        Отримання офіційного статусу члена СНТ від даної кафедри: відвідування щонайменше 2 засідань на семестр або 6 місяців активної участі в дослідженнях.
      </p>
    </div>

    <button class="btn-submit-form" onclick="openCircleApply('${circle.name.replace(/'/g, "\\'")}')">
      ПОДАТИ ЗАЯВКУ НА ВСТУП ДО ГУРТКА
    </button>
  `;

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.openCircleApply = function (circleName) {
  const detailModal = document.getElementById('circle-detail-modal');
  if (detailModal) detailModal.classList.remove('active');

  const modal = document.getElementById('join-modal');
  if (!modal) return;

  const select = document.getElementById('modal-circle-select');
  if (select && circleName) select.value = circleName;

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  playUiSound('click');
};

/* ==========================================================================
   5. SAMPLE SIZE CALCULATOR (БІОСТАТИСТИКА ДЛЯ МЕДИКІВ)
   ========================================================================== */
function initSampleSizeCalculator() {
  const popInput = document.getElementById('calc-pop');
  const confSelect = document.getElementById('calc-conf');
  const errorInput = document.getElementById('calc-error');
  const resultNum = document.getElementById('calc-result');

  if (!popInput || !confSelect || !errorInput || !resultNum) return;

  function calculate() {
    const N = parseFloat(popInput.value) || 0; // 0 means infinite
    const zVal = parseFloat(confSelect.value) || 1.96;
    const e = (parseFloat(errorInput.value) || 5) / 100;
    const p = 0.5; // max variability

    // Cochrane formula
    const n0 = (zVal * zVal * p * (1 - p)) / (e * e);

    let n = n0;
    if (N > 0) {
      n = n0 / (1 + (n0 - 1) / N);
    }

    resultNum.textContent = Math.ceil(n).toLocaleString('uk-UA');
  }

  popInput.addEventListener('input', calculate);
  confSelect.addEventListener('change', calculate);
  errorInput.addEventListener('input', calculate);

  calculate();
}

/* ==========================================================================
   6. IMRAD ACCORDION
   ========================================================================== */
function initImradAccordion() {
  const items = document.querySelectorAll('.imrad-item');
  items.forEach((item) => {
    const header = item.querySelector('.imrad-header');
    if (!header) return;

    header.addEventListener('click', () => {
      playUiSound('click');
      const isOpen = item.classList.contains('open');
      items.forEach((i) => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
}

/* ==========================================================================
   7. 4-LEVEL INTERACTIVE DASHBOARD (ОСОБИСТИЙ КАБІНЕТ)
   ========================================================================== */
function initDashboard() {
  const roleButtons = document.querySelectorAll('.role-switch-btn');
  const views = document.querySelectorAll('.role-view');

  if (!roleButtons.length) return;

  roleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      playUiSound('click');
      const targetRole = btn.getAttribute('data-role');

      roleButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      views.forEach((v) => v.classList.remove('active'));
      const activeView = document.getElementById(`dash-view-${targetRole}`);
      if (activeView) activeView.classList.add('active');
    });
  });

  // Token Activation Handler for Elder
  window.activateElderToken = function () {
    const input = document.getElementById('elder-token-input');
    const msg = document.getElementById('token-msg');
    if (!input || !msg) return;

    const val = input.value.trim().toUpperCase();
    if (val.length >= 6) {
      playUiSound('success');
      msg.textContent = '✓ Токен верифіковано! Доступ до управління гуртком активовано.';
      msg.style.color = 'var(--accent-emerald)';
      showToast('Доступ старости активовано!');
    } else {
      msg.textContent = 'Невірний формат токена (наприклад: SURG-HEPATO-2026)';
      msg.style.color = '#ef4444';
    }
  };

  // Monthly Report Submission Handler
  window.submitMonthlyReport = function (e) {
    if (e) e.preventDefault();
    playUiSound('success');
    showToast('Звіт гуртка за місяць успішно подано!');
    const badge = document.getElementById('report-status-badge');
    if (badge) {
      badge.textContent = '✓ Звіт є (Подано)';
      badge.className = 'traffic-badge green';
    }
  };
}

/* ==========================================================================
   8. MODAL WINDOWS SYSTEM
   ========================================================================== */
function initModals() {
  const closeButtons = document.querySelectorAll('.modal-close-btn');
  const overlays = document.querySelectorAll('.modal-overlay');

  function closeAll() {
    overlays.forEach((o) => o.classList.remove('active'));
    document.body.style.overflow = '';
  }

  closeButtons.forEach((btn) => btn.addEventListener('click', closeAll));

  overlays.forEach((o) => {
    o.addEventListener('click', (e) => {
      if (e.target === o) closeAll();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  // Open CNKK Onboarding
  window.openCnkkModal = function () {
    const m = document.getElementById('cnkk-modal');
    if (m) {
      playUiSound('click');
      m.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  // Open Partner Modal
  window.openPartnerModal = function () {
    const m = document.getElementById('partner-modal');
    if (m) {
      playUiSound('click');
      m.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  // Open Auth Modal
  window.openAuthModal = function () {
    const m = document.getElementById('auth-modal');
    if (m) {
      playUiSound('click');
      m.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  // Generic forms
  document.querySelectorAll('.js-generic-form').forEach((f) => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      playUiSound('success');
      showToast('Заявку успішно зареєстровано!');
      setTimeout(closeAll, 1200);
      f.reset();
    });
  });
}

/* ==========================================================================
   9. AUDIO FX & CLIPBOARD
   ========================================================================== */
let audioCtx = null;
let soundEnabled = true;

function initAudioFx() {
  const toggleBtn = document.getElementById('sound-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      toggleBtn.style.opacity = soundEnabled ? '1' : '0.4';
      showToast(soundEnabled ? 'Звукові ефекти увімкнено' : 'Звукові ефекти вимкнено');
      if (soundEnabled) playUiSound('toggle');
    });
  }
}

function playUiSound(type = 'click') {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.08);
      osc.frequency.setValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'toggle') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(750, now);
      osc.frequency.exponentialRampToValueAtTime(450, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  } catch (e) {}
}

window.copyToClipboard = function (text, message = 'Скопійовано в буфер!') {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      playUiSound('click');
      showToast(message);
    })
    .catch(() => showToast('Не вдалося скопіювати'));
};

let toastTimeout = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('show');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

/* ==========================================================================
   10. NAVIGATION SCROLL, ACTIVE SPY & MOBILE DRAWER CONTROLLER
   ========================================================================== */
function openMobileDrawer() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;
  drawer.classList.add('active');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.classList.add('menu-open');
  if (typeof playAudioFeedback === 'function') playAudioFeedback('tab');
}

function closeMobileDrawer() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;
  drawer.classList.remove('active');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('menu-open');
}

window.openMobileDrawer = openMobileDrawer;
window.closeMobileDrawer = closeMobileDrawer;

function initNavScroll() {
  const mobileToggle = document.getElementById('mobile-toggle');
  const drawerClose = document.getElementById('mobile-drawer-close');
  const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
  const drawerLinks = document.querySelectorAll('[data-close-drawer]');

  if (mobileToggle) {
    mobileToggle.addEventListener('click', (e) => {
      e.preventDefault();
      openMobileDrawer();
    });
  }

  if (drawerClose) {
    drawerClose.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileDrawer();
    });
  }

  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', () => {
      closeMobileDrawer();
    });
  }

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMobileDrawer();
    });
  });

  // Close drawer on ESC key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeMobileDrawer();
    }
  });

  // Header background elevation on scroll
  const siteHeader = document.querySelector('.site-header');
  window.addEventListener('scroll', () => {
    if (!siteHeader) return;
    if (window.scrollY > 40) {
      siteHeader.classList.add('scrolled');
    } else {
      siteHeader.classList.remove('scrolled');
    }
  }, { passive: true });
}

