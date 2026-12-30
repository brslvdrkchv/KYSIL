/**
 * SNT IMENI O.A. KYSIL • BUILT-IN UA / EN LANGUAGE SWITCHER
 * Covers shared navigation/footer/preloader on all pages + full translations
 * for flagship international pages: index.html, about.html, events.html, verify.html.
 */
(function () {
  const STORAGE_KEY = 'kysil_lang';

  const EN_EXACT = {
    // Topbar & Navbar
    'Національний медичний університет імені О.О. Богомольця • СНТ ім. О.А. Киселя (засн. 1881)':
      'Bogomolets National Medical University • O.A. Kysil Student Scientific Society (Est. 1881)',
    'Новини СНТ': 'SNT News',
    'Журнал «УНММЖ»': 'USMYJ Journal',
    'Документи (PDF)': 'Documents (PDF)',
    'Про СНТ': 'About',
    'Спілки та СНГ': 'Unions & Circles',
    'Науковий хаб': 'Research Hub',
    'Конференції та події': 'Conferences',
    'Партнерство': 'Partnerships',
    'Пошук': 'Search',
    'Особистий кабінет': 'Portal Login',
    'Особистий кабінет активіста': 'Activist Portal',
    'Особистий кабінет СНТ': 'SNT Personal Cabinet',
    'ВСТУПИТИ': 'JOIN SNT',
    'Головна сторінка': 'Home',
    'Головна': 'Home',
    'Мова інтерфейсу': 'Language',
    'Реєстрація в Актив СНТ': 'Join SNT Active Team',
    'Запис у СНГ': 'Join a Circle (SSC)',
    'ЧАСТІ ПИТАННЯ (FAQ)': 'FREQUENTLY ASKED QUESTIONS (FAQ)',
    'Часті питання (FAQ)': 'FAQ',
    'ТМВАС (молоді вчені)': 'Young Scientists Society (TMVAS)',
    'Стрічка новин СНТ': 'SNT News Feed',
    'Річний план подій': 'Annual Events Schedule',
    'Флагманські конференції': 'Flagship Conferences',
    'Академічна мобільність': 'Academic Mobility',
    'ПРОГРАМИ СТАЖУВАНЬ': 'INTERNSHIP PROGRAMS',
    'У РОЗРОБЦІ': 'IN DEVELOPMENT',

    // Preloader
    'НМУ ІМ. О.О. БОГОМОЛЬЦЯ': 'BOGOMOLETS NMU',
    'СТУДЕНТСЬКЕ НАУКОВЕ ТОВАРИСТВО ІМЕНІ О.А. КИСЕЛЯ': 'O.A. KYSIL STUDENT SCIENTIFIC SOCIETY',

    // Index Hero Slide 1
    'ГОЛОВНА НАУКОВА ПОДІЯ РОКУ • КИЇВ': 'FLAGSHIP SCIENTIFIC SUMMIT • KYIV',
    'МІЖНАРОДНИЙ АВАНГАРД': 'INTERNATIONAL VANGUARD',
    'Щорічна міжнародна конференція молодих медичних вчених та студентів НМУ імені О.О. Богомольця. Понад 1 200 делегатів, 8 профільних кластерів та публікація у фаховому виданні «УНММЖ» із індексом DOI.':
      'Annual International Conference of Young Medical Scientists & Students at Bogomolets NMU. Over 1,200 delegates, 8 specialty clusters, and peer-reviewed DOI publication in USMYJ.',
    'КАЛЕНДАР ТА РЕЄСТРАЦІЯ НА AYMSCONF': 'AYMSCONF SCHEDULE & REGISTRATION',
    'КАТАЛОГ 73+ ГУРТКІВ СНГ': 'BROWSE 73+ RESEARCH CIRCLES',
    'ЧЕСТЬ • МИЛОСЕРДЯ • СЛАВА': 'HONOR • COMPASSION • GLORY',
    'ФЛАГМАНСЬКИЙ ФОРУМ': 'FLAGSHIP CONGRESS',
    'ВІДКРИТО ПРИЙОМ НАУКОВИХ ТЕЗ ТА КЛІНІЧНИХ КЕЙСІВ': 'CALL FOR ABSTRACTS & CLINICAL CASES IS OPEN',
    'Оформлюйте роботи за стандартами IMRAD та CARE у нашому Науковому хабі.':
      'Prepare your submissions using IMRAD and CARE guidelines in our Research Hub.',

    // Index Hero Slide 2
    'КАДРОВИЙ РЕЗЕРВ • 1–3 КУРСИ': 'TALENT RESERVE • YEARS 1–3',
    'НАУКОВИЙ МЕНЕДЖМЕНТ': 'RESEARCH MANAGEMENT',
    'Долучайтеся до 7 функціональних відділів Товариства: від Центру науково-кадрової координації та інституту заступників старост до медіа, редакції журналу УНММЖ та оргкомітету форумів.':
      'Join 7 operational departments of the Society: from the Coordination Center (CNKK) and deputy circle leads to media, USMYJ editorial board, and congress organizing committees.',
    'ВСТУПИТИ ДО АКТИВУ ВІДДІЛУ': 'JOIN SNT DEPARTMENT',
    'ДЕТАЛЬНІШЕ ПРО ЦНКК': 'EXPLORE CNKK',
    'СТУДЕНТСЬКІ НАУКОВІ ОСЕРЕДКИ': 'STUDENT RESEARCH CELLS',
    '7 ВІДДІЛІВ РАДИ СНТ': '7 DEPARTMENTS OF SNT COUNCIL',
    'ОНБОРДИНГ': 'ONBOARDING',
    'ПРЯМА МАРШРУТИЗАЦІЯ': 'DIRECT ROUTING',
    'ЗАЯВКА НАДХОДИТЬ ГОЛОВІ ОБРАНОГО ВІДДІЛУ': 'APPLICATIONS ROUTE DIRECTLY TO DEPARTMENT HEADS',
    'Швидка адаптація студентів молодших курсів та менторський супровід.':
      'Fast onboarding for junior medical students with dedicated mentorship.',

    // Index Hero Slide 3
    'КЛАСТЕРНА МОДЕЛЬ СТУДЕНТСЬКОЇ НАУКИ': 'CLUSTER MODEL OF STUDENT SCIENCE',
    '73+ КАФЕДРИ НМУ': '73+ NMU DEPARTMENTS',
    'Єдиний електронний каталог студентських наукових гуртків (СНГ), тематичних груп (ТНГ) та клубів. Обирайте кафедру та подавайте заявку напряму діючому старості гуртка.':
      'Unified digital directory of Student Scientific Circles (SSC), thematic groups, and clubs. Pick a department and apply straight to its active student lead.',
    'ВІДКРИТИ ЕЛЕКТРОННИЙ КАТАЛОГ': 'OPEN DIGITAL CATALOG',
    'НАУКОВИЙ ХАБ СНТ': 'SNT RESEARCH HUB',
    'ЄДИНИЙ РЕЄСТР КАФЕДР': 'UNIFIED DEPARTMENT REGISTRY',
    'КЛІНІКА ТА ФУНДАМЕНТ': 'CLINICAL & PRECLINICAL',
    'ПРАКТИЧНА МЕДИЦИНА': 'HANDS-ON MEDICINE',
    'ЧЕРГУВАННЯ, ПРАКТИЧНІ МАЙСТЕР-КЛАСИ ТА СПІЛЬНІ КОНСИЛІУМИ': 'CLINICAL SHIFTS, HANDS-ON WORKSHOPS & JOINT CONSILIUMS',
    'Курс та факультет не обмежують вибір наукового напряму.':
      'Open to all years and faculties without restriction.',

    // Index KPIs, Topics, News, Join, Unions, Partners, CTA
    'Рік заснування — найстаріше СНТ Східної Європи': 'Founded — oldest Student Scientific Society in Eastern Europe',
    'Кафедральних наукових гуртків у 8 Спілках': 'Departmental scientific circles across 8 Unions',
    'Щорічних учасників конгресу AYMSConf': 'Annual delegates at AYMSConf Congress',
    'Оберіть напрям або інструмент:': 'Choose a specialty or tool:',
    'Хірургія': 'Surgery',
    'Внутрішня медицина': 'Internal Medicine',
    'Нейронауки & Психіатрія': 'Neuroscience & Psychiatry',
    'Лабораторія & Радіологія': 'Lab & Radiology',
    'Калькулятор вибірки': 'Sample Size Calculator',
    'Конструктор IMRAD': 'IMRAD Builder',
    'Журнал УНММЖ': 'USMYJ Journal',

    'ОПЕРАТИВНА СТРІЧКА ПОДІЙ': 'LATEST DISPATCHES',
    'ОСТАННІ НОВИНИ СНТ': 'LATEST SNT NEWS',
    'ДИВИТИСЬ УСІ НОВИНИ →': 'VIEW ALL NEWS →',
    'Читати повністю →': 'Read full story →',

    'ЦІЛЬОВА МАРШРУТИЗАЦІЯ ЗАЯВОК': 'DIRECT APPLICATION ROUTING',
    'ДОЛУЧАЙТЕСЯ ДО НАУКИ АБО ОРГАНІЗАЦІЙНОГО АКТИВУ': 'JOIN RESEARCH CIRCLES OR THE ORGANIZING TEAM',
    'Ми розділили потоки реєстрації, щоб ваша анкета без посередників потрапляла саме тій відповідальній особі, яка керує обраним напрямом.':
      'We split registration tracks so your application goes directly to the department head or circle lead responsible for your chosen area.',
    'МАРШРУТ А • КОМАНДА РАДИ СНТ': 'TRACK A • SNT COUNCIL TEAM',
    'РЕЄСТРАЦІЯ В АКТИВ СНТ (ЗА ВІДДІЛАМИ)': 'JOIN SNT ACTIVE (BY DEPARTMENT)',
    'Оберіть один із 7 департаментів (ЦНКК, Оргкомітет AYMSConf/CASE, Медіа та дизайн, Редакція УНММЖ, Міжнародний відділ, Партнерства або Секретаріат).':
      'Choose one of 7 operational departments: CNKK, AYMSConf/CASE Committee, Media & Design, USMYJ Editorial, International, Partnerships, or Secretariat.',
    '✓ Заявка надходить напряму ГОЛОВІ ОБРАНОГО ВІДДІЛУ СНТ': '✓ Routed directly to the HEAD OF YOUR CHOSEN DEPARTMENT',
    'ШВИДКА ПОДАЧА В АКТИВ': 'QUICK APPLY TO ACTIVE',
    'СТОРІНКА ВІДДІЛІВ': 'DEPARTMENTS PAGE',
    'МАРШРУТ Б • 73+ КАФЕДРИ УНІВЕРСИТЕТУ': 'TRACK B • 73+ UNIVERSITY DEPARTMENTS',
    'РЕЄСТРАЦІЯ В НАУКОВИЙ ГУРТОК (СНГ)': 'JOIN A SCIENTIFIC CIRCLE (SSC)',
    'Бажаєте відвідувати засідання конкретної кафедри, писати клінічні дослідження, ходити на чергування та практичні майстер-класи? Оберіть свій кафедральний гурток.':
      'Want to attend departmental sessions, write clinical studies, join hospital shifts and hands-on workshops? Pick your departmental circle.',
    '✓ Заявка надходить напряму СТАРОСТІ ОБРАНОГО ГУРТКА (СНГ)': '✓ Routed directly to the STUDENT LEAD OF YOUR CIRCLE',
    'ЗАПИСАТИСЯ В ГУРТОК': 'APPLY TO A CIRCLE',
    'КАТАЛОГ ГУРТКІВ': 'CIRCLES CATALOG',

    'ГАЛУЗЕВИЙ ПРИНЦИП': 'CLUSTER ARCHITECTURE',
    '8 ГАЛУЗЕВИХ СПІЛОК ТА КЛАСТЕРІВ': '8 SECTORAL UNIONS & CLUSTERS',
    'ВЕСЬ КАТАЛОГ КАФЕДР (73+) →': 'FULL CATALOG (73+ DEPARTMENTS) →',
    'ХІРУРГІЧНА СПІЛКА': 'SURGICAL UNION',
    'СПІЛКА ВНУТРІШНЬОЇ МЕДИЦИНИ': 'INTERNAL MEDICINE UNION',
    'СПІЛКА ФУНДАМЕНТАЛЬНИХ ДИСЦИПЛІН': 'BIOMEDICAL SCIENCES UNION',
    'ДІАГНОСТИЧНО-ЛАБОРАТОРНА СПІЛКА': 'DIAGNOSTICS & LAB UNION',
    'ПЕДІАТРИЧНО-АКУШЕРСЬКА СПІЛКА': 'MATERNAL & CHILD HEALTH UNION',
    'ПСИХІЧНЕ ТА ГРОМАДСЬКЕ ЗДОРОВ’Я': 'MENTAL & PUBLIC HEALTH UNION',
    'СТОМАТОЛОГІЧНИЙ КЛАСТЕР': 'DENTAL CLUSTER',
    'ФАРМАЦЕВТИЧНИЙ КЛАСТЕР': 'PHARMACY CLUSTER',
    '13 кафедр': '13 depts',
    '10 кафедр': '10 depts',
    '5 кафедр': '5 depts',
    '7 кафедр': '7 depts',
    '6 кафедр': '6 depts',

    'КЛІНІЧНІ БАЗИ, ІНСТИТУТИ НАМН ТА ЛАБОРАТОРІЇ': 'CLINICAL BASES, NAMS INSTITUTES & LABS',
    'УСІ ПРОГРАМИ СТАЖУВАНЬ →': 'ALL FELLOWSHIPS & INTERNSHIPS →',
    'ВІДКРИТИЙ НАБІР • СТАЖУВАННЯ': 'OPEN CALL • FELLOWSHIP',
    'ШКОЛА ПАТОМОРФОЛОГІЇ З CSD LAB': 'PATHOLOGY SCHOOL WITH CSD LAB',
    'Умови допуску →': 'Eligibility & details →',
    'ПРАКТИЧНА ШКОЛА': 'HANDS-ON SCHOOL',
    'ХІРУРГІЧНІ ЧЕРГУВАННЯ ТА ШВИ': 'SURGICAL SHIFTS & SUTURING',
    'Обрати хірургічну кафедру →': 'Choose a surgical circle →',
    'МІЖНАРОДНА ГОСПІТАЦІЯ': 'INTERNATIONAL OBSERVERSHIP',
    'ЛІТНІ НАУКОВІ ШКОЛИ ЄС (NAWA)': 'EU SUMMER RESEARCH SCHOOLS (NAWA)',
    'Переглянути дедлайни →': 'View deadlines →',

    'ПРИЄДНУЙТЕСЯ ДО НАУКОВОЇ СПІЛЬНОТИ НМУ': 'JOIN THE NMU RESEARCH COMMUNITY',
    'ПОДАТИ ЗАЯВКУ В СНТ': 'APPLY TO SNT',
    'КОНФЕРЕНЦІЇ 2026 ↗': 'CONFERENCES 2026 ↗',

    // About Page
    'РОЗДІЛ 1.1 • АКАДЕМІЧНИЙ ПАСПОРТ ТОВАРИСТВА': 'SECTION 1.1 • SOCIETY ACADEMIC PROFILE',
    'ПРО СТУДЕНТСЬКЕ НАУКОВЕ ТОВАРИСТВО': 'ABOUT THE STUDENT SCIENTIFIC SOCIETY',
    'Найстаріша студентська наукова організація вищої медичної школи України. Від клінічного гуртка Олександра Киселя 1881 року — до сучасної екосистеми доказової медицини.':
      'The oldest student medical research society in Ukraine. From Olexandr Kysil’s 1881 clinical circle to a modern evidence-based medicine ecosystem.',
    'ПОНАД 145 РОКІВ БЕЗПЕРЕРВНОЇ НАУКИ': 'OVER 145 YEARS OF CONTINUOUS SCIENCE',
    'СПАДКОЄМНІСТЬ ПОКОЛІНЬ ДОСЛІДНИКІВ НМУ': 'GENERATIONS OF NMU RESEARCHERS',
    'Рік заснування': 'Founded',
    'Галузевих Спілок': 'Sectoral Unions',
    'Кафедральні СНГ': 'Research Circles',
    'Активних дослідників': 'Active Researchers',
    'ЦІННІСНИЙ ФУНДАМЕНТ': 'CORE VALUES',
    'МЕТА, ВІЗІЯ ТА АКАДЕМІЧНІ ПРИНЦИПИ': 'MISSION, VISION & ACADEMIC PRINCIPLES',
    '01 • ВІДКРИТІСТЬ НАУКИ': '01 • OPEN SCIENCE',
    'БЕЗБАР’ЄРНИЙ СТАРТ З 1 КУРСУ': 'OPEN ENTRY FROM YEAR 1',
    '02 • ДОКАЗОВІСТЬ (EBM)': '02 • EVIDENCE-BASED MEDICINE',
    'ВІД ФОРМАЛІЗМУ ДО ПРАКТИКИ': 'FROM FORMALISM TO CLINICAL PRACTICE',
    '03 • ДОБРОЧЕСНІСТЬ': '03 • RESEARCH INTEGRITY',
    'НУЛЬОВА ТОЛЕРАНТНІСТЬ ДО ПЛАГІАТУ': 'ZERO TOLERANCE FOR PLAGIARISM',
    'НАВІГАЦІЯ РОЗДІЛОМ «ПРО СНТ»': 'EXPLORE «ABOUT SNT»',
    'ПЕРЕЙТИ ДО ПІДРОЗДІЛІВ': 'SUBSECTIONS',

    // Events Page (AYMSConf International)
    'РОЗДІЛ 4 • АКАДЕМІЧНИЙ КАЛЕНДАР ТА ФОРУМИ': 'SECTION 4 • ACADEMIC CALENDAR & FORUMS',
    'КОНФЕРЕНЦІЇ, ПОДІЇ ТА АКАДЕМІЧНА МОБІЛЬНІСТЬ': 'CONFERENCES, EVENTS & ACADEMIC MOBILITY',
    'Затверджений річний графік наукових заходів НМУ, перехід до платформ флагманських конгресів та дайджест всеукраїнських і міжнародних стажувань.':
      'Official annual schedule of NMU scientific events, flagship congress gateways, and national & international medical mobility opportunities.',
    'FLAGSHIP SUMMIT • КИЇВ, НМУ ІМ. О.О. БОГОМОЛЬЦЯ': 'FLAGSHIP SUMMIT • KYIV, BOGOMOLETS NMU',
    'AYMSCONF 2026 — МІЖНАРОДНИЙ КОНГРЕС МОЛОДИХ ВЧЕНИХ': 'AYMSCONF 2026 — INTERNATIONAL CONGRESS OF YOUNG SCIENTISTS',
    '8 наукових кластерів • Українська та англійська секції • Публікація тез із DOI в журналі «УНММЖ».':
      '8 scientific clusters • Ukrainian & English sessions • Peer-reviewed abstract publication with DOI in USMYJ.',
    'Днів': 'Days',
    'Годин': 'Hours',
    'Хвилин': 'Mins',
    'Секунд': 'Secs',
    'Програма та секції': 'Program & Tracks',
    'В оргкомітет': 'Join Committee',
    'РІЧНИЙ СТРАТЕГІЧНИЙ ПЛАН ПОДІЙ СНТ': 'ANNUAL STRATEGIC EVENT CALENDAR',
    '4.2 • ЦЕНТРАЛІЗОВАНИЙ ШЛЮЗ ФОРУМІВ': '4.2 • FLAGSHIP FORUM GATEWAY',
    'ФЛАГМАНСЬКІ КОНФЕРЕНЦІЇ НМУ': 'NMU FLAGSHIP CONFERENCES',
    'ДОЛУЧИТИСЯ ДО ОРГКОМІТЕТУ': 'JOIN ORGANIZING COMMITTEE',
    'ІНФОРМАЦІЙНИЙ ЛИСТ': 'INFORMATION LETTER',
    'КОНФЕРЕНЦІЯ З КЛІНІЧНИХ ВИПАДКІВ «CASE»': 'CLINICAL CASE CONFERENCE «CASE»',
    '4.3 • ЗОВНІШНІ ЗАХОДИ ТА МІЖНАРОДНІ ГРАНТИ': '4.3 • EXTERNAL FORUMS & TRAVEL GRANTS',
    'МІЖУНІВЕРСИТЕТСЬКІ ПОДІЇ В УКРАЇНІ ТА МІЖНАРОДНА МОБІЛЬНІСТЬ': 'INTER-UNIVERSITY EVENTS & INTERNATIONAL MOBILITY',
    'ВСЕУКРАЇНСЬКІ КОНФЕРЕНЦІЇ ТА МІЖВУЗІВСЬКІ ЗАСІДАННЯ': 'NATIONAL CONFERENCES & JOINT SESSIONS',
    'МІЖНАРОДНІ КОНГРЕСИ, NAWA SPINAKER ТА ERASMUS+': 'INTERNATIONAL CONGRESSES, NAWA SPINAKER & ERASMUS+',

    // Verify Page
    'Перевірка сертифіката': 'Certificate Verification',
    '4.1–4.3 Календар, AYMSConf & Мобільність': '4.1–4.3 Calendar, AYMSConf & Mobility',
    'Стрічка оперативних новин СНТ': 'SNT News Feed',
    '1.1 Візія, місія та історія': '1.1 Vision, Mission & History',
    '1.2 Структура та Рада СНТ': '1.2 Structure & SNT Council',
    '1.3 Актив та ЦНКК (1–3 курси)': '1.3 Active & CNKK (Years 1–3)',
    '1.4 Нормативна база (PDF)': '1.4 Official Documents (PDF)',
    '1.5 Журнал «УНММЖ»': '1.5 USMYJ Journal',
    'ОФІЦІЙНИЙ РЕЄСТР СНТ НМУ • QR-ВЕРИФІКАЦІЯ': 'OFFICIAL SNT NMU REGISTRY • QR VERIFICATION',
    'ПЕРЕВІРКА СЕРТИФІКАТА': 'VERIFY CERTIFICATE',
    'Код сертифіката для перевірки': 'Certificate Registration Code',
    'Перевірити в реєстрі': 'Verify in Registry',

    // Footer
    'ІЄРАРХІЯ ПОРТАЛУ': 'PORTAL DIRECTORY',
    'ГОЛОВА ТА СЕКРЕТАР РАДИ СНТ': 'SNT COUNCIL LEADERSHIP',
    'СОЦМЕРЕЖІ ТА СЕРВІСИ': 'SOCIAL & DIGITAL SERVICES',
    'Перевірка QR-сертифікатів': 'Verify QR Certificates',
    'Особистий кабінет дослідника': 'Researcher Personal Cabinet',
    'Офіційний багатосторінковий академічний портал': 'Official Multi-Page Academic Portal'
  };

  function getInitialLang() {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'uk') {
      try { localStorage.setItem(STORAGE_KEY, q); } catch (_) {}
      return q;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'uk') return saved;
    } catch (_) {}
    return 'uk';
  }

  let currentLang = getInitialLang();

  function translateTextNode(el, lang) {
    if (!el || el.children.length > 0) return;
    const raw = (el.dataset.ukOrig !== undefined ? el.dataset.ukOrig : el.textContent).trim();
    if (!raw) return;
    if (EN_EXACT[raw]) {
      if (el.dataset.ukOrig === undefined) el.dataset.ukOrig = el.textContent;
      el.textContent = lang === 'en' ? EN_EXACT[raw] : el.dataset.ukOrig;
    }
  }

  function applyCompositeTranslations(lang) {
    // Hero CTA split heading with inner <span>
    const redCtaTitle = document.querySelector('.sumvia-red-cta-title');
    if (redCtaTitle) {
      if (redCtaTitle.dataset.ukHtml === undefined) redCtaTitle.dataset.ukHtml = redCtaTitle.innerHTML;
      redCtaTitle.innerHTML = lang === 'en'
        ? 'YOUR RESEARCH CAREER <span>STARTS HERE.</span>'
        : redCtaTitle.dataset.ukHtml;
    }

    // Badge labels containing .pulse-dot + text node
    document.querySelectorAll('.badge-label').forEach((badge) => {
      const textNode = Array.from(badge.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
      if (!textNode) return;
      const orig = (badge.dataset.ukBadge !== undefined ? badge.dataset.ukBadge : textNode.textContent).trim();
      if (EN_EXACT[orig]) {
        if (badge.dataset.ukBadge === undefined) badge.dataset.ukBadge = orig;
        textNode.textContent = lang === 'en' ? EN_EXACT[orig] : badge.dataset.ukBadge;
      }
    });

    // Global search input placeholder
    const searchIn = document.getElementById('global-search-input');
    if (searchIn) {
      if (!searchIn.dataset.ukPh) searchIn.dataset.ukPh = searchIn.placeholder;
      searchIn.placeholder = lang === 'en'
        ? 'Search department, clinical base, circle lead, Scopus, IMRAD, AYMSConf...'
        : searchIn.dataset.ukPh;
    }
  }

  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'uk';
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'uk';
    try { localStorage.setItem(STORAGE_KEY, currentLang); } catch (_) {}

    document.querySelectorAll('.sv-lang-btn').forEach((btn) => {
      const isMatch = btn.dataset.lang === currentLang;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    const candidates = document.querySelectorAll(
      'a, button, span, strong, h1, h2, h3, h4, p, label, div.sumvia-time-lbl'
    );
    candidates.forEach((el) => translateTextNode(el, currentLang));
    applyCompositeTranslations(currentLang);
  }

  window.setPortalLanguage = applyLanguage;

  document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.sv-lang-btn');
      if (!btn) return;
      applyLanguage(btn.dataset.lang);
      if (typeof showToast === 'function') {
        showToast(btn.dataset.lang === 'en' ? 'Language switched to English (EN)' : 'Мову змінено на українську (UA)');
      }
    });

    if (currentLang === 'en') {
      applyLanguage('en');
    } else {
      document.querySelectorAll('.sv-lang-btn').forEach((btn) => {
        const isUk = btn.dataset.lang === 'uk';
        btn.classList.toggle('active', isUk);
        btn.setAttribute('aria-pressed', isUk ? 'true' : 'false');
      });
    }
  });
})();
