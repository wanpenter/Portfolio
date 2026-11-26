(() => {
  const motion = window.Motion;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactStage = matchMedia('(max-width: 960px)');
  const ease = [0.16, 1, 0.3, 1];

  const header = document.querySelector('.topbar');
  const chapterRail = document.querySelector('.chapter-rail');
  const progressBar = document.querySelector('.chapter-progress-bar');

  /* ============================================
     0. SYNC HEADER & RAIL HEIGHT VARIABLES
     ============================================ */
  function syncLayoutVars() {
    if (header) {
      const h = Math.max(48, Math.min(80, header.offsetHeight));
      document.documentElement.style.setProperty('--header-h', `${h}px`);
    }
    if (chapterRail) {
      const r = Math.max(44, Math.min(72, chapterRail.offsetHeight));
      document.documentElement.style.setProperty('--rail-h', `${r}px`);
    }
  }
  syncLayoutVars();
  addEventListener('resize', syncLayoutVars, { passive: true });

  /* ============================================
     1. CHAPTER RAIL SCROLLSPY + DUAL-TONE FLIP
     ============================================ */
  const chapterLinks = [...document.querySelectorAll('.chapter-link[href^="#"]')];
  const chapterEntries = chapterLinks
    .map((link) => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      return target ? { link, target } : null;
    })
    .filter(Boolean);
  const darkBands = [...document.querySelectorAll('.band-dark')];

  let activeChapter = null;
  let spyFrame = 0;

  function updateRail() {
    spyFrame = 0;
    const headerH = header ? header.getBoundingClientRect().height : 56;
    const railH = chapterRail ? chapterRail.getBoundingClientRect().height : 46;
    const marker = headerH + railH + 64;

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const frac = Math.max(0, Math.min(1, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${frac})`;
    }

    if (chapterRail) {
      const railBottom = headerH + railH * 0.5;
      let onDark = false;
      for (let i = 0; i < darkBands.length; i++) {
        const rect = darkBands[i].getBoundingClientRect();
        if (rect.top <= railBottom && rect.bottom >= railBottom) {
          onDark = true;
          break;
        }
      }
      chapterRail.classList.toggle('is-on-dark', onDark);
    }

    if (!chapterEntries.length) return;
    let current = chapterEntries[0];
    for (let i = 0; i < chapterEntries.length; i++) {
      if (chapterEntries[i].target.getBoundingClientRect().top > marker) break;
      current = chapterEntries[i];
    }
    if (document.documentElement.scrollHeight - innerHeight - scrollY <= 4) {
      current = chapterEntries[chapterEntries.length - 1];
    }

    if (activeChapter !== current) {
      if (activeChapter) activeChapter.link.removeAttribute('aria-current');
      current.link.setAttribute('aria-current', 'location');
      activeChapter = current;
      const railInner = chapterRail?.querySelector('.chapter-rail-inner');
      if (railInner && railInner.scrollWidth > railInner.clientWidth) {
        const linkRect = current.link.getBoundingClientRect();
        const railRect = railInner.getBoundingClientRect();
        if (linkRect.left < railRect.left + 12) {
          railInner.scrollLeft += linkRect.left - railRect.left - 12;
        } else if (linkRect.right > railRect.right - 12) {
          railInner.scrollLeft += linkRect.right - railRect.right + 12;
        }
      }
    }
  }

  function scheduleRail() {
    if (!spyFrame) spyFrame = requestAnimationFrame(updateRail);
  }
  addEventListener('scroll', scheduleRail, { passive: true });
  addEventListener('resize', scheduleRail);
  updateRail();

  /* ============================================
     2. HERO PARALLAX & CONSOLE EMERGENCE
     ============================================ */
  const opening = document.querySelector('.workshop-opening');
  const scene = opening?.querySelector('.workshop-scene');
  const demoSection = document.getElementById('project-demo');
  const emergenceShell = demoSection?.querySelector('.emergence-shell');
  const scrollCleanup = [];

  function bindMotionScrolls() {
    while (scrollCleanup.length) scrollCleanup.pop()();
    if (!motion || reducedMotion.matches) {
      opening?.classList.remove('is-entering');
      return;
    }

    if (opening && scene) {
      const stopHero = motion.scroll((progress) => {
        scene.style.setProperty('--bay-scroll', progress.toFixed(4));
      }, { target: opening, offset: ['start start', 'end start'] });
      scrollCleanup.push(() => {
        stopHero();
        scene.style.removeProperty('--bay-scroll');
      });
    }

    if (demoSection && emergenceShell) {
      const stopDemo = motion.scroll((progress) => {
        emergenceShell.style.setProperty('--console-emerge', progress.toFixed(4));
      }, { target: demoSection, offset: ['start 95%', 'start 32%'] });
      scrollCleanup.push(() => {
        stopDemo();
        emergenceShell.style.removeProperty('--console-emerge');
      });
    }
  }

  if (opening && scene && !reducedMotion.matches && !location.hash && scrollY < opening.offsetHeight / 3) {
    scene.querySelector('img')?.addEventListener('animationend', () => {
      opening.classList.remove('is-entering');
    }, { once: true });
    opening.classList.add('is-entering');
  }

  /* ============================================
     3. PINNED TERMINAL STORY STAGE + RECEIPT SIM
     ============================================ */
  const STORY_BEATS = [
    {
      role: 'Portal Gateway',
      counter: '01 / 05',
      screens: [
        {
          src: '../assets/img/projects/workshop-system/main-login.png',
          label: 'Main portal',
          title: 'Main login interface',
          caption: 'Entry portal for TorquePro Bukit Gambir routing Staff Login, Customer Login, or clean exit.',
          alt: 'Main login screen for the TorquePro Workshop Appointment System with staff and customer login options',
        },
        {
          src: '../assets/img/projects/workshop-system/staff-login.png',
          label: 'Staff role selection',
          title: 'Staff role gateway',
          caption: 'Staff authenticate into either the Administrator or Mechanic workspace.',
          alt: 'Staff login screen offering administrator and mechanic roles',
        },
      ],
    },
    {
      role: 'Customer Flow',
      counter: '02 / 05',
      screens: [
        {
          src: '../assets/img/projects/workshop-system/engine-service-booking.png',
          label: 'Booking confirmation',
          title: 'Engine service booking flow',
          caption: 'Customer chooses Change Engine Plug (5027, RM145), assigns Mechanic Jai (3004), and confirms 2025-01-23 13:00.',
          alt: 'Engine service booking flow showing services, mechanics, date, time, and confirmation',
        },
        {
          src: '../assets/img/projects/workshop-system/service-selection.png',
          label: 'Service categories',
          title: 'Workshop service categories',
          caption: 'Five structured service categories: engine, tire, brake, electrical, and cooling systems.',
          alt: 'Service selection menu listing engine, tire, brake, electrical, and cooling system services',
        },
        {
          src: '../assets/img/projects/workshop-system/customer-menu.png',
          label: 'Customer menu',
          title: 'Customer dashboard',
          caption: 'Single menu to book appointments, inspect history and receipts, cancel bookings, or update details.',
          alt: 'Customer menu with booking, appointment details, cancellation, and profile options',
        },
        {
          src: '../assets/img/projects/workshop-system/customer-login.png',
          label: 'Customer login',
          title: 'Customer access & registration',
          caption: 'Returning customers sign in directly; new customers register with vehicle plate validation.',
          alt: 'Customer login screen with registration and back options',
        },
      ],
    },
    {
      role: 'Mechanic Queue',
      counter: '03 / 05',
      screens: [
        {
          src: '../assets/img/projects/workshop-system/mechanic-appointments.png',
          label: 'Status update',
          title: 'Assigned jobs & completion control',
          caption: 'Mechanics review vehicle plate numbers, scheduled dates, and mark pending jobs Completed by ID.',
          alt: 'Mechanic appointment list with status update controls',
        },
        {
          src: '../assets/img/projects/workshop-system/mechanic-menu.png',
          label: 'Mechanic menu',
          title: 'Mechanic workspace menu',
          caption: 'Focused access to assigned appointments and personal mechanic profile details.',
          alt: 'Mechanic menu with appointment information and profile options',
        },
      ],
    },
    {
      role: 'Receipt & Profile',
      counter: '04 / 05',
      screens: [
        {
          src: '../assets/img/projects/workshop-system/appointment-details-receipt.png',
          label: 'Generated receipt',
          title: 'Auto-calculated 6% tax receipt',
          caption: 'Completed services for Nizam tally RM145.00 subtotal + RM8.70 (6% tax) = RM153.70 total.',
          alt: 'Completed appointment details and generated receipt with price, tax, and total',
        },
        {
          src: '../assets/img/projects/workshop-system/appointment-date.png',
          label: 'Booked dates',
          title: 'Appointment date selector',
          caption: 'Customers pick any booked date to inspect job statuses or print completed receipts.',
          alt: 'List of dates with booked appointments',
        },
        {
          src: '../assets/img/projects/workshop-system/customer-profile.png',
          label: 'Editable profile',
          title: 'Customer & vehicle profile',
          caption: 'Customers review and update personal contact details and registered vehicle plate numbers.',
          alt: 'Customer profile with editable personal and vehicle details',
        },
        {
          src: '../assets/img/projects/workshop-system/exit-screen.png',
          label: 'Session close',
          title: 'Clean session exit',
          caption: 'Clear confirmation marks the end of the C++ console session.',
          alt: 'Exit screen thanking the user for using the system',
        },
      ],
    },
    {
      role: 'Admin Control',
      counter: '05 / 05',
      screens: [
        {
          src: '../assets/img/projects/workshop-system/admin-menu.png',
          label: '12-option menu',
          title: 'Administrator command center',
          caption: 'Full CRUD control over mechanics, services, customers, appointments, and annual reporting.',
          alt: 'Administrator menu with mechanic, service, customer, appointment, and reporting options',
        },
        {
          src: '../assets/img/projects/workshop-system/customer-list.png',
          label: 'Customer records',
          title: 'Password-masked customer records',
          caption: 'Registered customers and vehicle plates are listed while account passwords stay hidden.',
          alt: 'Customer records displayed without passwords',
        },
        {
          src: '../assets/img/projects/workshop-system/annual-summary.png',
          label: 'Annual summary',
          title: '2024 annual summary output',
          caption: 'MySQL aggregation rendered in-console: 21 bookings, RM4,295 revenue, and 12-month ASCII bars.',
          alt: 'Annual summary showing appointments, sales, customers, popular services, completion rate, and monthly revenue',
        },
      ],
    },
  ];

  const storyStage = document.querySelector('.story-stage');
  const storySteps = [...document.querySelectorAll('.story-step')];
  const mobileStoryTabs = [...document.querySelectorAll('.story-mobile-tab')];
  const terminalRole = document.getElementById('terminal-role');
  const terminalCounter = document.getElementById('terminal-counter');
  const terminalProgress = document.getElementById('terminal-progress-fill');
  const terminalImg = document.getElementById('terminal-screen-img');
  const terminalScreenBtn = document.getElementById('terminal-screen-btn');
  const terminalTitle = document.getElementById('terminal-caption-title');
  const terminalDesc = document.getElementById('terminal-caption-desc');
  const terminalSubtabs = document.getElementById('terminal-subtabs');
  const terminalViewport = document.getElementById('terminal-viewport');
  const terminalCaptionBar = document.getElementById('terminal-caption-bar');
  const simToggleBtn = document.getElementById('terminal-sim-toggle');
  const simPanel = document.getElementById('terminal-sim');

  let activeBeat = -1;
  let activeScreenIdx = 0;
  let screenAnim = null;
  let simOpen = false;

  function renderSubScreen(beatIndex, screenIndex, animateChange = true) {
    const beat = STORY_BEATS[beatIndex];
    const screen = beat?.screens[screenIndex];
    if (!screen || !terminalImg) return;

    activeScreenIdx = screenIndex;
    terminalImg.src = screen.src;
    terminalImg.alt = screen.alt;
    terminalTitle.textContent = screen.title;
    terminalDesc.textContent = screen.caption;

    if (terminalScreenBtn) {
      terminalScreenBtn.dataset.lightboxSrc = screen.src;
      terminalScreenBtn.dataset.lightboxTitle = screen.title;
      terminalScreenBtn.dataset.lightboxCaption = screen.caption;
      terminalScreenBtn.dataset.lightboxGroup = `story-beat-${beatIndex}`;
      terminalScreenBtn.dataset.lightboxIndex = String(screenIndex);
    }

    const buttons = terminalSubtabs?.querySelectorAll('.subtab-btn') || [];
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', String(i === screenIndex));
    }

    if (animateChange && motion && !reducedMotion.matches) {
      screenAnim?.cancel();
      screenAnim = motion.animate(
        terminalImg,
        { opacity: [0.35, 1], transform: ['translateY(8px) scale(0.985)', 'translateY(0px) scale(1)'] },
        { duration: 0.28, ease }
      );
    }
  }

  function setActiveBeat(index, animateChange = true) {
    if (index < 0 || index >= STORY_BEATS.length || index === activeBeat) return;
    activeBeat = index;
    const beat = STORY_BEATS[index];

    for (let i = 0; i < storySteps.length; i++) {
      storySteps[i].classList.toggle('is-active', i === index);
      storySteps[i].setAttribute('aria-current', i === index ? 'step' : 'false');
    }
    for (let i = 0; i < mobileStoryTabs.length; i++) {
      mobileStoryTabs[i].setAttribute('aria-pressed', String(i === index));
    }

    if (terminalRole) terminalRole.textContent = beat.role;
    if (terminalCounter) terminalCounter.textContent = beat.counter;
    if (terminalProgress) {
      terminalProgress.style.transform = `scaleX(${(index + 1) / STORY_BEATS.length})`;
    }

    if (terminalSubtabs) {
      terminalSubtabs.replaceChildren();
      beat.screens.forEach((scr, sIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'subtab-btn';
        btn.textContent = scr.label;
        btn.setAttribute('aria-pressed', String(sIdx === 0));
        btn.addEventListener('click', () => {
          if (simOpen) setSimMode(false);
          renderSubScreen(index, sIdx, true);
        });
        terminalSubtabs.append(btn);
      });
    }

    renderSubScreen(index, 0, animateChange);
  }

  function setSimMode(open) {
    simOpen = open;
    if (!simToggleBtn || !simPanel) return;
    simToggleBtn.setAttribute('aria-pressed', String(open));
    simToggleBtn.textContent = open ? 'Back to screenshots' : 'Try 6% receipt sim';
    simPanel.hidden = !open;
    if (terminalViewport) terminalViewport.hidden = open;
    if (terminalCaptionBar) terminalCaptionBar.hidden = open;
    if (terminalSubtabs) terminalSubtabs.hidden = open;
  }

  simToggleBtn?.addEventListener('click', () => setSimMode(!simOpen));

  /* Mini 6% receipt simulator calculation */
  const simCheckboxes = [...document.querySelectorAll('[data-sim-service]')];
  const simRowsEl = document.getElementById('sim-receipt-rows');
  const simSubtotalEl = document.getElementById('sim-subtotal');
  const simTaxEl = document.getElementById('sim-tax');
  const simTotalEl = document.getElementById('sim-total');

  function updateReceiptSim() {
    if (!simRowsEl) return;
    let subtotal = 0;
    simRowsEl.replaceChildren();
    let count = 0;

    for (let i = 0; i < simCheckboxes.length; i++) {
      const box = simCheckboxes[i];
      const rowWrap = box.closest('.sim-service-opt');
      rowWrap?.classList.toggle('is-selected', box.checked);
      if (!box.checked) continue;
      count++;
      const price = Number(box.dataset.price || 0);
      subtotal += price;
      const line = document.createElement('div');
      line.className = 'sim-row';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = box.dataset.name || '';
      const priceSpan = document.createElement('span');
      priceSpan.className = 'tabular';
      priceSpan.textContent = `RM ${price.toFixed(2)}`;
      line.append(nameSpan, priceSpan);
      simRowsEl.append(line);
    }

    if (count === 0) {
      const empty = document.createElement('p');
      empty.className = 'sim-empty-msg';
      empty.textContent = 'Select at least one engine service above to calculate the receipt.';
      simRowsEl.append(empty);
    }

    const tax = subtotal * 0.06;
    const total = subtotal + tax;
    if (simSubtotalEl) simSubtotalEl.textContent = `RM ${subtotal.toFixed(2)}`;
    if (simTaxEl) simTaxEl.textContent = `RM ${tax.toFixed(2)}`;
    if (simTotalEl) simTotalEl.textContent = `RM ${total.toFixed(2)}`;
  }

  simCheckboxes.forEach((cb) => cb.addEventListener('change', updateReceiptSim));
  updateReceiptSim();

  storySteps.forEach((stepEl, idx) => {
    stepEl.addEventListener('click', () => {
      if (simOpen) setSimMode(false);
      setActiveBeat(idx, true);
    });
    stepEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (simOpen) setSimMode(false);
        setActiveBeat(idx, true);
      }
    });
  });

  mobileStoryTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      if (simOpen) setSimMode(false);
      setActiveBeat(idx, true);
    });
  });

  let storyObserver = null;
  function syncStoryMode() {
    storyObserver?.disconnect();
    storyObserver = null;

    if (storyStage) {
      storyStage.classList.toggle('is-compact-ready', compactStage.matches);
    }
    if (activeBeat < 0) setActiveBeat(0, false);

    if (compactStage.matches || reducedMotion.matches) return;

    storyObserver = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            const idx = Number(entries[i].target.dataset.step);
            if (!Number.isNaN(idx)) setActiveBeat(idx, true);
          }
        }
      },
      { rootMargin: '-38% 0px -42% 0px', threshold: 0.05 }
    );
    storySteps.forEach((el) => storyObserver.observe(el));
  }

  /* ============================================
     4. LIVE SCROLL-LIT 5-TABLE ERD & BLUEPRINTS
     ============================================ */
  const ERD_META = {
    appointment: {
      title: 'appointment (Central Relational Hub)',
      desc: 'Connects customer, service, and mechanic records into scheduled workshop slots with status enum tracking.',
      cols: [
        'AppointmentID (PK · int)',
        'ServiceID (FK -> service)',
        'CustomerID (FK -> customer)',
        'MechanicID (FK -> mechanic)',
        'ServiceName (varchar)',
        'Date (date)',
        'Time (varchar)',
        "Status (enum: Pending | Completed | Canceled)",
      ],
    },
    customer: {
      title: 'customer',
      desc: 'Stores registered vehicle owners, validated Malaysian plate numbers, and login credentials.',
      cols: [
        'CustomerID (PK · int)',
        'NoPlat (varchar · regex validated)',
        'Name (varchar)',
        'Password (varchar · hidden in admin list)',
        'Address (varchar)',
        'Phone (varchar)',
        'Email (varchar)',
      ],
    },
    mechanic: {
      title: 'mechanic',
      desc: 'Maintains specialist workshop technicians assigned to service categories like Engine, Tire, or Brake.',
      cols: [
        'MechanicID (PK · int)',
        'Name (varchar)',
        'Specialization (varchar)',
        'Phone (varchar)',
      ],
    },
    service: {
      title: 'service',
      desc: 'Catalog of available maintenance packages and RM pricing managed by administrators and referenced by bookings.',
      cols: [
        'ServiceID (PK · int)',
        'ServiceName (varchar)',
        'Price (RM)',
      ],
    },
    admin: {
      title: 'admin',
      desc: 'Administrator accounts authorised to run full CRUD operations on services, mechanics, appointments, and annual reports.',
      cols: [
        'AdminID (PK · int)',
        'Password (varchar)',
        'Name (varchar)',
        'Phone (varchar)',
        'Email (varchar)',
      ],
    },
  };

  const ERD_LINKS = [
    { from: 'admin', to: 'service' },
    { from: 'service', to: 'appointment' },
    { from: 'mechanic', to: 'appointment' },
    { from: 'customer', to: 'appointment' },
  ];

  const erdStage = document.querySelector('.erd-stage');
  const erdSvg = erdStage?.querySelector('.erd-svg');
  const erdNodes = [...document.querySelectorAll('.erd-node[data-table]')];
  const erdInspectorTitle = document.getElementById('erd-inspector-title');
  const erdInspectorDesc = document.getElementById('erd-inspector-desc');
  const erdInspectorCols = document.getElementById('erd-inspector-cols');

  let erdLivePaths = [];
  let selectedTable = 'appointment';
  let erdDrawProgress = 1;

  function buildErdPaths() {
    if (!erdStage || !erdSvg || compactStage.matches) return;
    const stageRect = erdStage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    erdSvg.setAttribute('width', `${Math.round(stageRect.width)}`);
    erdSvg.setAttribute('height', `${Math.round(stageRect.height)}`);
    erdSvg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
    erdSvg.replaceChildren();
    erdLivePaths = [];

    const centers = {};
    for (let i = 0; i < erdNodes.length; i++) {
      const node = erdNodes[i];
      const r = node.getBoundingClientRect();
      centers[node.dataset.table] = {
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
      };
    }

    for (let i = 0; i < ERD_LINKS.length; i++) {
      const link = ERD_LINKS[i];
      const a = centers[link.from];
      const b = centers[link.to];
      if (!a || !b) continue;
      const midX = (a.x + b.x) / 2;
      const d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${midX.toFixed(1)} ${a.y.toFixed(1)}, ${midX.toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;

      const base = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      base.setAttribute('d', d);
      base.setAttribute('class', 'erd-path-base');

      const live = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      live.setAttribute('d', d);
      live.setAttribute('class', 'erd-path-live');
      live.dataset.from = link.from;
      live.dataset.to = link.to;

      erdSvg.append(base, live);
      const len = live.getTotalLength();
      live.style.strokeDasharray = `${len}`;
      live.style.strokeDashoffset = `${len * (1 - erdDrawProgress)}`;
      erdLivePaths.push({ el: live, len, from: link.from, to: link.to });
    }
    highlightErdLinks(selectedTable);
  }

  function highlightErdLinks(tableKey) {
    for (let i = 0; i < erdLivePaths.length; i++) {
      const p = erdLivePaths[i];
      const connected = tableKey === 'appointment'
        ? (p.from === 'appointment' || p.to === 'appointment')
        : (p.from === tableKey || p.to === tableKey);
      p.el.classList.toggle('is-highlighted', connected);
      p.el.classList.toggle('is-dimmed', !connected);
    }
  }

  function selectErdTable(tableKey) {
    const info = ERD_META[tableKey];
    if (!info) return;
    selectedTable = tableKey;
    for (let i = 0; i < erdNodes.length; i++) {
      erdNodes[i].setAttribute('aria-pressed', String(erdNodes[i].dataset.table === tableKey));
    }
    if (erdInspectorTitle) erdInspectorTitle.textContent = info.title;
    if (erdInspectorDesc) erdInspectorDesc.textContent = info.desc;
    if (erdInspectorCols) {
      erdInspectorCols.replaceChildren();
      info.cols.forEach((c) => {
        const li = document.createElement('li');
        li.textContent = c;
        erdInspectorCols.append(li);
      });
    }
    highlightErdLinks(tableKey);
  }

  erdNodes.forEach((node) => {
    node.addEventListener('click', () => selectErdTable(node.dataset.table));
  });
  selectErdTable('appointment');

  function bindErdScroll() {
    if (!erdStage) return;
    if (!motion || reducedMotion.matches || compactStage.matches) {
      erdDrawProgress = 1;
      buildErdPaths();
      return;
    }
    const rect = erdStage.getBoundingClientRect();
    erdDrawProgress = rect.top < innerHeight * 0.7 ? 1 : 0.2;
    buildErdPaths();
    const stopErd = motion.scroll((progress) => {
      erdDrawProgress = Math.max(0.2, Math.min(1, progress));
      for (let i = 0; i < erdLivePaths.length; i++) {
        const item = erdLivePaths[i];
        item.el.style.strokeDashoffset = `${item.len * (1 - erdDrawProgress)}`;
      }
    }, { target: erdStage, offset: ['start 92%', 'center 60%'] });
    scrollCleanup.push(stopErd);
  }

  let erdResizeFrame = 0;
  if (erdStage && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!erdResizeFrame) {
        erdResizeFrame = requestAnimationFrame(() => {
          erdResizeFrame = 0;
          buildErdPaths();
        });
      }
    }).observe(erdStage);
  }

  /* Generic accessible tablists (Blueprints + C++ Engineering) */
  function initTablist(container) {
    const tabs = [...container.querySelectorAll('[role="tab"]')];
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    function activate(index, moveFocus = false) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (panels[i]) panels[i].hidden = !active;
      });
      if (moveFocus) tabs[index]?.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          activate((index + 1) % tabs.length, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          activate((index - 1 + tabs.length) % tabs.length, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          activate(0, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          activate(tabs.length - 1, true);
        }
      });
    });
  }

  document.querySelectorAll('[data-tablist]').forEach(initTablist);

  /* ============================================
     5. 2024 ANNUAL TELEMETRY & RAW CONSOLE TOGGLE
     ============================================ */
  const telemetryCard = document.querySelector('.telemetry-card');
  const rawToggleBtn = document.getElementById('telemetry-raw-toggle');
  const chartView = document.getElementById('telemetry-chart-view');
  const rawView = document.getElementById('telemetry-raw-view');
  const salesBars = [...document.querySelectorAll('.sales-bar')];
  const kpiCounters = [...document.querySelectorAll('[data-count-to]')];
  let telemetryAnimated = false;

  rawToggleBtn?.addEventListener('click', () => {
    const showingRaw = rawToggleBtn.getAttribute('aria-pressed') === 'true';
    const nextRaw = !showingRaw;
    rawToggleBtn.setAttribute('aria-pressed', String(nextRaw));
    rawToggleBtn.textContent = nextRaw ? 'View interactive chart' : 'View raw C++ console output';
    if (chartView) chartView.hidden = nextRaw;
    if (rawView) rawView.hidden = !nextRaw;
  });

  function formatKpi(value, el) {
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const decimals = Number(el.dataset.decimals || 0);
    const formatted = decimals > 0
      ? value.toFixed(decimals)
      : Math.round(value).toLocaleString('en-US');
    return `${prefix}${formatted}${suffix}`;
  }

  function animateTelemetry() {
    if (telemetryAnimated || !motion || reducedMotion.matches) return;
    telemetryAnimated = true;

    if (salesBars.length) {
      motion.animate(
        salesBars,
        { transform: ['scaleY(0)', 'scaleY(1)'] },
        { duration: 0.55, delay: motion.stagger(0.032), ease }
      );
    }

    kpiCounters.forEach((el) => {
      const target = Number(el.dataset.countTo || 0);
      motion.animate(0, target, {
        duration: 0.72,
        ease,
        onUpdate(latest) {
          el.textContent = formatKpi(latest, el);
        },
      });
    });
  }

  if (telemetryCard && motion && !reducedMotion.matches) {
    motion.inView(telemetryCard, () => {
      animateTelemetry();
    }, { amount: 0.25 });
  }

  /* ============================================
     6. FULL-RESOLUTION NATIVE LIGHTBOX DIALOG
     ============================================ */
  const lightbox = document.getElementById('workshop-lightbox');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCaption = document.getElementById('lightbox-caption');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbStage = document.getElementById('lightbox-stage');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbZoom = document.getElementById('lightbox-zoom');
  const lbClose = document.getElementById('lightbox-close');

  let lbItems = [];
  let lbIndex = 0;

  function renderLightboxItem() {
    const item = lbItems[lbIndex];
    if (!item || !lbStage) return;
    const img = document.createElement('img');
    img.id = 'lightbox-img';
    img.src = item.src;
    img.alt = item.alt || item.title || '';
    lbStage.replaceChildren(img);
    if (lbTitle) lbTitle.textContent = item.title || '';
    if (lbCaption) lbCaption.textContent = item.caption || '';
    if (lbCounter) {
      lbCounter.textContent = lbItems.length > 1 ? `${lbIndex + 1} / ${lbItems.length}` : 'Full resolution';
    }
    lbStage.classList.toggle('is-light-bg', Boolean(item.lightBg));
    lbStage.classList.remove('is-zoomed');
    lbStage.scrollTo(0, 0);
    if (lbZoom) lbZoom.textContent = '100% zoom';
    const hasMulti = lbItems.length > 1;
    if (lbPrev) lbPrev.hidden = !hasMulti;
    if (lbNext) lbNext.hidden = !hasMulti;
  }

  function openLightbox(items, startIndex = 0) {
    if (!lightbox || typeof lightbox.showModal !== 'function' || !items.length) return;
    lbItems = items;
    lbIndex = Math.max(0, Math.min(items.length - 1, startIndex));
    renderLightboxItem();
    lightbox.showModal();
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-lightbox-src]');
    if (!trigger) return;

    const group = trigger.dataset.lightboxGroup;
    if (group && group.startsWith('story-beat-')) {
      const beatIdx = Number(group.replace('story-beat-', ''));
      const beat = STORY_BEATS[beatIdx];
      if (beat) {
        const startIdx = Number(trigger.dataset.lightboxIndex || 0);
        openLightbox(beat.screens, startIdx);
        return;
      }
    }

    if (group) {
      const siblings = [...document.querySelectorAll(`[data-lightbox-group="${CSS.escape(group)}"]`)];
      const items = siblings.map((el) => ({
        src: el.dataset.lightboxSrc,
        title: el.dataset.lightboxTitle || '',
        caption: el.dataset.lightboxCaption || '',
        alt: el.querySelector('img')?.alt || '',
        lightBg: el.hasAttribute('data-lightbox-light'),
      }));
      openLightbox(items, Math.max(0, siblings.indexOf(trigger)));
      return;
    }

    openLightbox([{
      src: trigger.dataset.lightboxSrc,
      title: trigger.dataset.lightboxTitle || '',
      caption: trigger.dataset.lightboxCaption || '',
      alt: trigger.querySelector('img')?.alt || '',
      lightBg: trigger.hasAttribute('data-lightbox-light'),
    }], 0);
  });

  lbPrev?.addEventListener('click', () => {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
    renderLightboxItem();
  });

  lbNext?.addEventListener('click', () => {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + 1) % lbItems.length;
    renderLightboxItem();
  });

  lbZoom?.addEventListener('click', () => {
    if (!lbStage) return;
    const zoomed = lbStage.classList.toggle('is-zoomed');
    lbZoom.textContent = zoomed ? 'Fit screen' : '100% zoom';
    lbStage.scrollTo(0, 0);
  });

  lbClose?.addEventListener('click', () => lightbox?.close());
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox?.addEventListener('keydown', (event) => {
    if (lbItems.length < 2) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      lbIndex = (lbIndex + 1) % lbItems.length;
      renderLightboxItem();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
      renderLightboxItem();
    }
  });

  /* ============================================
     7. BOOT & RESPONSIVE RE-SYNC
     ============================================ */
  function syncAll() {
    bindMotionScrolls();
    bindErdScroll();
    syncStoryMode();
    scheduleRail();
  }

  reducedMotion.addEventListener('change', syncAll);
  compactStage.addEventListener('change', syncAll);
  syncAll();
})();
