(() => {
  const motion = window.Motion;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactStage = matchMedia('(max-width: 960px)');
  const ease = [0.16, 1, 0.3, 1];

  const header = document.querySelector('.topbar');
  const chapterRail = document.querySelector('.chapter-rail');
  const progressBar = document.querySelector('.chapter-progress-bar');

  /* Sync fixed header & rail height without ResizeObserver loops */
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

  /* Chapter rail scrollspy + dark band flip */
  const chapterLinks = [...document.querySelectorAll('.chapter-link[href^="#"]')];
  const chapterEntries = chapterLinks
    .map((link) => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      return target ? { link, target } : null;
    })
    .filter(Boolean);
  const darkBand = document.querySelector('.stage-band');

  let activeChapter = null;
  let spyFrame = 0;

  function updateRail() {
    spyFrame = 0;
    const headerH = header ? header.offsetHeight : 56;
    const railH = chapterRail ? chapterRail.offsetHeight : 54;
    const marker = headerH + railH + 64;

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const frac = Math.max(0, Math.min(1, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${frac})`;
    }

    if (chapterRail && darkBand) {
      const probeY = headerH + railH * 0.5;
      const rect = darkBand.getBoundingClientRect();
      chapterRail.classList.toggle('is-on-dark', rect.top <= probeY && rect.bottom >= probeY);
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

  /* Modern Workshop Hero Parallax (no blurry 3D transform on dashboard screenshot) */
  const opening = document.querySelector('.tp-opening');
  const openingScene = opening?.querySelector('.tp-opening-scene');
  const scrollCleanup = [];

  function syncHeroMotion() {
    while (scrollCleanup.length) scrollCleanup.pop()();
    if (!motion || reducedMotion.matches) {
      opening?.classList.remove('is-entering');
      openingScene?.style.removeProperty('--hero-bay-scroll');
      return;
    }

    if (opening && openingScene) {
      const stopBay = motion.scroll((progress) => {
        openingScene.style.setProperty('--hero-bay-scroll', progress.toFixed(4));
      }, { target: opening, offset: ['start start', 'end start'] });
      scrollCleanup.push(() => {
        stopBay();
        openingScene.style.removeProperty('--hero-bay-scroll');
      });
    }
  }

  if (opening && openingScene && !reducedMotion.matches && !location.hash && scrollY < opening.offsetHeight / 3) {
    openingScene.querySelector('img')?.addEventListener('animationend', () => {
      opening.classList.remove('is-entering');
    }, { once: true });
    opening.classList.add('is-entering');
  }

  /* Interactive Hero Browser Preview Switcher (Staff Dashboard <-> Customer Portal) */
  const HERO_VIEWS = {
    staff: {
      url: 'torquepro.app/staff/dashboard',
      src: '../assets/img/projects/torquepro/staff-dashboard.png',
      title: 'TorquePro Workshop Operations Dashboard',
      caption: 'Live staff operations dashboard tracking RM 520.00 collected revenue, RM 185.00 unpaid balance, 2 low-stock SKUs, 7-day MYT booking capacity, and Needs Attention action queues.',
      alt: 'TorquePro Workshop Dashboard showing today appointments, RM 520 collected this month, RM 185 outstanding balance, 7-day MYT booking chart, and Needs Attention sidebar',
    },
    customer: {
      url: 'torquepro.app/portal',
      src: '../assets/img/projects/torquepro/customer-portal.png',
      title: 'TorquePro Customer Self-Booking Portal',
      caption: 'Customer portal with live 30-minute MYT booking slots, 4-stage repair tracker, assigned mechanic details, itemized spare parts, and printable PDF receipts.',
      alt: 'TorquePro Customer Portal showing active bookings, 4-step job progress, assigned mechanic, and itemized spare parts',
    },
  };

  const heroTabs = [...document.querySelectorAll('.chrome-tab[data-hero-view]')];
  const heroChromeUrl = document.getElementById('hero-chrome-url');
  const heroPreviewBtn = document.getElementById('hero-preview-btn');
  const heroPreviewImg = document.getElementById('hero-preview-img');
  let heroImgAnim = null;

  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.heroView;
      const view = HERO_VIEWS[key];
      if (!view) return;
      heroTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      if (heroChromeUrl) heroChromeUrl.textContent = view.url;
      if (heroPreviewImg) {
        heroPreviewImg.src = view.src;
        heroPreviewImg.alt = view.alt;
      }
      if (heroPreviewBtn) {
        heroPreviewBtn.dataset.lightboxSrc = view.src;
        heroPreviewBtn.dataset.lightboxTitle = view.title;
        heroPreviewBtn.dataset.lightboxCaption = view.caption;
      }
      if (motion && !reducedMotion.matches && heroPreviewImg) {
        heroImgAnim?.cancel();
        heroImgAnim = motion.animate(heroPreviewImg, { opacity: [0.45, 1] }, { duration: 0.24, ease });
      }
    });
  });

  /* Pinned 4-Beat Dual-Portal Showcase + Interactive Modes */
  const PORTAL_SCENES = [
    {
      route: 'torquepro.app/',
      counter: '01 / 04',
      tone: 'gold',
      src: '../assets/img/projects/torquepro/customer-login.png',
      title: 'Customer Portal Sign In (/)',
      caption: 'Public self-registration and login gateway isolated from staff routes, with server-side ownership checks.',
      alt: 'TorquePro Customer Portal sign-in interface with gold Sign in button over an automotive service bay',
    },
    {
      route: 'torquepro.app/portal',
      counter: '02 / 04',
      tone: 'gold',
      src: '../assets/img/projects/torquepro/customer-portal.png',
      title: 'Customer Self-Booking & Repair Tracking',
      caption: '4-stage job progress tracker, assigned mechanic details, itemized spare parts, and printable PDF receipts.',
      alt: 'TorquePro Customer Portal showing active bookings, 4-step job progress, assigned mechanic, and itemized spare parts',
    },
    {
      route: 'torquepro.app/staff',
      counter: '03 / 04',
      tone: 'rust',
      src: '../assets/img/projects/torquepro/staff-login.png',
      title: 'Staff & Admin Operations (/staff)',
      caption: 'Restricted internal login protected by HttpOnly SameSite=Strict cookies, CSRF validation, 5-attempt lockout, and rate limiting.',
      alt: 'TorquePro Staff and Admin Sign In portal with burnt orange button and internal security notice',
    },
    {
      route: 'torquepro.app/staff/dashboard',
      counter: '04 / 04',
      tone: 'rust',
      src: '../assets/img/projects/torquepro/staff-dashboard.png',
      title: 'Workshop Operations Dashboard',
      caption: 'Live revenue (RM 520.00 collected, RM 185.00 unpaid), 7-day MYT booking chart, low-stock SKU alerts, and audit log.',
      alt: 'TorquePro Workshop Dashboard showing RM 520 collected, RM 185 unpaid balance, 2 low-stock parts, 7-day booking chart, and Needs Attention queue',
    },
  ];

  const portalStage = document.querySelector('.portal-stage');
  const portalSteps = [...document.querySelectorAll('.portal-step')];
  const mobileTabs = [...document.querySelectorAll('.portal-mobile-tab')];
  const monitorRoute = document.getElementById('monitor-route-text');
  const monitorDot = document.getElementById('monitor-route-dot');
  const monitorCount = document.getElementById('monitor-step-count');
  const monitorFill = document.getElementById('monitor-progress-fill');
  const monitorImg = document.getElementById('monitor-img');
  const monitorBtn = document.getElementById('monitor-screen-btn');
  const monitorTitle = document.getElementById('monitor-caption-title');
  const monitorDesc = document.getElementById('monitor-caption-desc');
  const monitorViewport = document.getElementById('monitor-viewport');
  const monitorCaption = document.getElementById('monitor-caption');
  const modeTabs = [...document.querySelectorAll('.mode-tab[data-monitor-mode]')];
  const slotSimPanel = document.getElementById('slot-sim-panel');
  const jobSimPanel = document.getElementById('job-sim-panel');

  let activePortal = -1;
  let screenAnim = null;
  let monitorMode = 'screens';

  function setMonitorMode(mode) {
    monitorMode = mode;
    modeTabs.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.monitorMode === mode)));
    const showScreens = mode === 'screens';
    if (monitorViewport) monitorViewport.hidden = !showScreens;
    if (monitorCaption) monitorCaption.hidden = !showScreens;
    if (slotSimPanel) slotSimPanel.hidden = mode !== 'slots';
    if (jobSimPanel) jobSimPanel.hidden = mode !== 'invoice';
    if (monitorRoute) {
      if (mode === 'slots') monitorRoute.textContent = 'torquepro.app/api/portal/availability';
      else if (mode === 'invoice') monitorRoute.textContent = 'torquepro.app/staff/jobs/BK-1042';
      else if (PORTAL_SCENES[activePortal]) monitorRoute.textContent = PORTAL_SCENES[activePortal].route;
    }
  }

  modeTabs.forEach((btn) => {
    btn.addEventListener('click', () => setMonitorMode(btn.dataset.monitorMode || 'screens'));
  });

  /* Interactive Mode 2: Live 30-Min MYT Slot Picker + Concurrent 2-User Race */
  const slotButtons = [...document.querySelectorAll('.slot-btn[data-slot-time]')];
  const slotLog = document.getElementById('slot-log');
  const slotRaceBtn = document.getElementById('slot-race-btn');
  let bookedSlotBtn = null;

  function clearBookedSlot() {
    if (!bookedSlotBtn) return;
    const prevBays = Number(bookedSlotBtn.dataset.bays || 2);
    bookedSlotBtn.classList.remove('is-booked');
    bookedSlotBtn.querySelector('span').textContent = `${prevBays} ${prevBays === 1 ? 'bay' : 'bays'} free`;
    bookedSlotBtn = null;
  }

  slotButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      if (bookedSlotBtn === btn) {
        const time = btn.dataset.slotTime;
        clearBookedSlot();
        if (slotLog) slotLog.textContent = `Slot ${time} MYT released — capacity restored cleanly.`;
        return;
      }
      clearBookedSlot();
      const time = btn.dataset.slotTime;
      const bays = Number(btn.dataset.bays || 2);
      const remaining = Math.max(0, bays - 1);
      bookedSlotBtn = btn;
      btn.classList.add('is-booked');
      btn.querySelector('span').textContent = remaining === 0 ? 'Reserved · Full' : `Reserved · ${remaining} left`;
      if (slotLog) {
        slotLog.textContent = `MySQL GET_LOCK acquired -> Slot ${time} MYT reserved (${remaining} ${remaining === 1 ? 'bay' : 'bays'} remaining, 0 overlap).`;
      }
    });
  });

  slotRaceBtn?.addEventListener('click', () => {
    const targetBtn = slotButtons.find((b) => b.dataset.slotTime === '10:00') || slotButtons[0];
    if (!targetBtn) return;
    clearBookedSlot();
    bookedSlotBtn = targetBtn;
    targetBtn.classList.add('is-booked');
    targetBtn.querySelector('span').textContent = 'Locked · 0 left';
    if (slotLog) {
      slotLog.textContent = '2 concurrent requests hit 10:00 MYT -> MySQL GET_LOCK serialized queue: User #1 committed, User #2 returned 409 Conflict (Full).';
    }
  });

  /* Interactive Mode 3: 4-Stage Job Lifecycle, Parts SKU Stock & Auto-Invoice */
  const jobStageBtns = [...document.querySelectorAll('.job-stage-btn[data-job-stage]')];
  const partChips = [...document.querySelectorAll('.part-chip[data-part-sku]')];
  const payBtns = [...document.querySelectorAll('.pay-btn[data-pay-method]')];
  const jobTotalAmount = document.getElementById('job-total-amount');
  const jobInvoicePill = document.getElementById('job-invoice-pill');
  const jobAuditLog = document.getElementById('job-audit-log');

  const STAGE_NAMES = ['Needs Review', 'Confirmed', 'In Progress', 'Completed'];
  const LABOUR_FEE = 100;
  let currentJobStage = 0;
  let paidMethod = null;

  function renderJobState(auditMessage) {
    let partsTotal = 0;
    partChips.forEach((chip) => {
      const selected = chip.getAttribute('aria-pressed') === 'true';
      const price = Number(chip.dataset.partPrice || 0);
      const baseStock = Number(chip.dataset.partStock || 0);
      if (selected) partsTotal += price;
      const liveStock = selected ? Math.max(0, baseStock - 1) : baseStock;
      const meta = chip.querySelector('span');
      if (meta) meta.textContent = `RM ${price} · Stock: ${liveStock}`;
    });

    const total = LABOUR_FEE + partsTotal;
    if (jobTotalAmount) jobTotalAmount.textContent = `RM ${total.toFixed(2)}`;

    jobStageBtns.forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.jobStage) === currentJobStage));
    });

    if (jobInvoicePill) {
      jobInvoicePill.classList.remove('is-issued', 'is-paid');
      if (paidMethod) {
        jobInvoicePill.textContent = `INV-2026-00018 · PAID (${paidMethod})`;
        jobInvoicePill.classList.add('is-paid');
      } else if (currentJobStage === 3) {
        jobInvoicePill.textContent = 'INV-2026-00018 · Unpaid';
        jobInvoicePill.classList.add('is-issued');
      } else {
        jobInvoicePill.textContent = `Stage: ${STAGE_NAMES[currentJobStage]}`;
      }
    }

    if (auditMessage && jobAuditLog) {
      jobAuditLog.textContent = auditMessage;
    }
  }

  jobStageBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextStage = Number(btn.dataset.jobStage || 0);
      currentJobStage = nextStage;
      if (nextStage < 3) {
        paidMethod = null;
        payBtns.forEach((p) => p.classList.remove('is-selected'));
      }
      const msg = nextStage === 3
        ? `AuditLog: BK-1042 -> Completed. Auto-generated INV-2026-00018 and committed atomic SKU stock deductions.`
        : `AuditLog: BK-1042 status updated -> ${STAGE_NAMES[nextStage]} (tracked live on customer portal).`;
      renderJobState(msg);
    });
  });

  partChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const next = chip.getAttribute('aria-pressed') !== 'true';
      chip.setAttribute('aria-pressed', String(next));
      paidMethod = null;
      payBtns.forEach((p) => p.classList.remove('is-selected'));
      const sku = chip.dataset.partSku;
      const msg = next
        ? `AuditLog: Attached SKU ${sku} (-1 stock reserved atomically) and recalculated invoice snapshot.`
        : `AuditLog: Removed SKU ${sku} (+1 stock restored) and recalculated invoice snapshot.`;
      renderJobState(msg);
    });
  });

  payBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentJobStage = 3;
      paidMethod = btn.dataset.payMethod || 'Cash';
      payBtns.forEach((p) => p.classList.toggle('is-selected', p === btn));
      renderJobState(`AuditLog: Payment recorded via ${paidMethod} for INV-2026-00018 (${jobTotalAmount?.textContent || ''}) -> Printable PDF receipt unlocked.`);
    });
  });

  function setPortalScene(index, animateChange = true) {
    if (index < 0 || index >= PORTAL_SCENES.length || index === activePortal) return;
    activePortal = index;
    const scene = PORTAL_SCENES[index];
    const isRust = scene.tone === 'rust';

    for (let i = 0; i < portalSteps.length; i++) {
      portalSteps[i].classList.toggle('is-active', i === index);
      portalSteps[i].setAttribute('aria-current', i === index ? 'step' : 'false');
    }
    for (let i = 0; i < mobileTabs.length; i++) {
      mobileTabs[i].setAttribute('aria-pressed', String(i === index));
    }

    if (monitorRoute && monitorMode === 'screens') monitorRoute.textContent = scene.route;
    if (monitorDot) monitorDot.classList.toggle('is-rust', isRust);
    if (monitorCount) monitorCount.textContent = scene.counter;
    if (monitorFill) {
      monitorFill.style.transform = `scaleX(${(index + 1) / PORTAL_SCENES.length})`;
      monitorFill.classList.toggle('is-rust', isRust);
    }
    if (monitorImg) {
      monitorImg.src = scene.src;
      monitorImg.alt = scene.alt;
    }
    if (monitorTitle) monitorTitle.textContent = scene.title;
    if (monitorDesc) monitorDesc.textContent = scene.caption;
    if (monitorBtn) {
      monitorBtn.dataset.lightboxSrc = scene.src;
      monitorBtn.dataset.lightboxTitle = scene.title;
      monitorBtn.dataset.lightboxCaption = scene.caption;
      monitorBtn.dataset.lightboxIndex = String(index);
    }

    if (animateChange && motion && !reducedMotion.matches && monitorImg && monitorMode === 'screens') {
      screenAnim?.cancel();
      screenAnim = motion.animate(
        monitorImg,
        { opacity: [0.42, 1] },
        { duration: 0.24, ease }
      );
    }
  }

  portalSteps.forEach((step, idx) => {
    step.addEventListener('click', () => {
      if (monitorMode !== 'screens') setMonitorMode('screens');
      setPortalScene(idx, true);
    });
    step.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (monitorMode !== 'screens') setMonitorMode('screens');
        setPortalScene(idx, true);
      }
    });
  });

  mobileTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      if (monitorMode !== 'screens') setMonitorMode('screens');
      setPortalScene(idx, true);
    });
  });

  let portalObserver = null;
  function syncPortalMode() {
    portalObserver?.disconnect();
    portalObserver = null;

    if (portalStage) {
      portalStage.classList.toggle('is-compact-ready', compactStage.matches);
    }
    if (activePortal < 0) setPortalScene(0, false);
  }

  /* Focus in-page hero anchor targets cleanly (matches project-detail behavior) */
  document.querySelectorAll('.hero-actions a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      target?.focus({ preventScroll: true });
    });
  });

  /* Native Lightbox Dialog */
  const lightbox = document.getElementById('tp-lightbox');
  const lbTitle = document.getElementById('lb-title');
  const lbCounter = document.getElementById('lb-counter');
  const lbStage = document.getElementById('lb-stage');
  const lbCaption = document.getElementById('lb-caption');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbZoom = document.getElementById('lb-zoom');
  const lbClose = document.getElementById('lb-close');

  let lbItems = [];
  let lbIndex = 0;

  function renderLightbox() {
    const item = lbItems[lbIndex];
    if (!item || !lbStage) return;
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.alt || item.title || '';
    lbStage.replaceChildren(img);
    lbStage.classList.remove('is-zoomed');
    lbStage.scrollTo(0, 0);
    if (lbTitle) lbTitle.textContent = item.title || '';
    if (lbCaption) lbCaption.textContent = item.caption || '';
    if (lbCounter) {
      lbCounter.textContent = lbItems.length > 1 ? `${lbIndex + 1} / ${lbItems.length}` : 'Full resolution';
    }
    if (lbZoom) lbZoom.textContent = '100% zoom';
    const hasMulti = lbItems.length > 1;
    if (lbPrev) lbPrev.hidden = !hasMulti;
    if (lbNext) lbNext.hidden = !hasMulti;
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-lightbox-src]');
    if (!trigger || !lightbox || typeof lightbox.showModal !== 'function') return;

    if (trigger.dataset.lightboxGroup === 'portals') {
      lbItems = PORTAL_SCENES;
      lbIndex = Number(trigger.dataset.lightboxIndex || 0);
    } else {
      lbItems = [{
        src: trigger.dataset.lightboxSrc,
        title: trigger.dataset.lightboxTitle || '',
        caption: trigger.dataset.lightboxCaption || '',
        alt: trigger.querySelector('img')?.alt || '',
      }];
      lbIndex = 0;
    }
    renderLightbox();
    lightbox.showModal();
  });

  lbPrev?.addEventListener('click', () => {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
    renderLightbox();
  });

  lbNext?.addEventListener('click', () => {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + 1) % lbItems.length;
    renderLightbox();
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
      renderLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
      renderLightbox();
    }
  });

  function syncAll() {
    syncHeroMotion();
    syncPortalMode();
    scheduleRail();
  }

  reducedMotion.addEventListener('change', syncAll);
  compactStage.addEventListener('change', syncAll);
  syncAll();
})();
