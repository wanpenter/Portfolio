(() => {
  const motion = window.Motion;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactStage = matchMedia('(max-width: 960px)');
  const ease = [0.16, 1, 0.3, 1];
  const heavySpring = { type: 'spring', visualDuration: 0.38, bounce: 0.12 };
  const tapSpring = { type: 'spring', visualDuration: 0.22, bounce: 0.16 };

  const header = document.querySelector('.topbar');
  const chapterRail = document.querySelector('.chapter-rail');
  const progressBar = document.querySelector('.chapter-progress-bar');
  let springProgressActive = false;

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
  const darkZones = [...document.querySelectorAll('.is-dark-zone')];
  const emergenceBridge = document.querySelector('.platform-emergence');

  function isPointOnDark(yProbe) {
    for (let i = 0; i < darkZones.length; i++) {
      const rect = darkZones[i].getBoundingClientRect();
      if (rect.top <= yProbe && rect.bottom >= yProbe) return true;
    }
    if (emergenceBridge) {
      const rect = emergenceBridge.getBoundingClientRect();
      const splitY = rect.top + rect.height * 0.48;
      if (rect.top <= yProbe && splitY >= yProbe) return true;
    }
    return false;
  }

  let activeChapter = null;
  let spyFrame = 0;

  function updateRail() {
    spyFrame = 0;
    const headerH = header ? header.getBoundingClientRect().height : 58;
    const railH = chapterRail ? chapterRail.getBoundingClientRect().height : 52;
    const marker = headerH + railH + 64;

    if (progressBar && !springProgressActive) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const frac = Math.max(0, Math.min(1, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${frac})`;
    }

    if (header) {
      header.classList.toggle('is-on-dark', isPointOnDark(headerH * 0.5));
    }

    if (chapterRail) {
      chapterRail.classList.toggle('is-on-dark', isPointOnDark(headerH + railH * 0.5));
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
  addEventListener('resize', scheduleRail, { passive: true });
  updateRail();

  /* ============================================
     2. HEAVY FRAMER MOTION SCROLLABLE PARALLAX ENGINE
     ============================================ */
  const opening = document.querySelector('.tp-opening');
  const scene = opening?.querySelector('.tp-scene');
  const sceneImg = scene?.querySelector('img');
  const heroInner = opening?.querySelector('.dhero-inner');
  const backbar = opening?.querySelector('.backbar');
  const demoSection = document.getElementById('project-demo');
  const emergenceShell = demoSection?.querySelector('.emergence-shell');
  const scrollCleanup = [];
  const introAnimations = [];
  let introPlayed = false;

  function bindScrollAnim(el, keyframes, scrollOptions, animOptions) {
    if (!el || !motion) return;
    const anim = motion.animate(el, keyframes, { ease: 'linear', ...animOptions });
    const stop = motion.scroll(anim, scrollOptions);
    scrollCleanup.push(() => {
      stop();
      anim.cancel();
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
      el.style.removeProperty('clip-path');
    });
  }

  function playOpeningIntro() {
    if (introPlayed || !motion || !opening || reducedMotion.matches) return;
    introPlayed = true;
    if (location.hash || scrollY >= opening.offsetHeight / 3) return;

    const title = opening.querySelector('h1');
    const staggerEls = opening.querySelectorAll('.hero-meta-strip, .dpitch, .tp-stack, .hero-actions');

    if (sceneImg) {
      introAnimations.push(
        motion.animate(
          sceneImg,
          { transform: ['translateY(3%) scale(1.14)', 'translateY(0%) scale(1)'] },
          { duration: 1.05, ease }
        )
      );
    }
    if (title) {
      introAnimations.push(
        motion.animate(
          title,
          {
            clipPath: ['inset(0% 0% 100% 0%)', 'inset(-6% 0% -10% 0%)'],
            transform: ['translateY(42px)', 'translateY(0px)'],
          },
          { duration: 0.78, delay: 0.04, ease }
        )
      );
    }
    if (staggerEls.length) {
      introAnimations.push(
        motion.animate(
          staggerEls,
          { transform: ['translateY(28px)', 'translateY(0px)'], opacity: [0, 1] },
          { duration: 0.56, delay: motion.stagger(0.075, { startDelay: 0.14 }), ease }
        )
      );
    }
  }

  function bindMotionScrolls() {
    while (scrollCleanup.length) scrollCleanup.pop()();
    springProgressActive = false;

    if (!motion || reducedMotion.matches) {
      while (introAnimations.length) introAnimations.pop().cancel();
      [sceneImg, opening?.querySelector('h1')].forEach((el) => {
        if (!el) return;
        el.style.removeProperty('transform');
        el.style.removeProperty('clip-path');
        el.style.removeProperty('opacity');
      });
      opening?.querySelectorAll('.hero-meta-strip, .dpitch, .tp-stack, .hero-actions').forEach((el) => {
        el.style.removeProperty('transform');
        el.style.removeProperty('opacity');
      });
      return;
    }

    const isCompact = compactStage.matches;

    /* 2.0 Spring-Physics Global Scroll Progress Bar (useScroll + useSpring pattern) */
    if (progressBar && motion.motionValue && motion.springValue) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const initialFrac = Math.max(0, Math.min(1, scrollY / maxScroll));
      const rawScroll = motion.motionValue(initialFrac);
      const smoothScroll = motion.springValue(rawScroll, { stiffness: 180, damping: 28, mass: 0.45 });
      progressBar.style.transform = `scaleX(${initialFrac})`;
      springProgressActive = true;
      const stopSub = smoothScroll.on('change', (val) => {
        progressBar.style.transform = `scaleX(${val})`;
      });
      const stopGlobal = motion.scroll((progress) => {
        rawScroll.set(progress);
      });
      scrollCleanup.push(() => {
        stopGlobal();
        stopSub();
        smoothScroll.stop();
        springProgressActive = false;
      });
    }

    /* 2.1 Act 01: Heavy 3-Layer Opposing Hero Depth Parallax */
    if (opening) {
      bindScrollAnim(
        scene,
        {
          transform: isCompact
            ? ['translateY(0%) scale(1)', 'translateY(14%) scale(1.08)']
            : ['translateY(0%) scale(1)', 'translateY(26%) scale(1.18)'],
        },
        { target: opening, offset: ['start start', 'end start'] }
      );

      bindScrollAnim(
        heroInner,
        {
          transform: isCompact
            ? ['translateY(0px) scale(1)', 'translateY(-36px) scale(0.97)']
            : ['translateY(0px) scale(1)', 'translateY(-96px) scale(0.94)'],
          opacity: isCompact ? [1, 0.35] : [1, 0.16],
        },
        { target: opening, offset: ['start start', 'end start'] }
      );

      bindScrollAnim(
        backbar,
        {
          transform: ['translateY(0px)', 'translateY(-48px)'],
          opacity: [1, 0],
        },
        { target: opening, offset: ['start start', '65% start'] }
      );
    }

    /* 2.2 Act 01->02: Heavy 3D Hydraulic Perspective Unfold on Emergence Bridge */
    if (demoSection) {
      bindScrollAnim(
        emergenceShell,
        isCompact
          ? {
              transform: [
                'translateY(48px) rotateX(9deg) scale(0.92)',
                'translateY(0px) rotateX(0deg) scale(1)',
                'translateY(0px) rotateX(0deg) scale(1)',
                'translateY(-18px) rotateX(0deg) scale(0.98)',
              ],
              opacity: [0.6, 1, 1, 0.88],
            }
          : {
              transform: [
                'translateY(116px) rotateX(16deg) scale(0.84)',
                'translateY(0px) rotateX(0deg) scale(1)',
                'translateY(0px) rotateX(0deg) scale(1)',
                'translateY(-44px) rotateX(-5deg) scale(0.95)',
              ],
              opacity: [0.45, 1, 1, 0.72],
            },
        { target: demoSection, offset: ['start 98%', 'end 10%'] },
        { times: [0, 0.36, 0.78, 1] }
      );
    }

    /* 2.3 Section Headings: Weighted Scroll-Scrubbed Arrival */
    const sectionHeaders = document.querySelectorAll('.band .section-header');
    for (let i = 0; i < sectionHeaders.length; i++) {
      const hdr = sectionHeaders[i];
      bindScrollAnim(
        hdr,
        {
          transform: isCompact
            ? ['translateY(28px)', 'translateY(0px)']
            : ['translateY(56px)', 'translateY(0px)'],
          opacity: isCompact ? [0.5, 1] : [0.35, 1],
        },
        { target: hdr, offset: ['start 96%', 'start 52%'] }
      );
    }

    /* 2.4 Act 02: Overview Opposing Column Parallax + Staggered Wave Strips */
    const overviewGrid = document.querySelector('#overview .overview-grid');
    const overviewCopy = overviewGrid?.querySelector('.overview-copy');
    const scopePanel = overviewGrid?.querySelector('.scope-panel');
    if (overviewGrid && !isCompact) {
      bindScrollAnim(
        overviewCopy,
        { transform: ['translateY(46px)', 'translateY(-36px)'] },
        { target: overviewGrid, offset: ['start end', 'end start'] }
      );
      bindScrollAnim(
        scopePanel,
        { transform: ['translateY(112px)', 'translateY(-76px)'] },
        { target: overviewGrid, offset: ['start end', 'end start'] }
      );
    } else if (scopePanel) {
      bindScrollAnim(
        scopePanel,
        { transform: ['translateY(40px)', 'translateY(0px)'], opacity: [0.5, 1] },
        { target: scopePanel, offset: ['start 96%', 'start 56%'] }
      );
    }

    const factStrip = document.querySelector('#overview .fact-strip');
    if (factStrip) {
      bindScrollAnim(
        factStrip,
        isCompact
          ? { transform: ['translateY(36px) scale(0.96)', 'translateY(0px) scale(1)'], opacity: [0.55, 1] }
          : { transform: ['translateY(76px) rotateX(11deg) scale(0.93)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.45, 1] },
        { target: factStrip, offset: ['start 98%', 'start 66%'] }
      );
      const facts = factStrip.querySelectorAll('.fact');
      for (let i = 0; i < facts.length; i++) {
        const yStart = isCompact ? 16 + i * 6 : 26 + i * 10;
        bindScrollAnim(
          facts[i],
          { transform: [`translateY(${yStart}px)`, 'translateY(0px)'], opacity: [0.4, 1] },
          { target: factStrip, offset: ['start 96%', 'start 66%'] }
        );
      }
    }

    const objList = document.querySelector('#overview .objective-list');
    if (objList) {
      bindScrollAnim(
        objList,
        isCompact
          ? { transform: ['translateY(36px) scale(0.96)', 'translateY(0px) scale(1)'], opacity: [0.55, 1] }
          : { transform: ['translateY(82px) rotateX(11deg) scale(0.93)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.45, 1] },
        { target: objList, offset: ['start 98%', 'start 62%'] }
      );
      const objectives = objList.querySelectorAll('.objective');
      for (let i = 0; i < objectives.length; i++) {
        const yStart = isCompact ? 18 : 26 + i * 12;
        bindScrollAnim(
          objectives[i],
          { transform: [`translateY(${yStart}px)`, 'translateY(0px)'], opacity: [0.4, 1] },
          { target: objList, offset: ['start 96%', 'start 62%'] }
        );
      }
    }

    /* 2.5 Act 03: Pinned Dual-Portal Monitor 3D Settle & Step Focal Rail */
    const storyStageEl = document.querySelector('.story-stage');
    const terminalFrame = storyStageEl?.querySelector('.terminal-frame');
    if (storyStageEl && terminalFrame) {
      bindScrollAnim(
        terminalFrame,
        isCompact
          ? { transform: ['translateY(36px) scale(0.95)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
          : { transform: ['translateY(96px) rotateX(11deg) scale(0.89)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.45, 1] },
        { target: storyStageEl, offset: ['start 92%', 'start 24%'] }
      );
    }

    if (!isCompact) {
      const steps = document.querySelectorAll('.story-step');
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        bindScrollAnim(
          step,
          {
            transform: [
              'translateY(52px) scale(0.95)',
              'translateY(0px) scale(1)',
              'translateY(0px) scale(1)',
              'translateY(-28px) scale(0.97)',
            ],
          },
          { target: step, offset: ['start 94%', 'end 12%'] },
          { times: [0, 0.34, 0.72, 1] }
        );
      }
    }

    /* 2.6 Act 04: Clean Architecture 3D Stage Lift + Inspector Offset */
    const archStage = document.querySelector('.erd-stage');
    const archInspector = archStage?.querySelector('.erd-inspector');
    if (archStage) {
      bindScrollAnim(
        archStage,
        isCompact
          ? { transform: ['translateY(38px) scale(0.95)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
          : { transform: ['translateY(104px) rotateX(13deg) scale(0.88)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.4, 1] },
        { target: archStage, offset: ['start 96%', 'start 32%'] }
      );
    }
    if (archInspector) {
      bindScrollAnim(
        archInspector,
        {
          transform: isCompact ? ['translateY(28px)', 'translateY(0px)'] : ['translateY(64px)', 'translateY(0px)'],
          opacity: isCompact ? [0.55, 1] : [0.4, 1],
        },
        { target: archInspector, offset: ['start 98%', 'start 58%'] }
      );
    }

    /* 2.7 Act 05: Live Telemetry 3D Console Lift + Scroll-Scrubbed Bar Pump */
    const teleCard = document.querySelector('.telemetry-card');
    if (teleCard) {
      bindScrollAnim(
        teleCard,
        isCompact
          ? { transform: ['translateY(42px) scale(0.95)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
          : { transform: ['translateY(108px) rotateX(14deg) scale(0.87)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.4, 1] },
        { target: teleCard, offset: ['start 96%', 'start 34%'] }
      );

      const bars = teleCard.querySelectorAll('.sales-bar');
      if (bars.length) {
        const stopBars = motion.scroll((progress) => {
          for (let i = 0; i < bars.length; i++) {
            const start = i * 0.055;
            const raw = Math.max(0, Math.min(1, (progress - start) / 0.58));
            const eased = 1 - Math.pow(1 - raw, 3);
            const scaleY = 0.06 + eased * 0.94;
            bars[i].style.transform = `scaleY(${scaleY.toFixed(4)})`;
          }
        }, { target: teleCard, offset: ['start 88%', 'start 36%'] });
        scrollCleanup.push(() => {
          stopBars();
          for (let i = 0; i < bars.length; i++) {
            bars[i].style.removeProperty('transform');
          }
        });
      }
    }

    /* 2.8 Act 06: Engineering Deep Dive Panel + Opposing Evidence Columns */
    const codeInspector = document.querySelector('.code-inspector');
    if (codeInspector) {
      bindScrollAnim(
        codeInspector,
        isCompact
          ? { transform: ['translateY(36px) scale(0.96)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
          : { transform: ['translateY(88px) scale(0.93)', 'translateY(0px) scale(1)'], opacity: [0.4, 1] },
        { target: codeInspector, offset: ['start 96%', 'start 42%'] }
      );

      if (!isCompact) {
        const evidenceGrids = codeInspector.querySelectorAll('.code-evidence-grid');
        for (let i = 0; i < evidenceGrids.length; i++) {
          const leftCol = evidenceGrids[i].firstElementChild;
          const rightCol = evidenceGrids[i].lastElementChild;
          if (leftCol) {
            bindScrollAnim(
              leftCol,
              { transform: ['translateY(38px)', 'translateY(-28px)'] },
              { target: codeInspector, offset: ['start end', 'end start'] }
            );
          }
          if (rightCol && rightCol !== leftCol) {
            bindScrollAnim(
              rightCol,
              { transform: ['translateY(78px)', 'translateY(-54px)'] },
              { target: codeInspector, offset: ['start end', 'end start'] }
            );
          }
        }
      }
    }

    /* 2.9 Act 07: Evolution Table 3D Tilt + Row Stagger + Links Opposing Depth */
    const evoWrap = document.querySelector('.evo-table-wrap');
    if (evoWrap) {
      bindScrollAnim(
        evoWrap,
        isCompact
          ? { transform: ['translateY(36px) scale(0.96)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
          : { transform: ['translateY(86px) rotateX(10deg) scale(0.92)', 'translateY(0px) rotateX(0deg) scale(1)'], opacity: [0.4, 1] },
        { target: evoWrap, offset: ['start 96%', 'start 42%'] }
      );

      if (!isCompact) {
        const rows = evoWrap.querySelectorAll('tbody tr');
        for (let i = 0; i < rows.length; i++) {
          bindScrollAnim(
            rows[i],
            { transform: [`translateY(${40 + i * 20}px)`, 'translateY(0px)'] },
            { target: evoWrap, offset: ['start 94%', 'start 42%'] }
          );
        }
      }
    }

    const linksGrid = document.querySelector('#links .links-grid');
    if (linksGrid) {
      const linksCol = linksGrid.firstElementChild;
      const nextCard = linksGrid.querySelector('.next-project-link');
      if (linksCol) {
        bindScrollAnim(
          linksCol,
          { transform: [isCompact ? 'translateY(28px)' : 'translateY(52px)', 'translateY(0px)'], opacity: [0.45, 1] },
          { target: linksGrid, offset: ['start 98%', 'end 96%'] }
        );
      }
      if (nextCard) {
        bindScrollAnim(
          nextCard,
          isCompact
            ? { transform: ['translateY(42px) scale(0.96)', 'translateY(0px) scale(1)'], opacity: [0.6, 1] }
            : { transform: ['translateY(108px) scale(0.92)', 'translateY(0px) scale(1)'], opacity: [0.4, 1] },
          { target: linksGrid, offset: ['start 98%', 'end 96%'] }
        );
      }
    }

    playOpeningIntro();
  }

  /* Tactile Framer Motion Hover & Press Micro-Physics */
  function bindTactileGestures() {
    if (!motion || reducedMotion.matches) return;
    if (motion.hover) {
      motion.hover('.btn-primary, .btn-secondary', (el) => {
        motion.animate(el, { y: -2 }, tapSpring);
        return () => motion.animate(el, { y: 0 }, tapSpring);
      });
    }
    if (motion.press) {
      motion.press('.btn-primary, .btn-secondary, .emerge-tab, .terminal-sim-toggle, .code-tab, .sim-race-btn, .pay-btn', (el) => {
        motion.animate(el, { scale: 0.965 }, tapSpring);
        return () => motion.animate(el, { scale: 1 }, tapSpring);
      });
    }
  }
  bindTactileGestures();

  /* Live Emergence Bridge Portal Switcher (Staff Dashboard <-> Customer Portal) */
  const HERO_VIEWS = {
    staff: {
      urlText: 'torquepro.software/staff/dashboard',
      href: 'https://torquepro.software/staff',
      footLead: 'Live production platform:',
      footText: ' Deployed at torquepro.software with HTTPS reverse proxy, dual portals, and MySQL 8 persistence.',
      src: '../assets/img/projects/torquepro/staff-dashboard.png',
      title: 'TorquePro Workshop Operations Dashboard',
      caption: 'Live staff operations dashboard at torquepro.software tracking RM 520.00 collected revenue, RM 185.00 unpaid balance, 2 low-stock SKUs, 7-day MYT booking capacity, and Needs Attention queues.',
      alt: 'TorquePro Workshop Dashboard showing today appointments, RM 520 collected this month, RM 185 outstanding balance, 7-day MYT booking chart, and Needs Attention sidebar',
    },
    customer: {
      urlText: 'torquepro.software/portal',
      href: 'https://torquepro.software/',
      footLead: 'Customer self-service portal:',
      footText: ' Live 30-minute MYT slot booking, 4-stage repair tracker, mechanic details, and printable PDF receipts.',
      src: '../assets/img/projects/torquepro/customer-portal.png',
      title: 'TorquePro Customer Self-Booking Portal',
      caption: 'Customer portal with live 30-minute MYT booking slots, 4-stage repair tracker, assigned mechanic details, itemized spare parts, and printable PDF receipts.',
      alt: 'TorquePro Customer Portal showing active bookings, 4-step job progress, assigned mechanic, and itemized spare parts',
    },
  };

  const heroTabs = [...document.querySelectorAll('.emerge-tab[data-hero-view]')];
  const heroChromeUrl = document.getElementById('hero-chrome-url');
  const heroPreviewBtn = document.getElementById('hero-preview-btn');
  const heroPreviewImg = document.getElementById('hero-preview-img');
  const heroFootCopy = document.getElementById('hero-foot-copy');
  let heroImgAnim = null;

  heroTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const view = HERO_VIEWS[tab.dataset.heroView];
      if (!view) return;
      heroTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      if (heroChromeUrl) {
        heroChromeUrl.textContent = view.urlText;
        heroChromeUrl.href = view.href;
      }
      if (heroFootCopy) {
        const strong = document.createElement('strong');
        strong.textContent = view.footLead;
        heroFootCopy.replaceChildren(strong, document.createTextNode(view.footText));
      }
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

  /* ============================================
     3. PINNED DUAL-PORTAL STORY STAGE + 2 SIMULATORS
     ============================================ */
  const STORY_BEATS = [
    {
      role: 'Customer Auth',
      counter: '01 / 04',
      src: '../assets/img/projects/torquepro/customer-login.png',
      title: 'Customer Portal Sign In (/)',
      caption: 'Dedicated public gateway at torquepro.software/ separated from internal operations, with self-registration and anti-IDOR ownership checks.',
      alt: 'TorquePro Customer Portal sign-in interface over an automotive service bay',
    },
    {
      role: 'Self-Booking',
      counter: '02 / 04',
      src: '../assets/img/projects/torquepro/customer-portal.png',
      title: 'Customer Self-Booking & Repair Tracking (/portal)',
      caption: '4-stage job progress tracker, live 30-minute MYT booking slots, assigned mechanic details, itemized spare parts, and printable PDF receipts.',
      alt: 'TorquePro Customer Portal showing active bookings, 4-step job progress, assigned mechanic, and itemized spare parts',
    },
    {
      role: 'Staff Auth',
      counter: '03 / 04',
      src: '../assets/img/projects/torquepro/staff-login.png',
      title: 'Hardened Staff & Admin Gateway (/staff)',
      caption: 'Restricted internal login protected by HttpOnly SameSite=Strict cookies, CSRF validation, 5-attempt lockout, and rate limiting.',
      alt: 'TorquePro Staff and Admin Sign In portal with burnt orange action button and internal security notice',
    },
    {
      role: 'Ops Dashboard',
      counter: '04 / 04',
      src: '../assets/img/projects/torquepro/staff-dashboard.png',
      title: 'Workshop Operations Dashboard (/staff/dashboard)',
      caption: 'Live revenue (RM 520.00 collected, RM 185.00 unpaid), 7-day MYT booking chart, low-stock SKU alerts, and append-only audit logs.',
      alt: 'TorquePro Workshop Dashboard showing RM 520 collected, RM 185 unpaid balance, 2 low-stock parts, 7-day booking chart, and Needs Attention queue',
    },
  ];

  const storyStage = document.querySelector('.story-stage');
  const storySteps = [...document.querySelectorAll('.story-step')];
  const mobileStoryTabs = [...document.querySelectorAll('.story-mobile-tab')];
  const jumpSubtabs = [...document.querySelectorAll('.subtab-btn[data-jump-beat]')];
  const terminalRole = document.getElementById('terminal-role');
  const terminalCounter = document.getElementById('terminal-counter');
  const terminalProgress = document.getElementById('terminal-progress-fill');
  const terminalImg = document.getElementById('terminal-screen-img');
  const terminalScreenBtn = document.getElementById('terminal-screen-btn');
  const terminalTitle = document.getElementById('terminal-caption-title');
  const terminalDesc = document.getElementById('terminal-caption-desc');
  const terminalViewport = document.getElementById('terminal-viewport');
  const terminalCaptionBar = document.getElementById('terminal-caption-bar');
  const terminalSubtabs = document.getElementById('terminal-subtabs');
  const toggleSlotBtn = document.getElementById('toggle-slot-sim');
  const toggleJobBtn = document.getElementById('toggle-job-sim');
  const slotSimPanel = document.getElementById('slot-sim-panel');
  const jobSimPanel = document.getElementById('job-sim-panel');

  let activeBeat = -1;
  let screenAnim = null;
  let activeSim = 'screens'; // 'screens' | 'slots' | 'invoice'

  function setSimMode(mode) {
    activeSim = mode;
    const isScreens = mode === 'screens';
    const isSlots = mode === 'slots';
    const isInvoice = mode === 'invoice';

    if (toggleSlotBtn) {
      toggleSlotBtn.setAttribute('aria-pressed', String(isSlots));
      toggleSlotBtn.textContent = isSlots ? 'Back to screens' : 'Try Slot Lock';
    }
    if (toggleJobBtn) {
      toggleJobBtn.setAttribute('aria-pressed', String(isInvoice));
      toggleJobBtn.textContent = isInvoice ? 'Back to screens' : 'Try Job & Invoice';
    }
    if (terminalViewport) terminalViewport.hidden = !isScreens;
    if (terminalCaptionBar) terminalCaptionBar.hidden = !isScreens;
    if (terminalSubtabs) terminalSubtabs.hidden = !isScreens;
    if (slotSimPanel) slotSimPanel.hidden = !isSlots;
    if (jobSimPanel) jobSimPanel.hidden = !isInvoice;

    const shownPanel = isSlots ? slotSimPanel : isInvoice ? jobSimPanel : terminalViewport;
    if (shownPanel && motion && !reducedMotion.matches) {
      motion.animate(shownPanel, { opacity: [0.3, 1], y: [14, 0] }, heavySpring);
    }
  }

  toggleSlotBtn?.addEventListener('click', () => setSimMode(activeSim === 'slots' ? 'screens' : 'slots'));
  toggleJobBtn?.addEventListener('click', () => setSimMode(activeSim === 'invoice' ? 'screens' : 'invoice'));

  function setActiveBeat(index, animateChange = true) {
    if (index < 0 || index >= STORY_BEATS.length || index === activeBeat) return;
    activeBeat = index;
    const beat = STORY_BEATS[index];

    storySteps.forEach((el, i) => {
      el.classList.toggle('is-active', i === index);
      el.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
    mobileStoryTabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(i === index));
    });
    jumpSubtabs.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === index));
    });

    if (terminalRole) terminalRole.textContent = beat.role;
    if (terminalCounter) terminalCounter.textContent = beat.counter;
    if (terminalProgress) {
      terminalProgress.style.transform = `scaleX(${(index + 1) / STORY_BEATS.length})`;
    }
    if (terminalImg) {
      terminalImg.src = beat.src;
      terminalImg.alt = beat.alt;
    }
    if (terminalTitle) terminalTitle.textContent = beat.title;
    if (terminalDesc) terminalDesc.textContent = beat.caption;
    if (terminalScreenBtn) {
      terminalScreenBtn.dataset.lightboxSrc = beat.src;
      terminalScreenBtn.dataset.lightboxTitle = beat.title;
      terminalScreenBtn.dataset.lightboxCaption = beat.caption;
      terminalScreenBtn.dataset.lightboxIndex = String(index);
    }

    if (animateChange && motion && !reducedMotion.matches && terminalImg && activeSim === 'screens') {
      screenAnim?.cancel();
      screenAnim = motion.animate(
        terminalImg,
        { opacity: [0.35, 1], y: [16, 0], scale: [0.975, 1] },
        heavySpring
      );
    }
  }

  storySteps.forEach((stepEl, idx) => {
    stepEl.addEventListener('click', () => {
      if (activeSim !== 'screens') setSimMode('screens');
      setActiveBeat(idx, true);
    });
    stepEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeSim !== 'screens') setSimMode('screens');
        setActiveBeat(idx, true);
      }
    });
  });

  mobileStoryTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      if (activeSim !== 'screens') setSimMode('screens');
      setActiveBeat(idx, true);
    });
  });

  jumpSubtabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpBeat || 0);
      if (activeSim !== 'screens') setSimMode('screens');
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
        if (activeSim !== 'screens') return;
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

  /* Simulator 1: Live 30-Min MYT Slot Lock */
  const slotButtons = [...document.querySelectorAll('.slot-btn[data-slot-time]')];
  const slotLog = document.getElementById('slot-log');
  const slotRaceBtn = document.getElementById('slot-race-btn');
  let bookedSlotBtn = null;

  function clearBookedSlot() {
    if (!bookedSlotBtn) return;
    const prevBays = Number(bookedSlotBtn.dataset.bays || 2);
    bookedSlotBtn.classList.remove('is-booked');
    const label = bookedSlotBtn.querySelector('span');
    if (label) label.textContent = `${prevBays} ${prevBays === 1 ? 'bay' : 'bays'} free`;
    bookedSlotBtn = null;
  }

  slotButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      if (bookedSlotBtn === btn) {
        const time = btn.dataset.slotTime;
        clearBookedSlot();
        if (slotLog) slotLog.textContent = `Slot ${time} MYT released — bay capacity restored cleanly.`;
        return;
      }
      clearBookedSlot();
      const time = btn.dataset.slotTime;
      const bays = Number(btn.dataset.bays || 2);
      const remaining = Math.max(0, bays - 1);
      bookedSlotBtn = btn;
      btn.classList.add('is-booked');
      const label = btn.querySelector('span');
      if (label) label.textContent = remaining === 0 ? 'Reserved · Full' : `Reserved · ${remaining} left`;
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
    const label = targetBtn.querySelector('span');
    if (label) label.textContent = 'Locked · 0 left';
    if (slotLog) {
      slotLog.textContent = '2 simultaneous POST /bookings hit 10:00 MYT -> MySQL GET_LOCK serialized queue: User #1 committed (201), User #2 returned 409 Conflict.';
    }
  });

  /* Simulator 2: 4-Stage Job Lifecycle & Atomic Invoicing */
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
        ? 'AuditLog: BK-1042 -> Completed. Auto-generated INV-2026-00018 and committed atomic SKU stock deductions.'
        : `AuditLog: BK-1042 status updated -> ${STAGE_NAMES[nextStage]} (live on torquepro.software/portal).`;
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
        ? `AuditLog: Attached SKU ${sku} (-1 reserved atomically) and recalculated invoice snapshot.`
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

  /* ============================================
     4. LIVE SCROLL-LIT 5-NODE ARCHITECTURE EXPLORER
     ============================================ */
  const ARCH_META = {
    'domain-core': {
      title: 'domain-core (Application & Domain Core)',
      desc: 'Framework-independent business rules enforcing 30-minute MYT slot eligibility, 4-stage job transitions, spare parts price snapshotting, and automated invoice totals.',
      cols: [
        'BookingService · AvailabilitySlotRules',
        'JobLifecycle (Review -> Confirmed -> InProgress -> Completed)',
        'PartsInventory · Atomic SKU Deductions',
        'InvoiceGenerator (INV-YYYY-00001)',
        'PaymentCapture (DuitNow QR | Card | Cash | Transfer)',
        'AuditDiffBuilder (Append-Only JSON Diff)',
      ],
    },
    'web-client': {
      title: 'web-client (React 19 · Vite 8 · Tailwind 4 · Nginx)',
      desc: 'Dual-portal SPA served from Nginx behind the same HTTPS origin as the API, eliminating cross-origin credential headaches and localStorage token storage.',
      cols: [
        'Customer Portal (/) · Self-Registration & Booking',
        'Staff Portal (/staff) · Dashboard, SKUs & Invoicing',
        'Same-Origin Reverse Proxy (/api/* -> api container)',
        'Zero localStorage tokens (cookie-backed auth)',
        'Printable PDF Receipt & 7-Day MYT Charts',
      ],
    },
    'http-api': {
      title: 'http-api (ASP.NET Core 9 · OpenAPI · Security)',
      desc: 'Hardened HTTP API boundary enforcing session revocation, CSRF protection, rate limits, account lockouts, and per-customer Anti-IDOR ownership checks.',
      cols: [
        'WorkshopSessions Cookie (HttpOnly · SameSite=Strict)',
        'CSRF Validation + 60 req/min Rate Limiter',
        'Constant-Time Dummy Hash Verification',
        '3-Role RBAC (Customer | Mechanic | Admin)',
        'Anti-IDOR Customer Ownership Filters',
        'Health & Readiness Probes (/health/ready)',
      ],
    },
    'mysql-locks': {
      title: 'mysql-locks (EF Core 9 · Unit of Work · MySQL 8.0)',
      desc: 'Relational persistence layer pairing EF Core 9 migrations with explicit MySQL advisory locks and row-level FOR UPDATE guards to prevent races.',
      cols: [
        'MySQL GET_LOCK (Booking & Mechanic Serialization)',
        'SELECT ... FOR UPDATE (5-Attempt Auth Lockout)',
        'Atomic Stock Qty Adjustments (Parts Inventory)',
        'Unit of Work Transactional Commits',
        'Append-Only Admin AuditLogs Table',
      ],
    },
    'docker-ci': {
      title: 'docker-ci (4-Container Stack & GitHub Actions CI)',
      desc: 'Reproducible multi-container production topology running live at torquepro.software, verified on every push with real MySQL integration tests and Playwright E2E.',
      cols: [
        'db (MySQL 8.0) + one-shot --migrate runner',
        'api (ASP.NET Core 9) + web (Nginx + React 19)',
        'xUnit Domain & Application Unit Tests',
        'WebApplicationFactory against Real MySQL 8',
        'Playwright End-to-End Dual-Portal Suites',
      ],
    },
  };

  const ARCH_LINKS = [
    { from: 'web-client', to: 'http-api' },
    { from: 'http-api', to: 'domain-core' },
    { from: 'mysql-locks', to: 'domain-core' },
    { from: 'docker-ci', to: 'domain-core' },
    { from: 'web-client', to: 'domain-core' },
  ];

  const erdStage = document.querySelector('.erd-stage');
  const erdSvg = erdStage?.querySelector('.erd-svg');
  const erdNodes = [...document.querySelectorAll('.erd-node[data-node]')];
  const erdInspectorTitle = document.getElementById('erd-inspector-title');
  const erdInspectorDesc = document.getElementById('erd-inspector-desc');
  const erdInspectorCols = document.getElementById('erd-inspector-cols');

  let erdLivePaths = [];
  let selectedNode = 'domain-core';
  let erdDrawProgress = 1;

  function buildArchPaths() {
    if (!erdStage || !erdSvg || compactStage.matches) return;
    const stageW = erdStage.offsetWidth;
    const stageH = erdStage.offsetHeight;
    if (!stageW || !stageH) return;

    erdSvg.setAttribute('width', `${stageW}`);
    erdSvg.setAttribute('height', `${stageH}`);
    erdSvg.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
    erdSvg.replaceChildren();
    erdLivePaths = [];

    const centers = {};
    for (let i = 0; i < erdNodes.length; i++) {
      const node = erdNodes[i];
      let x = node.offsetWidth / 2;
      let y = node.offsetHeight / 2;
      let cur = node;
      while (cur && cur !== erdStage) {
        x += cur.offsetLeft;
        y += cur.offsetTop;
        cur = cur.offsetParent;
      }
      centers[node.dataset.node] = { x, y };
    }

    for (let i = 0; i < ARCH_LINKS.length; i++) {
      const link = ARCH_LINKS[i];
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
    highlightArchLinks(selectedNode);
  }

  function highlightArchLinks(nodeKey) {
    for (let i = 0; i < erdLivePaths.length; i++) {
      const p = erdLivePaths[i];
      const connected = p.from === nodeKey || p.to === nodeKey;
      p.el.classList.toggle('is-highlighted', connected);
      p.el.classList.toggle('is-dimmed', !connected);
    }
  }

  function selectArchNode(nodeKey, animateCols = true) {
    const info = ARCH_META[nodeKey];
    if (!info) return;
    selectedNode = nodeKey;
    erdNodes.forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.node === nodeKey)));
    if (erdInspectorTitle) erdInspectorTitle.textContent = info.title;
    if (erdInspectorDesc) erdInspectorDesc.textContent = info.desc;
    if (erdInspectorCols) {
      erdInspectorCols.replaceChildren();
      info.cols.forEach((c) => {
        const li = document.createElement('li');
        li.textContent = c;
        erdInspectorCols.append(li);
      });
      if (animateCols && motion && !reducedMotion.matches && erdInspectorCols.children.length) {
        motion.animate(
          erdInspectorCols.children,
          { opacity: [0.25, 1], y: [8, 0] },
          { duration: 0.28, delay: motion.stagger(0.03), ease }
        );
      }
    }
    highlightArchLinks(nodeKey);
  }

  erdNodes.forEach((node) => {
    node.addEventListener('click', () => selectArchNode(node.dataset.node, true));
  });
  selectArchNode('domain-core', false);

  function bindArchScroll() {
    if (!erdStage) return;
    if (!motion || reducedMotion.matches || compactStage.matches) {
      erdDrawProgress = 1;
      buildArchPaths();
      return;
    }
    const rect = erdStage.getBoundingClientRect();
    erdDrawProgress = rect.top < innerHeight * 0.65 ? 1 : 0.06;
    buildArchPaths();
    const stopErd = motion.scroll((progress) => {
      erdDrawProgress = Math.max(0.06, Math.min(1, progress));
      for (let i = 0; i < erdLivePaths.length; i++) {
        const item = erdLivePaths[i];
        item.el.style.strokeDashoffset = `${item.len * (1 - erdDrawProgress)}`;
      }
    }, { target: erdStage, offset: ['start 90%', 'center 55%'] });
    scrollCleanup.push(stopErd);
  }

  let erdResizeFrame = 0;
  if (erdStage && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!erdResizeFrame) {
        erdResizeFrame = requestAnimationFrame(() => {
          erdResizeFrame = 0;
          buildArchPaths();
        });
      }
    }).observe(erdStage);
  }

  /* Accessible tablist (Engineering Deep Dive) */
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
      if (panels[index] && motion && !reducedMotion.matches) {
        motion.animate(panels[index], { opacity: [0.25, 1], y: [18, 0] }, heavySpring);
      }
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
     5. LIVE TELEMETRY COUNTERS & DASHBOARD TOGGLE
     ============================================ */
  const telemetryCard = document.querySelector('.telemetry-card');
  const rawToggleBtn = document.getElementById('telemetry-raw-toggle');
  const chartView = document.getElementById('telemetry-chart-view');
  const rawView = document.getElementById('telemetry-raw-view');
  const kpiCounters = [...document.querySelectorAll('[data-count-to]')];
  let telemetryAnimated = false;

  rawToggleBtn?.addEventListener('click', () => {
    const showingRaw = rawToggleBtn.getAttribute('aria-pressed') === 'true';
    const nextRaw = !showingRaw;
    rawToggleBtn.setAttribute('aria-pressed', String(nextRaw));
    rawToggleBtn.textContent = nextRaw ? 'View interactive chart' : 'View live dashboard screenshot';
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

    kpiCounters.forEach((el) => {
      const target = Number(el.dataset.countTo || 0);
      motion.animate(0, target, {
        duration: 0.85,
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
  const lightbox = document.getElementById('tp-lightbox');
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
    img.src = item.src;
    img.alt = item.alt || item.title || '';
    lbStage.replaceChildren(img);
    if (lbTitle) lbTitle.textContent = item.title || '';
    if (lbCaption) lbCaption.textContent = item.caption || '';
    if (lbCounter) {
      lbCounter.textContent = lbItems.length > 1 ? `${lbIndex + 1} / ${lbItems.length}` : 'Full resolution';
    }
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

    if (trigger.dataset.lightboxGroup === 'portals') {
      openLightbox(STORY_BEATS, Number(trigger.dataset.lightboxIndex || 0));
      return;
    }

    openLightbox([{
      src: trigger.dataset.lightboxSrc,
      title: trigger.dataset.lightboxTitle || '',
      caption: trigger.dataset.lightboxCaption || '',
      alt: trigger.querySelector('img')?.alt || '',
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
    bindArchScroll();
    syncStoryMode();
    scheduleRail();
  }

  reducedMotion.addEventListener('change', syncAll);
  compactStage.addEventListener('change', syncAll);
  syncAll();
})();
