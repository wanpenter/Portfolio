(() => {
  const motion = window.Motion;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactStage = matchMedia('(max-width: 960px)');
  const ease = [0.22, 1, 0.36, 1];

  const header = document.querySelector('.topbar');
  const chapterRail = document.querySelector('.chapter-rail');
  const progressBar = document.querySelector('.chapter-progress-bar');

  /* Sync fixed header & rail heights without ResizeObserver loops */
  function syncLayoutVars() {
    if (header) {
      const h = Math.max(48, Math.min(80, header.offsetHeight));
      document.documentElement.style.setProperty('--header-h', `${h}px`);
    }
    if (chapterRail) {
      const r = Math.max(48, Math.min(76, chapterRail.offsetHeight));
      document.documentElement.style.setProperty('--rail-h', `${r}px`);
    }
  }
  syncLayoutVars();
  addEventListener('resize', syncLayoutVars, { passive: true });

  /* Chapter rail scrollspy + Dual-Tone dark flip */
  const chapterLinks = [...document.querySelectorAll('.chapter-link[href^="#"]')];
  const chapterEntries = chapterLinks
    .map((link) => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      return target ? { link, target } : null;
    })
    .filter(Boolean);
  const darkBand = document.querySelector('.night-band');

  let activeChapter = null;
  let spyFrame = 0;

  function updateRail() {
    spyFrame = 0;
    const headerH = header ? header.offsetHeight : 56;
    const railH = chapterRail ? chapterRail.offsetHeight : 56;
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

  /* Focus in-page hero anchor links cleanly */
  document.querySelectorAll('.hero-actions a[href^="#"], .award-pill[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      target?.focus({ preventScroll: true });
    });
  });

  /* Hero Gelanggang Malam Parallax & DICE 4.0 Curtain Reveal */
  const opening = document.querySelector('.pk-opening');
  const openingScene = opening?.querySelector('.pk-opening-scene');
  const awardReveal = document.querySelector('[data-pencak-reveal]');
  const awardImg = awardReveal?.querySelector('img');
  const scrollCleanup = [];
  let awardSeen = false;

  function syncScrollEffects() {
    while (scrollCleanup.length) scrollCleanup.pop()();
    if (!motion || reducedMotion.matches) {
      openingScene?.style.removeProperty('--arena-scroll');
      awardImg?.style.removeProperty('clip-path');
      return;
    }

    if (opening && openingScene) {
      const stopParallax = motion.scroll((progress) => {
        openingScene.style.setProperty('--arena-scroll', progress.toFixed(4));
      }, { target: opening, offset: ['start start', 'end start'] });
      scrollCleanup.push(() => {
        stopParallax();
        openingScene.style.removeProperty('--arena-scroll');
      });
    }

    if (awardReveal && awardImg && !awardSeen) {
      const stopAward = motion.inView(awardReveal, () => {
        awardSeen = true;
        motion.animate(
          awardImg,
          { clipPath: ['inset(0 20% 0 0)', 'inset(0 0% 0 0)'] },
          { duration: 0.72, ease }
        );
      }, { amount: 0.2 });
      scrollCleanup.push(stopAward);
    }
  }

  /* ============================================
     ACT 03: SEAMLESS 14-CLIP SCROLL-DRIVEN VR CINEMA
     ============================================ */
  const CINEMA_CLIPS = [
    {
      num: '01',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Gerbang · Guru & Pesilat',
      desc: 'Arrival at the traditional compound gate where the Virtual Guru and pesilat welcome newcomers into PENCAK.',
      video: '../assets/video/pencak/01-gerbang-guru-pesilat.mp4',
      poster: '../assets/img/projects/pencak/night-arena.png',
    },
    {
      num: '02',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Zon Muzium',
      desc: 'Heritage hall honoring Mahaguru Dato\u2019 Meor Abdul Rahman (1915–1991), founder of Silat Seni Gayong.',
      video: '../assets/video/pencak/02-galeri-zon-muzium.mp4',
      poster: '../assets/img/projects/pencak/museum.png',
    },
    {
      num: '03',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Wayang Kisah Pesilat',
      desc: 'Animated storytelling wall tracing the discipline, lineage, and ethos of traditional silat warriors.',
      video: '../assets/video/pencak/03-galeri-wayang-kisah-pesilat.mp4',
      poster: '../assets/img/projects/pencak/shadow-theatre.png',
    },
    {
      num: '04',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Hands-on Gallery',
      desc: 'Interactive weapon wall where players hold Keris, Staff (Seni Simbat), and Cindai up close in VR.',
      video: '../assets/video/pencak/04-galeri-hands-on.mp4',
      poster: '../assets/img/projects/pencak/hands-on.png',
    },
    {
      num: '05',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Bilik Keris',
      desc: 'Dedicated chamber spotlighting traditional Malay Keris blade craftsmanship and martial etiquette.',
      video: '../assets/video/pencak/05-galeri-bilik-keris.mp4',
      poster: '../assets/img/projects/pencak/hands-on.png',
    },
    {
      num: '06',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Panggung Wayang',
      desc: 'Backlit Wayang Kulit pavilion illuminated by a swinging pelita oil lamp and drifting night fireflies.',
      video: '../assets/video/pencak/06-galeri-panggung-wayang.mp4',
      poster: '../assets/img/projects/pencak/shadow-theatre.png',
    },
    {
      num: '07',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Ruang Persalinan',
      desc: 'Preparation room introducing Baju Silat, Bengkong, and Tanjak attire before entering the training floor.',
      video: '../assets/video/pencak/07-galeri-persalinan.mp4',
      poster: '../assets/img/projects/pencak/museum.png',
    },
    {
      num: '08',
      act: 'galeri',
      actLabel: 'Act I · Gerbang & Galeri',
      title: 'Tour · Tanya Guru',
      desc: 'Voice-guided Q&A session conversing directly with the Virtual Guru inside the heritage gallery.',
      video: '../assets/video/pencak/08-galeri-tour-tanya-guru.mp4',
      poster: '../assets/img/projects/pencak/museum.png',
    },
    {
      num: '09',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Adab Basuh Kaki',
      desc: 'Traditional cleansing etiquette observed before stepping respectfully onto the training gelanggang.',
      video: '../assets/video/pencak/09-gelanggang-basuh-kaki.mp4',
      poster: '../assets/img/projects/pencak/night-arena.png',
    },
    {
      num: '10',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Gelanggang Malam',
      desc: 'Torchlit open-air timber pavilion surrounded by palms where evening Silat Seni Gayong sessions begin.',
      video: '../assets/video/pencak/10-gelanggang-malam.mp4',
      poster: '../assets/img/projects/pencak/night-arena.png',
    },
    {
      num: '11',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Demo Guru',
      desc: 'The Virtual Guru demonstrates foundational strikes, blocks, and stance transitions live in the arena.',
      video: '../assets/video/pencak/11-gelanggang-demo-guru.mp4',
      poster: '../assets/img/projects/pencak/knowledge-challenge.png',
    },
    {
      num: '12',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Sesi Latihan',
      desc: 'Guided movement practice inviting players to mirror the Guru\u2019s footwork and hand techniques step by step.',
      video: '../assets/video/pencak/12-gelanggang-latihan.mp4',
      poster: '../assets/img/projects/pencak/knowledge-challenge.png',
    },
    {
      num: '13',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Keputusan & Join Gayong',
      desc: 'Session summary and pathway encouraging newcomers to continue learning with real-world Gayong academies.',
      video: '../assets/video/pencak/13-gelanggang-keputusan-join-gayong.mp4',
      poster: '../assets/img/projects/pencak/night-arena.png',
    },
    {
      num: '14',
      act: 'gelanggang',
      actLabel: 'Act II · Gelanggang Malam',
      title: 'Uji Ilmu',
      desc: 'Arena knowledge showdown under the Virtual Guru\u2019s watch beside the carved golden scoreboard (YOU : AMIR).',
      video: '../assets/video/pencak/14-gelanggang-uji-ilmu.mp4',
      poster: '../assets/img/projects/pencak/knowledge-challenge.png',
    },
  ];

  const cinemaStage = document.getElementById('vr-cinema-stage');
  const beatEls = [...document.querySelectorAll('.vr-beat[data-clip]')];
  const scrollVideo = document.getElementById('vr-scroll-video');
  const scrollSource = document.getElementById('vr-scroll-source');
  const cinemaActLabel = document.getElementById('cinema-act-label');
  const cinemaCounter = document.getElementById('cinema-counter');
  const cinemaTitle = document.getElementById('cinema-title');
  const cinemaDesc = document.getElementById('cinema-desc');
  const cinemaHint = document.getElementById('cinema-scroll-hint');
  const cinemaSegments = document.getElementById('cinema-segments');

  const segEls = [];
  if (cinemaSegments) {
    CINEMA_CLIPS.forEach(() => {
      const seg = document.createElement('span');
      seg.className = 'cinema-seg';
      cinemaSegments.append(seg);
      segEls.push(seg);
    });
  }

  let activeClip = -1;
  let loadedClipSrc = '';
  let stageVisible = false;
  let videoFadeAnim = null;
  let clipScrollFrame = 0;

  function playIfVisible() {
    if (!scrollVideo) return;
    if (reducedMotion.matches || !stageVisible) {
      if (!scrollVideo.paused) scrollVideo.pause();
      return;
    }
    scrollVideo.muted = true;
    scrollVideo.play().catch(() => {});
  }

  function setCinemaClip(index, animateSwap = true) {
    if (index < 0 || index >= CINEMA_CLIPS.length || index === activeClip) return;
    activeClip = index;
    const clip = CINEMA_CLIPS[index];

    if (cinemaStage) cinemaStage.dataset.act = clip.act;
    if (cinemaActLabel) cinemaActLabel.textContent = clip.actLabel;
    if (cinemaCounter) cinemaCounter.textContent = `${clip.num} / 14`;
    if (cinemaTitle) cinemaTitle.textContent = clip.title;
    if (cinemaDesc) cinemaDesc.textContent = clip.desc;
    if (cinemaHint) cinemaHint.classList.toggle('is-end', index === CINEMA_CLIPS.length - 1);

    for (let i = 0; i < beatEls.length; i++) {
      const isCurrent = i === index;
      beatEls[i].classList.toggle('is-active', isCurrent);
      beatEls[i].setAttribute('aria-current', isCurrent ? 'step' : 'false');
    }
    for (let i = 0; i < segEls.length; i++) {
      segEls[i].classList.toggle('is-current', i === index);
      segEls[i].classList.toggle('is-done', i < index);
    }

    if (scrollVideo && scrollSource) {
      scrollVideo.poster = clip.poster;
      if (loadedClipSrc !== clip.video) {
        loadedClipSrc = clip.video;
        scrollSource.src = clip.video;
        scrollVideo.load();
      }
      playIfVisible();

      if (animateSwap && motion && !reducedMotion.matches) {
        videoFadeAnim?.cancel();
        videoFadeAnim = motion.animate(scrollVideo, { opacity: [0.35, 1] }, { duration: 0.28, ease });
      }
    }
  }

  function pickClipFromScroll() {
    clipScrollFrame = 0;
    if (!beatEls.length) return;
    const headerH = header ? header.offsetHeight : 56;
    const railH = chapterRail ? chapterRail.offsetHeight : 58;
    const anchorY = compactStage.matches
      ? headerH + railH + Math.min(340, innerHeight * 0.44)
      : Math.max(headerH + railH + 96, innerHeight * 0.42);

    let bestIndex = 0;
    let bestDist = Infinity;
    for (let i = 0; i < beatEls.length; i++) {
      const rect = beatEls[i].getBoundingClientRect();
      const midY = rect.top + rect.height * 0.5;
      const dist = Math.abs(midY - anchorY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    setCinemaClip(bestIndex, true);
  }

  function scheduleClipScroll() {
    if (!clipScrollFrame) clipScrollFrame = requestAnimationFrame(pickClipFromScroll);
  }

  beatEls.forEach((beat, idx) => {
    beat.addEventListener('click', () => {
      setCinemaClip(idx, true);
      beat.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
    });
    beat.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setCinemaClip(idx, true);
        beat.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
      }
    });
  });

  if (cinemaStage && 'IntersectionObserver' in window) {
    const stageVisObserver = new IntersectionObserver(
      (entries) => {
        stageVisible = entries[0]?.isIntersecting ?? false;
        playIfVisible();
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0.01 }
    );
    stageVisObserver.observe(cinemaStage);
  }

  addEventListener('scroll', scheduleClipScroll, { passive: true });
  addEventListener('resize', scheduleClipScroll, { passive: true });

  function syncVrStageMode() {
    if (activeClip < 0) setCinemaClip(0, false);
    playIfVisible();
  }

  /* Interactive Mode 3: Mini Uji Ilmu Scoreboard Quiz (YOU : AMIR) */
  const QUIZ_ITEMS = [
    {
      q: 'Who is honored in PENCAK\u2019s Zon Muzium as the founder of Silat Seni Gayong?',
      options: [
        'Dato\u2019 Meor Abdul Rahman (1915–1991)',
        'Hang Tuah of Melaka',
        'Tun Perak Bendahara',
      ],
      answer: 0,
      note: 'Correct! Zon Muzium centers on Mahaguru Dato\u2019 Meor Abdul Rahman (1915–1991), founder of Silat Seni Gayong.',
    },
    {
      q: 'Which traditional cloth weapon can learners pick up in the Hands-on Gallery?',
      options: ['Kerambit', 'Cindai', 'Lembing'],
      answer: 1,
      note: 'Spot on! Alongside Keris (Seni Keris) and Staff (Seni Simbat), Cindai is exhibited as a cloth weapon.',
    },
    {
      q: 'In the Basic Module, what is the first skill module guided by the Virtual Guru?',
      options: [
        'Elak & Serang (Evade & Counterattack)',
        'Asas Elakkan (Basic Evasion)',
        'Asas Serangan (Basic Attacks)',
      ],
      answer: 2,
      note: 'Right! The structured 3-module progression begins with 01 Asas Serangan, followed by Asas Elakkan and Elak & Serang.',
    },
  ];

  const quizScore = document.getElementById('quiz-scoreboard');
  const quizQuestion = document.getElementById('quiz-question');
  const quizOptionsWrap = document.getElementById('quiz-options');
  const quizFeedback = document.getElementById('quiz-feedback');
  const quizNextBtn = document.getElementById('quiz-next-btn');

  let quizIndex = 0;
  let youScore = 0;
  let amirScore = 0;
  let answeredCurrent = false;

  function renderQuiz() {
    if (!quizQuestion || !quizOptionsWrap) return;
    const item = QUIZ_ITEMS[quizIndex];
    answeredCurrent = false;
    quizQuestion.textContent = `Q${quizIndex + 1} / ${QUIZ_ITEMS.length} · ${item.q}`;
    if (quizScore) quizScore.textContent = `YOU ${youScore} : ${amirScore} AMIR`;
    if (quizFeedback) quizFeedback.textContent = 'Select an answer to score on the Uji Ilmu board.';
    if (quizNextBtn) {
      quizNextBtn.textContent = quizIndex === QUIZ_ITEMS.length - 1 ? 'Restart Uji Ilmu' : 'Next question';
    }

    quizOptionsWrap.replaceChildren();
    item.options.forEach((optText, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt-btn';
      b.textContent = optText;
      b.addEventListener('click', () => {
        if (answeredCurrent) return;
        answeredCurrent = true;
        const buttons = [...quizOptionsWrap.querySelectorAll('button')];
        buttons.forEach((btnEl, bIdx) => {
          btnEl.disabled = true;
          if (bIdx === item.answer) btnEl.classList.add('is-correct');
          else if (bIdx === idx) btnEl.classList.add('is-wrong');
        });
        if (idx === item.answer) {
          youScore += 1;
          if (quizFeedback) quizFeedback.textContent = item.note;
        } else {
          amirScore += 1;
          if (quizFeedback) quizFeedback.textContent = `Amir takes this round! ${item.note}`;
        }
        if (quizScore) quizScore.textContent = `YOU ${youScore} : ${amirScore} AMIR`;
      });
      quizOptionsWrap.append(b);
    });
  }

  quizNextBtn?.addEventListener('click', () => {
    if (quizIndex >= QUIZ_ITEMS.length - 1) {
      quizIndex = 0;
      youScore = 0;
      amirScore = 0;
    } else {
      quizIndex += 1;
    }
    renderQuiz();
  });
  renderQuiz();

  /* ============================================
     ACT 04: 4-STEP LEARNING JOURNEY SWITCHER
     ============================================ */
  const JOURNEY_SLIDES = [
    {
      src: '../assets/img/projects/pencak/slide-13.jpg',
      title: '01 · Explore the Silat Preparation Area',
      desc: 'Players discover Baju Silat, Bengkong, Tanjak, and silat etiquette while speaking naturally with a conversational AI shopkeeper.',
      alt: 'Concept slide showing a player exploring silat attire and speaking with a conversational AI shopkeeper',
    },
    {
      src: '../assets/img/projects/pencak/slide-14.jpg',
      title: '02 · Meet the Virtual Guru',
      desc: 'Inside the traditional timber pavilion, the Virtual Guru welcomes learners through voice-based onboarding for body calibration and pacing.',
      alt: 'Concept slide showing the Virtual Guru welcoming a player with voice-based onboarding',
    },
    {
      src: '../assets/img/projects/pencak/slide-15.jpg',
      title: '03 · Learn the Basic Modules',
      desc: 'Step-by-step demonstrations guide players through Asas Serangan (Basic Attacks), Asas Elakkan (Basic Evasion), and Elak & Serang.',
      alt: 'Concept slide showing guided basic silat attack and defense movement modules in VR',
    },
    {
      src: '../assets/img/projects/pencak/slide-16.jpg',
      title: '04 · Put Learning into Action',
      desc: 'A rhythm-inspired challenge stage sends strike, block, and combo indicators toward the player to reinforce stance and timing.',
      alt: 'Concept slide showing the PENCAK challenge stage with strike and block rhythm targets',
    },
  ];

  const journeyTabs = [...document.querySelectorAll('.journey-tab[data-journey]')];
  const journeyImg = document.getElementById('journey-img');
  const journeyBtn = document.getElementById('journey-screen-btn');
  const journeyTitle = document.getElementById('journey-title');
  const journeyDesc = document.getElementById('journey-desc');
  let journeyAnim = null;

  journeyTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.journey || 0);
      const slide = JOURNEY_SLIDES[idx];
      if (!slide) return;
      journeyTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      if (journeyImg) {
        journeyImg.src = slide.src;
        journeyImg.alt = slide.alt;
      }
      if (journeyTitle) journeyTitle.textContent = slide.title;
      if (journeyDesc) journeyDesc.textContent = slide.desc;
      if (journeyBtn) {
        journeyBtn.dataset.lightboxSrc = slide.src;
        journeyBtn.dataset.lightboxTitle = slide.title;
        journeyBtn.dataset.lightboxCaption = slide.desc;
        journeyBtn.dataset.lightboxIndex = String(idx);
      }
      if (motion && !reducedMotion.matches && journeyImg) {
        journeyAnim?.cancel();
        journeyAnim = motion.animate(journeyImg, { opacity: [0.45, 1] }, { duration: 0.24, ease });
      }
    });
  });

  /* ============================================
     NATIVE LIGHTBOX DIALOG (Dynamic <img>, zero empty tag)
     ============================================ */
  const lightbox = document.getElementById('pk-lightbox');
  const lbTitle = document.getElementById('lb-title');
  const lbCounter = document.getElementById('lb-counter');
  const lbStage = document.getElementById('lb-stage');
  const lbCaption = document.getElementById('lb-caption');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  const lbZoom = document.getElementById('lb-zoom');
  const lbClose = document.getElementById('lb-close');

  const ARTWORK_ITEMS = [
    {
      src: '../assets/img/projects/pencak/pencak-poster.jpg',
      title: 'PENCAK Exhibition Poster',
      caption: 'Official DICE 4.0 exhibition poster uniting traditional Malay silat movement with VR immersion.',
      alt: 'PENCAK project poster featuring a silat practitioner wearing a VR headset',
    },
    {
      src: '../assets/img/projects/pencak/pencak-standee.jpg',
      title: 'PENCAK Exhibition Bunting',
      caption: 'Vertical exhibition bunting displayed at PICC Putrajaya during DICE 4.0.',
      alt: 'PENCAK bunting featuring a silat practitioner wearing a VR headset',
    },
  ];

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
    if (lbCaption) lbCaption.textContent = item.caption || item.desc || '';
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

    const group = trigger.dataset.lightboxGroup;
    if (group === 'journey') {
      lbItems = JOURNEY_SLIDES;
      lbIndex = Number(trigger.dataset.lightboxIndex || 0);
    } else if (group === 'artwork') {
      lbItems = ARTWORK_ITEMS;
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
    syncScrollEffects();
    syncVrStageMode();
    scheduleRail();
  }

  reducedMotion.addEventListener('change', syncAll);
  compactStage.addEventListener('change', syncAll);
  syncAll();
})();
