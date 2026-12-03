/**
 * ALA-TOO ARCH — Интерактивная логика корпоративного сайта (Бишкек, КР)
 * Vanilla ES6+ без сторонних зависимостей (кроме Bootstrap 5 Bundle)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // =========================================================================
  // 1. ЛИПКИЙ HEADER И АКТИВНЫЙ ПУНКТ МЕНЮ
  // =========================================================================
  const header = document.getElementById('archHeader');
  const handleScrollHeader = () => {
    if (!header) return;
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScrollHeader, { passive: true });
  handleScrollHeader();

  // Автоматическое закрытие мобильного бургер-меню при клике по ссылке или кнопке
  const navMenuCollapse = document.getElementById('archNavbarMenu');
  if (navMenuCollapse && typeof bootstrap !== 'undefined') {
    navMenuCollapse.querySelectorAll('a, button').forEach((item) => {
      item.addEventListener('click', () => {
        if (navMenuCollapse.classList.contains('show')) {
          bootstrap.Collapse.getOrCreateInstance(navMenuCollapse).hide();
        }
      });
    });
  }

  // =========================================================================
  // 2. HERO-ПЕРЕКЛЮЧАТЕЛЬ 3 ГЛАВНЫХ КОНЦЕПТОВ (index.html)
  // =========================================================================
  const HERO_CONCEPTS = [
    {
      num: '01',
      eyebrow: 'АРХИТЕКТУРНОЕ БЮРО В БИШКЕКЕ',
      title: 'Современная архитектура в гармонии с горами Тянь-Шаня',
      desc: 'Проектируем сейсмостойкие частные резиденции и знаковые общественные пространства в Кыргызстане, объединяя натуральный травертин, дерево и архитектурный бетон.',
      image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=80'
    },
    {
      num: '02',
      eyebrow: 'ЧАСТНЫЕ РЕЗИДЕНЦИИ ПРЕМИУМ-КЛАССА',
      title: 'Премиальные загородные резиденции в Орто-Сае и Ала-Арче',
      desc: 'Индивидуальная посадка дома на горный рельеф, панорамное остекление с видом на хребты и полная инженерная проработка под климат Чуйской долины.',
      image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=80'
    },
    {
      num: '03',
      eyebrow: 'КОММЕРЧЕСКАЯ НЕДВИЖИМОСТЬ И HO.RE.CA',
      title: 'Коммерческие пространства и бутик-отели нового поколения',
      desc: 'Создаем высокодоходные бизнес-центры в Бишкеке и курортные комплексы на побережье Иссык-Куля с продуманной эргономикой и авторским дизайном.',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=80'
    }
  ];

  const heroTitle = document.getElementById('heroTitle');
  const heroDesc = document.getElementById('heroDesc');
  const heroEyebrow = document.getElementById('heroEyebrow');
  const heroBgImg = document.getElementById('heroBgImg');
  const heroSlideNum = document.getElementById('heroSlideNum');
  const conceptBtns = document.querySelectorAll('.concept-tab-btn');

  if (heroTitle && conceptBtns.length > 0) {
    conceptBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const data = HERO_CONCEPTS[idx];
        if (!data) return;

        conceptBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Плавная смена текста и фона
        heroTitle.style.opacity = '0';
        heroDesc.style.opacity = '0';
        if (heroBgImg) heroBgImg.style.opacity = '0.18';

        setTimeout(() => {
          heroTitle.textContent = data.title;
          heroDesc.textContent = data.desc;
          if (heroEyebrow) heroEyebrow.textContent = data.eyebrow;
          if (heroSlideNum) heroSlideNum.textContent = data.num;
          if (heroBgImg) {
            heroBgImg.src = data.image;
            heroBgImg.style.opacity = '0.42';
          }
          heroTitle.style.opacity = '1';
          heroDesc.style.opacity = '1';
        }, 200);
      });
    });
  }

  // =========================================================================
  // 3. АНИМАЦИЯ СЧЕТЧИКОВ СТАТИСТИКИ ПРИ ПРОКРУТКЕ (index.html)
  // =========================================================================
  const statNumbers = document.querySelectorAll('.stat-metric-number[data-target]');
  if (statNumbers.length > 0) {
    const animateStat = (el) => {
      const target = parseInt(el.getAttribute('data-target'), 10);
      const suffix = el.getAttribute('data-suffix') || '';
      const duration = 1400;
      const startTime = performance.now();

      const step = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);
        el.textContent = current.toLocaleString('ru-RU') + suffix;
        if (progress < 1) {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateStat(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    statNumbers.forEach(el => observer.observe(el));
  }

  // =========================================================================
  // 4. КАТАЛОГ ПРОЕКТОВ, ФИЛЬТРАЦИЯ И МОДАЛЬНОЕ ОКНО (projects.html)
  // =========================================================================
  const PROJECTS_DATA = [
    {
      id: 'ortosai',
      title: 'Вилла «Орто-Сай Хиллс»',
      category: 'houses',
      categoryLabel: 'Частные дома',
      area: '420 м²',
      location: 'г. Бишкек, с. Орто-Сай',
      year: '2025',
      duration: '14 месяцев',
      materials: 'Сары-таш (травертин), архитектурный бетон, термоясень, панорамное остекление Reynaers',
      image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      description: 'Двухэтажная резиденция с консольными террасами, ориентированными на панораму Кыргызского хребта. Каркас рассчитан на сейсмическую нагрузку до 9 баллов по СНиП КР.'
    },
    {
      id: 'issyk-kul',
      title: 'Бутик-отель «Иссык-Куль Резорт»',
      category: 'commercial',
      categoryLabel: 'Коммерция',
      area: '1 850 м²',
      location: 'Иссык-Кульская обл., с. Чок-Тал',
      year: '2026',
      duration: '18 месяцев',
      materials: 'Монолитный железобетон, лиственница, базальтовый камень, алюминиевые ламели',
      image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
      description: 'Круглогодичный курортный комплекс на 24 номера с приватным SPA-центром, видовым рестораном и террасами, интегрированными в береговой ландшафт.'
    },
    {
      id: 'alatoo-penthouse',
      title: 'Пентхаус в ЖК «Ала-Тоо Премиум»',
      category: 'interiors',
      categoryLabel: 'Интерьеры',
      area: '210 м²',
      location: 'г. Бишкек, Южная магистраль',
      year: '2025',
      duration: '6 месяцев',
      materials: 'Шпон американского ореха, черный сланец, латунь, микроцемент',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
      description: 'Минималистичный интерьер двухуровневого пентхауса со вторым светом, встроенным биокамином и сценариями скрытого архитектурного освещения.'
    },
    {
      id: 'ala-archa',
      title: 'Загородная резиденция «Ала-Арча»',
      category: 'houses',
      categoryLabel: 'Частные дома',
      area: '360 м²',
      location: 'Чуйская обл., с. Кашка-Суу',
      year: '2024',
      duration: '12 месяцев',
      materials: 'Натуральный камень, черный металл, клееный брус, энергоэффективные стеклопакеты',
      image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      description: 'Уединенный горный дом в стиле шале-модерн с открытым подогреваемым бассейном, гостевым павильоном и автономной системой геотермального отопления.'
    },
    {
      id: 'tianshan-plaza',
      title: 'Бизнес-центр «Тянь-Шань Плаза»',
      category: 'commercial',
      categoryLabel: 'Коммерция',
      area: '3 200 м²',
      location: 'г. Бишкек, пр. Ч. Айтматова',
      year: '2025',
      duration: '20 месяцев',
      materials: 'Структурное остекление, анодированный алюминий, гранит, перфорированные панели',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
      description: 'Деловой центр класса «А» со строгой вертикальной пластикой фасада, двусветным лобби из травертина и подземным паркингом на 45 машиномест.'
    },
    {
      id: 'erkindik-loft',
      title: 'Апартаменты «Эркиндик Лофт»',
      category: 'interiors',
      categoryLabel: 'Интерьеры',
      area: '145 м²',
      location: 'г. Бишкек, бульвар Эркиндик',
      year: '2026',
      duration: '5 месяцев',
      materials: 'Бетон, тонированный дуб, матовый черный металл, натуральный лен',
      image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80',
      description: 'Сдержанное жилое пространство в историческом центре столицы: перепланировка под объединенную кухню-гостиную, мастер-блок и кабинет с акустической отделкой.'
    }
  ];

  const projectsGrid = document.getElementById('projectsGrid');
  const filterBtns = document.querySelectorAll('.filter-btn-arch');
  const projectModalEl = document.getElementById('projectDetailModal');

  function renderProjects(filter = 'all') {
    if (!projectsGrid) return;

    const items = PROJECTS_DATA.filter(p => filter === 'all' || p.category === filter);
    projectsGrid.innerHTML = items.map(item => `
      <div class="col-md-6 col-lg-4">
        <article class="project-card" data-project-id="${item.id}" tabindex="0" role="button" aria-label="Подробнее о проекте ${item.title}">
          <div>
            <div class="project-thumb-wrap">
              <img src="${item.image}" alt="${item.title}" loading="lazy">
              <span class="project-category-badge">${item.categoryLabel}</span>
            </div>
            <div class="project-card-body">
              <div class="project-meta-row mb-2">
                <span>${item.location}</span> &bull; <span>${item.area}</span>
              </div>
              <h3 class="h5 mb-2">${item.title}</h3>
              <p class="small mb-0">${item.description}</p>
            </div>
          </div>
          <div class="px-4 pb-4 pt-2 d-flex justify-content-between align-items-center border-top border-arch mx-3">
            <span class="small text-gold font-display" style="letter-spacing: 0.14em;">${item.year} ГОД</span>
            <span class="small text-white text-uppercase font-display" style="letter-spacing: 0.14em;">
              Подробнее <i class="bi bi-arrow-right text-gold ms-1"></i>
            </span>
          </div>
        </article>
      </div>
    `).join('');

    projectsGrid.querySelectorAll('.project-card').forEach(card => {
      const openModal = () => {
        const id = card.getAttribute('data-project-id');
        const project = PROJECTS_DATA.find(p => p.id === id);
        if (project) populateProjectModal(project);
      };
      card.addEventListener('click', openModal);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal();
        }
      });
    });

    if (typeof window.initArchCardTilt === 'function') {
      window.initArchCardTilt(projectsGrid);
    }
    if (typeof window.observeArchReveals === 'function') {
      window.observeArchReveals(projectsGrid);
    }
  }

  function populateProjectModal(project) {
    if (!projectModalEl || typeof bootstrap === 'undefined') return;

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    const imgEl = document.getElementById('modalProjImg');
    if (imgEl) {
      imgEl.src = project.image;
      imgEl.alt = project.title;
    }

    setEl('modalProjCategory', project.categoryLabel);
    setEl('modalProjTitle', project.title);
    setEl('modalProjDesc', project.description);
    setEl('modalProjArea', project.area);
    setEl('modalProjLocation', project.location);
    setEl('modalProjYear', project.year);
    setEl('modalProjDuration', project.duration);
    setEl('modalProjMaterials', project.materials);

    const similarBtn = document.getElementById('btnSimilarProject');
    if (similarBtn) {
      similarBtn.onclick = () => {
        const modalInstance = bootstrap.Modal.getInstance(projectModalEl);
        if (modalInstance) modalInstance.hide();
        openQuickLeadModal(`Интересует похожий проект: «${project.title}» (${project.area})`);
      };
    }

    bootstrap.Modal.getOrCreateInstance(projectModalEl).show();
  }

  if (projectsGrid) {
    renderProjects('all');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderProjects(btn.getAttribute('data-filter') || 'all');
      });
    });
  }

  // =========================================================================
  // 5. ОНЛАЙН-КАЛЬКУЛЯТОР СТОИМОСТИ ПРОЕКТИРОВАНИЯ (services.html)
  // =========================================================================
  const calcForm = document.getElementById('archCalculatorForm');
  const USD_TO_KGS = 87;

  if (calcForm) {
    const areaRange = document.getElementById('calcAreaRange');
    const areaInput = document.getElementById('calcAreaInput');
    const vrCheckbox = document.getElementById('calcVrOption');
    const currencyBtns = document.querySelectorAll('.currency-btn');
    const calcTotalDisplay = document.getElementById('calcTotalDisplay');
    const calcSubDisplay = document.getElementById('calcSubDisplay');
    const calcWeeksDisplay = document.getElementById('calcWeeksDisplay');
    const calcSummaryMeta = document.getElementById('calcSummaryMeta');
    const btnFixEstimate = document.getElementById('btnFixEstimate');

    let currentCurrency = 'USD';

    const updateCalculator = () => {
      const selectedType = calcForm.querySelector('input[name="objType"]:checked');
      const selectedPkg = calcForm.querySelector('input[name="pkgType"]:checked');

      const rateUsd = selectedType ? parseFloat(selectedType.getAttribute('data-rate')) : 25;
      const typeLabel = selectedType ? selectedType.getAttribute('data-label') : 'Частный дом';
      const pkgMult = selectedPkg ? parseFloat(selectedPkg.getAttribute('data-mult')) : 1.0;
      const pkgLabel = selectedPkg ? selectedPkg.getAttribute('data-label') : 'Эскизный проект';

      // Подсветка активных карточек
      calcForm.querySelectorAll('.calc-option-card').forEach(card => {
        const input = card.querySelector('input[type="radio"]');
        if (input) card.classList.toggle('active', input.checked);
      });

      let area = parseInt(areaInput.value, 10);
      if (isNaN(area) || area < 50) area = 50;
      if (area > 2000) area = 2000;

      const vrCost = vrCheckbox && vrCheckbox.checked ? 300 : 0;
      const totalUsd = Math.round(area * rateUsd * pkgMult + vrCost);
      const totalKgs = totalUsd * USD_TO_KGS;

      // Ориентировочный срок в неделях
      const baseWeeks = area <= 200 ? 3 : area <= 600 ? 5 : 8;
      const weeks = Math.round(baseWeeks * (pkgMult === 1.0 ? 1 : pkgMult === 1.5 ? 1.6 : 2.1)) + (vrCost ? 1 : 0);

      if (calcTotalDisplay) {
        calcTotalDisplay.textContent = currentCurrency === 'USD'
          ? `$${totalUsd.toLocaleString('ru-RU')}`
          : `${totalKgs.toLocaleString('ru-RU')} сом`;
      }
      if (calcSubDisplay) {
        calcSubDisplay.textContent = currentCurrency === 'USD'
          ? `≈ ${totalKgs.toLocaleString('ru-RU')} сом (по курсу 1$ = ${USD_TO_KGS} сом)`
          : `≈ $${totalUsd.toLocaleString('ru-RU')} (по курсу 1$ = ${USD_TO_KGS} сом)`;
      }
      if (calcWeeksDisplay) {
        calcWeeksDisplay.textContent = `${weeks}–${weeks + 2} недель`;
      }
      if (calcSummaryMeta) {
        calcSummaryMeta.textContent = `${typeLabel} • ${area} м² • ${pkgLabel}${vrCost ? ' + 3D-тур VR' : ''}`;
      }
    };

    if (areaRange && areaInput) {
      areaRange.addEventListener('input', () => {
        areaInput.value = areaRange.value;
        updateCalculator();
      });
      areaInput.addEventListener('input', () => {
        const val = Math.max(50, Math.min(2000, parseInt(areaInput.value, 10) || 50));
        areaRange.value = val;
        updateCalculator();
      });
    }

    currencyBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        currencyBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCurrency = btn.getAttribute('data-currency') || 'USD';
        updateCalculator();
      });
    });

    calcForm.addEventListener('change', updateCalculator);
    updateCalculator();

    if (btnFixEstimate) {
      btnFixEstimate.addEventListener('click', () => {
        const summary = calcSummaryMeta ? calcSummaryMeta.textContent : '';
        const price = calcTotalDisplay ? calcTotalDisplay.textContent : '';
        openQuickLeadModal(`Расчет с сайта: ${summary}. Ориентир: ${price}.`);
      });
    }
  }

  // =========================================================================
  // 6. ЕДИНОЕ МОДАЛЬНОЕ ОКНО БЫСТРОЙ ЗАЯВКИ И ВАЛИДАЦИЯ ФОРМ
  // =========================================================================
  const quickLeadModalEl = document.getElementById('quickLeadModal');

  function openQuickLeadModal(prefillComment = '') {
    if (!quickLeadModalEl || typeof bootstrap === 'undefined') return;
    const commentField = document.getElementById('modalLeadComment');
    const formBox = document.getElementById('modalLeadFormWrap');
    const successBox = document.getElementById('modalLeadSuccessWrap');
    if (formBox) formBox.classList.remove('d-none');
    if (successBox) successBox.classList.add('d-none');
    if (commentField && prefillComment) commentField.value = prefillComment;
    bootstrap.Modal.getOrCreateInstance(quickLeadModalEl).show();
  }

  // Проверка формата телефона Кыргызстана (+996 и 9 цифр)
  function isValidKgPhone(phoneStr) {
    const digits = phoneStr.replace(/\D/g, '');
    return /^996\d{9}$/.test(digits);
  }

  function setupLeadFormValidation(formId, phoneId, nameId, successWrapId, formWrapId, ticketId, sourcePage = 'website') {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById(nameId);
      const phoneInput = document.getElementById(phoneId);
      let valid = true;

      if (nameInput) {
        if (nameInput.value.trim().length < 2) {
          nameInput.classList.add('is-invalid');
          valid = false;
        } else {
          nameInput.classList.remove('is-invalid');
        }
      }

      if (phoneInput) {
        if (!isValidKgPhone(phoneInput.value)) {
          phoneInput.classList.add('is-invalid');
          valid = false;
        } else {
          phoneInput.classList.remove('is-invalid');
        }
      }

      if (!valid) return;

      const objTypeEl = document.getElementById('contactObjType');
      const commentEl = form.querySelector('textarea');
      let ticketNum = `ARCH-2026-${Math.floor(1000 + Math.random() * 9000)}`;

      if (window.AlaTooDB && typeof window.AlaTooDB.submitLeadToDatabase === 'function') {
        try {
          const saved = await window.AlaTooDB.submitLeadToDatabase({
            name: nameInput ? nameInput.value : 'Клиент',
            phone: phoneInput ? phoneInput.value : '',
            objType: objTypeEl ? objTypeEl.value : 'Консультация / Смета',
            comment: commentEl ? commentEl.value : '',
            source: sourcePage
          });
          if (saved && saved.id) ticketNum = saved.id;
        } catch (err) {
          console.error('Ошибка сохранения заявки в базу:', err);
        }
      }

      const ticketEl = document.getElementById(ticketId);
      if (ticketEl) ticketEl.textContent = ticketNum;

      const formWrap = document.getElementById(formWrapId);
      const successWrap = document.getElementById(successWrapId);
      if (formWrap && successWrap) {
        formWrap.classList.add('d-none');
        successWrap.classList.remove('d-none');
      }
      form.reset();
    });
  }

  const pageName = window.location.pathname.split('/').pop() || 'index.html';

  // Форма на странице contact.html
  setupLeadFormValidation(
    'contactConsultForm',
    'contactPhone',
    'contactName',
    'contactSuccessAlert',
    'contactFormWrap',
    'contactTicketNum',
    pageName
  );

  // Форма в глобальном модальном окне «Обсудить проект»
  setupLeadFormValidation(
    'quickLeadForm',
    'modalLeadPhone',
    'modalLeadName',
    'modalLeadSuccessWrap',
    'modalLeadFormWrap',
    'modalLeadTicketNum',
    pageName
  );

  // Кнопка повторной отправки на contact.html
  const btnResetContactForm = document.getElementById('btnResetContactForm');
  if (btnResetContactForm) {
    btnResetContactForm.addEventListener('click', () => {
      const formWrap = document.getElementById('contactFormWrap');
      const successWrap = document.getElementById('contactSuccessAlert');
      if (formWrap && successWrap) {
        successWrap.classList.add('d-none');
        formWrap.classList.remove('d-none');
      }
    });
  }

  // =========================================================================
  // 7. ПРЕМИАЛЬНЫЕ АРХИТЕКТУРНЫЕ АНИМАЦИИ И МИКРО-ВЗАИМОДЕЙСТВИЯ
  // =========================================================================
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 7.1. Шторка переходов между страницами
  if (!prefersReducedMotion) {
    const curtain = document.createElement('div');
    curtain.className = 'arch-page-curtain is-loading';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = `
      <div class="arch-curtain-logo">
        <span class="brand-square"></span>
        <span>ALA-TOO ARCH</span>
      </div>
      <div class="arch-curtain-line-track">
        <div class="arch-curtain-line-fill"></div>
      </div>
    `;
    document.body.appendChild(curtain);

    requestAnimationFrame(() => {
      setTimeout(() => {
        curtain.classList.remove('is-loading');
        curtain.classList.add('is-open');
      }, 180);
    });

    window.addEventListener('pageshow', () => {
      curtain.classList.remove('is-closing', 'is-loading');
      curtain.classList.add('is-open');
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return;
      if (link.hasAttribute('data-bs-toggle')) return;

      const rawHref = link.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
        return;
      }

      try {
        const targetUrl = new URL(link.href, window.location.href);
        if (targetUrl.origin !== window.location.origin) return;
        if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;

        e.preventDefault();
        curtain.classList.remove('is-open');
        curtain.classList.add('is-closing');
        setTimeout(() => {
          window.location.href = targetUrl.href;
        }, 380);
      } catch {
        // Игнорируем некорректный URL
      }
    });
  }

  // 7.2. Индикатор прогресса скролла и мягкий параллакс чертёжной сетки
  const scrollBar = document.createElement('div');
  scrollBar.className = 'arch-scroll-progress';
  scrollBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scrollBar);

  const gridLinesList = document.querySelectorAll('.arch-grid-lines');
  let scrollRafPending = false;

  const updateScrollEffects = () => {
    scrollRafPending = false;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
    scrollBar.style.transform = `scaleX(${progress})`;

    if (!prefersReducedMotion && gridLinesList.length > 0) {
      gridLinesList.forEach((grid) => {
        const rect = grid.parentElement ? grid.parentElement.getBoundingClientRect() : null;
        if (!rect) return;
        const offset = Math.max(-24, Math.min(24, rect.top * -0.04));
        grid.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollRafPending) {
      scrollRafPending = true;
      requestAnimationFrame(updateScrollEffects);
    }
  }, { passive: true });
  updateScrollEffects();

  // 7.3. Магнитные кнопки (только для мыши)
  if (!prefersReducedMotion && isFinePointer) {
    document.querySelectorAll('.btn-arch, .btn-arch-outline').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
        const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 2).toFixed(1)}px, 0)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // 7.5. 3D-наклон (tilt) карточек проектов и услуг
  window.initArchCardTilt = (root = document) => {
    if (prefersReducedMotion || !isFinePointer) return;
    root.querySelectorAll('.project-card, .competency-card, .package-card').forEach((card) => {
      if (card.dataset.tiltBound === '1') return;
      card.dataset.tiltBound = '1';
      card.addEventListener('mouseenter', () => {
        card.style.transitionDelay = '0ms';
        card.style.transition = 'transform 0.12s ease-out, border-color 0.35s ease, background-color 0.35s ease';
      });
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = (x * 6).toFixed(2);
        const rotX = (-y * 6).toFixed(2);
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transition = '';
        card.style.transform = '';
      });
    });
  };
  window.initArchCardTilt(document);

  // 7.6. Каскадное появление секций, заголовков и карточек (IntersectionObserver)
  let revealObserver = null;
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          setTimeout(() => {
            entry.target.style.transitionDelay = '';
          }, 800);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
  }

  window.observeArchReveals = (root = document) => {
    const headings = root.querySelectorAll('section h2, section .arch-eyebrow');
    headings.forEach((el) => {
      if (el.closest('#authSection') || el.closest('#dashboardSection')) return;
      el.classList.add('arch-reveal-mask');
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        el.classList.add('is-visible');
      }
    });

    const cards = root.querySelectorAll('.project-card, .competency-card, .package-card, .stat-metric-box, .contact-info-card, .timeline-step-card');
    cards.forEach((card, index) => {
      card.classList.add('arch-reveal');
      card.style.transitionDelay = `${(index % 4) * 75}ms`;
      if (revealObserver) {
        revealObserver.observe(card);
      } else {
        card.classList.add('is-visible');
      }
    });
  };
  window.observeArchReveals(document);

});
