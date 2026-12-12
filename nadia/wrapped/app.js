/* ============================================================
   BIRTHDAY WRAPPED — INTERACTIVE STORY ENGINE
   ============================================================ */

(function () {
  const cfg = window.WRAPPED_CONFIG;
  const slides = Array.from(document.querySelectorAll(".slide"));
  const storyFrame = document.getElementById("storyFrame");
  const progressBarsEl = document.getElementById("progressBars");
  const desktopPrev = document.getElementById("desktopPrev");
  const desktopNext = document.getElementById("desktopNext");
  const tapPrev = document.getElementById("tapPrev");
  const tapNext = document.getElementById("tapNext");
  const pauseBtn = document.getElementById("pauseBtn");
  const muteBtn = document.getElementById("muteBtn");
  const startBtn = document.getElementById("startBtn");
  const celebrateBtn = document.getElementById("celebrateBtn");
  const nextAfterVideoBtn = document.getElementById("nextAfterVideoBtn");
  const replayBtn = document.getElementById("replayBtn");
  const finalConfettiBtn = document.getElementById("finalConfettiBtn");

  // Artist Video elements
  const artistVideoEl = document.getElementById("artistVideoEl");
  const videoPlaceholder = document.getElementById("videoPlaceholder");
  const videoCenterPlay = document.getElementById("videoCenterPlay");
  const videoControls = document.getElementById("videoControls");
  const vidPlayToggle = document.getElementById("vidPlayToggle");
  const vidMuteToggle = document.getElementById("vidMuteToggle");
  const vidProgressWrap = document.getElementById("vidProgressWrap");
  const vidProgressFill = document.getElementById("vidProgressFill");
  const localVideoInput = document.getElementById("localVideoInput");

  let currentIndex = 0;
  let hasStarted = false;
  let isPaused = false;
  let isMuted = false;
  let slideElapsed = 0;
  let lastFrameTime = null;
  let rafId = null;
  let videoLoaded = false;

  /* ============================================================
     1. HYDRATE CONTENT FROM CONFIG.JS
     ============================================================ */
  function hydrateContent() {
    document.title = `Birthday Wrapped ${cfg.year} — ${cfg.friendName} 🎉`;
    document.getElementById("headerBrandText").textContent = `WRAPPED ${cfg.year}`;

    // Slide 1: Cover
    const coverBadgeEl = document.getElementById("coverBadge");
    if (coverBadgeEl && cfg.cover.badge) {
      coverBadgeEl.textContent = cfg.cover.badge;
    }
    document.getElementById("coverTitleTop").textContent = cfg.cover.titleTop;
    document.getElementById("coverTitleBottom").textContent = cfg.cover.titleBottom;
    document.getElementById("coverFriendName").textContent = cfg.friendName;
    document.getElementById("coverAge").textContent = `${cfg.age} th`;
    document.getElementById("coverSubtitle").textContent = cfg.cover.subtitle;
    document.getElementById("coverCtaText").textContent = cfg.cover.ctaText;

    // Slide 2: Teaser
    document.getElementById("teaserEyebrow").textContent = cfg.teaser.eyebrow;
    document.getElementById("teaserFooter").textContent = cfg.teaser.footer;
    const teaserLinesEl = document.getElementById("teaserLines");
    teaserLinesEl.innerHTML = "";
    cfg.teaser.lines.forEach((line, idx) => {
      const div = document.createElement("div");
      div.className = "kinetic-line" + (idx === cfg.teaser.lines.length - 1 ? " highlight" : "");
      div.style.animationDelay = `${0.16 + idx * 0.2}s`;
      div.textContent = line;
      teaserLinesEl.appendChild(div);
    });

    // Slide 3: Live Age Counter
    document.getElementById("statsEyebrow").textContent = cfg.stats.eyebrow;
    document.getElementById("statsHeadline").textContent = cfg.stats.headline;
    document.getElementById("statsDaysUnit").textContent = cfg.stats.daysUnit;
    document.getElementById("statsLiveLabel").textContent = cfg.stats.liveLabel;
    document.getElementById("statsFooter").textContent = cfg.stats.footer;
    updateLiveAgeValues(false);

    // Slide 4: Top 5
    document.getElementById("topListEyebrow").textContent = cfg.topList.eyebrow;
    document.getElementById("topListHeadline").textContent = cfg.topList.headline;
    const topListEl = document.getElementById("topListItems");
    topListEl.innerHTML = "";
    cfg.topList.items.forEach((item, idx) => {
      const li = document.createElement("li");
      li.className = "wrapped-list-item";
      li.style.animationDelay = `${0.2 + idx * 0.13}s`;
      li.innerHTML = `
        <span class="rank-num">0${idx + 1}</span>
        <div class="item-badge" style="background: ${item.color};">${item.emoji}</div>
        <div class="item-text">
          <div class="item-title">${item.title}</div>
          <div class="item-sub">${item.subtitle}</div>
        </div>
      `;
      topListEl.appendChild(li);
    });

    // Slide 5: Photo Montage Stack
    document.getElementById("photosEyebrow").textContent = cfg.photos.eyebrow;
    document.getElementById("photosHeadline").textContent = cfg.photos.headline;
    document.getElementById("photosHint").textContent = cfg.photos.hint;
    renderPhotoDeck(0, false);

    // Slide 7: Interactive Tiup Lilin 23
    document.getElementById("wishEyebrow").textContent = cfg.wish.eyebrow;
    document.getElementById("wishHeadline").textContent = cfg.wish.headline;
    document.getElementById("wishHint").textContent = cfg.wish.hint;
    document.getElementById("wishNextBtn").textContent = cfg.wish.nextButton;

    // Slide 7: Message
    document.getElementById("msgEyebrow").textContent = cfg.message.eyebrow;
    document.getElementById("msgHeadline").textContent = cfg.message.headline;
    document.getElementById("msgSignPrefix").textContent = cfg.message.signaturePrefix;
    document.getElementById("msgSenderName").textContent = cfg.senderName;
    document.getElementById("msgConfettiBtn").textContent = cfg.message.confettiButton;
    const msgP = document.getElementById("msgParagraphs");
    msgP.innerHTML = "";
    cfg.message.paragraphs.forEach((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      msgP.appendChild(p);
    });

    // Slide 8: Artist Video
    document.getElementById("artistBadge").textContent = cfg.artistVideo.badge;
    document.getElementById("artistName").textContent = cfg.artistVideo.artistName;
    document.getElementById("artistTag").textContent = cfg.artistVideo.artistTag;
    document.getElementById("artistCaption").textContent = cfg.artistVideo.caption;
    const avatarEl = document.getElementById("artistAvatar");
    if (cfg.artistVideo.artistAvatar) {
      avatarEl.innerHTML = `<img src="${cfg.artistVideo.artistAvatar}" alt="${cfg.artistVideo.artistName}" />`;
    } else {
      avatarEl.textContent = "🎤";
    }
    setupArtistVideoSource(cfg.artistVideo.videoSrc);

    // Slide 9: Summary
    const { totalDays } = getAgeStats();
    document.getElementById("summaryEyebrow").textContent = cfg.summary.eyebrow;
    document.getElementById("summaryYear").textContent = cfg.year;
    document.getElementById("summaryName").textContent = cfg.friendName;
    document.getElementById("summaryAgePill").textContent = `${cfg.age} TAHUN`;
    document.getElementById("summaryArchetypeLabel").textContent = cfg.summary.daysLabel;
    document.getElementById("summaryArchetypeVal").textContent = `${totalDays.toLocaleString("id-ID")} hari`;
    document.getElementById("summaryArtistLabel").textContent = cfg.summary.topArtistLabel;
    document.getElementById("summaryArtistVal").textContent = cfg.artistVideo.artistName;
    document.getElementById("summaryFooterTag").textContent = cfg.summary.footerTag;

    const sumList = document.getElementById("summaryTopList");
    sumList.innerHTML = "";
    cfg.topList.items.slice(0, 5).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item.title;
      sumList.appendChild(li);
    });
  }

  /* ============================================================
     2. BUILD PROGRESS BARS
     ============================================================ */
  function buildProgressBars() {
    progressBarsEl.innerHTML = "";
    slides.forEach((_, idx) => {
      const seg = document.createElement("div");
      seg.className = "progress-segment";
      seg.dataset.index = idx;
      seg.innerHTML = `<div class="progress-fill"></div>`;
      progressBarsEl.appendChild(seg);
    });
  }

  function updateProgressUI(fraction) {
    const segments = progressBarsEl.querySelectorAll(".progress-segment");
    segments.forEach((seg, idx) => {
      const fill = seg.querySelector(".progress-fill");
      if (idx < currentIndex) {
        seg.classList.add("completed");
        fill.style.width = "100%";
      } else if (idx === currentIndex) {
        seg.classList.remove("completed");
        fill.style.width = `${Math.min(100, Math.max(0, fraction * 100))}%`;
      } else {
        seg.classList.remove("completed");
        fill.style.width = "0%";
      }
    });
  }

  /* ============================================================
     3. PER-SLIDE CHORUS AUDIO MANAGER WITH SMOOTH CROSSFADE
     ============================================================ */
  const nowPlayingEl = document.getElementById("nowPlayingText");

  const audioManager = (() => {
    const targetVolume = cfg.audio.volume ?? 0.45;
    const players = {};
    let activeKey = null;
    let unlocked = false;
    let fadeTimers = {};
    let playToken = 0;

    function getOrCreatePlayer(key) {
      if (players[key]) return players[key];
      const track = cfg.audio.tracks && cfg.audio.tracks[key];
      if (!track) return null;
      const el = new Audio(track.src);
      el.loop = true;
      el.preload = "auto";
      el.volume = 0;
      players[key] = el;
      return el;
    }

    function clearFade(key) {
      if (fadeTimers[key]) {
        clearInterval(fadeTimers[key]);
        delete fadeTimers[key];
      }
    }

    function fadeVolume(key, el, toVol, durationMs, token, onDone) {
      clearFade(key);
      const steps = 14;
      const stepTime = Math.max(15, durationMs / steps);
      const fromVol = el.volume;
      let i = 0;
      fadeTimers[key] = setInterval(() => {
        // Abort fade-in if a newer navigation occurred
        if (toVol > 0 && token !== playToken) {
          clearFade(key);
          el.pause();
          el.volume = 0;
          return;
        }
        i++;
        const ratio = i / steps;
        el.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * ratio));
        if (i >= steps) {
          clearFade(key);
          if (onDone) onDone();
        }
      }, stepTime);
    }

    function stopAllExcept(keepKey) {
      Object.keys(players).forEach((k) => {
        if (k === keepKey) return;
        const el = players[k];
        clearFade(k);
        if (!el.paused && el.volume > 0.02) {
          fadeVolume(k, el, 0, 220, playToken, () => {
            if (activeKey !== k) {
              el.pause();
              el.volume = 0;
            }
          });
        } else {
          el.pause();
          el.volume = 0;
        }
      });
    }

    function updateNowPlayingLabel(key) {
      if (!nowPlayingEl) return;
      const track = cfg.audio.tracks && cfg.audio.tracks[key];
      nowPlayingEl.textContent = track ? `♪ ${track.title}` : "";
    }

    function playForTheme(theme) {
      const key = (cfg.audio.slideMap && cfg.audio.slideMap[theme]) || Object.keys(cfg.audio.tracks || {})[0];
      if (!key) return;
      updateNowPlayingLabel(key);

      // Always ensure no other track is playing
      if (activeKey === key) {
        stopAllExcept(key);
        const curEl = getOrCreatePlayer(key);
        if (curEl && unlocked && !isMuted && curEl.paused) {
          const myToken = ++playToken;
          curEl.volume = 0;
          curEl.play().then(() => {
            if (myToken !== playToken || activeKey !== key || isMuted) {
              curEl.pause();
              curEl.volume = 0;
              return;
            }
            fadeVolume(key, curEl, targetVolume, 300, myToken);
          }).catch(() => {});
        }
        return;
      }

      const myToken = ++playToken;
      activeKey = key;
      stopAllExcept(key);

      const nextEl = getOrCreatePlayer(key);
      if (!nextEl || !unlocked || isMuted) return;

      clearFade(key);
      nextEl.currentTime = 0;
      nextEl.volume = 0;
      nextEl.play().then(() => {
        if (myToken !== playToken || activeKey !== key || isMuted) {
          nextEl.pause();
          nextEl.volume = 0;
          return;
        }
        fadeVolume(key, nextEl, targetVolume, 360, myToken);
      }).catch(() => {});
    }

    function unlockAndPlay(theme) {
      unlocked = true;
      playForTheme(theme);
    }

    function pause() {
      playToken++;
      activeKey = null;
      stopAllExcept(null);
    }

    function resume(theme) {
      if (isMuted || !unlocked) return;
      playForTheme(theme || slides[currentIndex].dataset.theme);
    }

    function setMuted(muted) {
      isMuted = muted;
      Object.keys(players).forEach((k) => {
        players[k].muted = muted;
      });
      muteBtn.querySelector(".icon-sound-on").classList.toggle("hidden", muted);
      muteBtn.querySelector(".icon-sound-off").classList.toggle("hidden", !muted);
      if (!muted) {
        unlocked = true;
        playForTheme(slides[currentIndex].dataset.theme);
      } else {
        pause();
      }
    }

    return { playForTheme, unlockAndPlay, pause, resume, setMuted };
  })();

  /* ============================================================
     4. ARTIST VIDEO PLAYER (SLIDE 8)
     ============================================================ */
  function setupArtistVideoSource(src) {
    videoLoaded = false;
    if (!src) {
      showVideoPlaceholder();
      return;
    }
    artistVideoEl.src = src;
    artistVideoEl.load();
  }

  function showVideoPlaceholder() {
    videoLoaded = false;
    videoPlaceholder.classList.remove("hidden");
    videoCenterPlay.classList.add("hidden");
    videoControls.classList.add("hidden");
  }

  function showVideoReady() {
    videoLoaded = true;
    videoPlaceholder.classList.add("hidden");
    videoControls.classList.remove("hidden");
    syncVideoUI();
  }

  function syncVideoUI() {
    const paused = artistVideoEl.paused;
    videoCenterPlay.classList.toggle("hidden", !paused || !videoLoaded);
    vidPlayToggle.querySelector(".vid-icon-play").classList.toggle("hidden", !paused);
    vidPlayToggle.querySelector(".vid-icon-pause").classList.toggle("hidden", paused);
    vidMuteToggle.querySelector(".vid-sound-on").classList.toggle("hidden", artistVideoEl.muted);
    vidMuteToggle.querySelector(".vid-sound-off").classList.toggle("hidden", !artistVideoEl.muted);
  }

  artistVideoEl.addEventListener("loadedmetadata", () => {
    showVideoReady();
  });

  artistVideoEl.addEventListener("loadeddata", () => {
    showVideoReady();
  });

  artistVideoEl.addEventListener("error", () => {
    showVideoPlaceholder();
  });

  artistVideoEl.addEventListener("play", syncVideoUI);
  artistVideoEl.addEventListener("pause", syncVideoUI);
  artistVideoEl.addEventListener("volumechange", syncVideoUI);

  artistVideoEl.addEventListener("timeupdate", () => {
    if (!artistVideoEl.duration) return;
    const pct = (artistVideoEl.currentTime / artistVideoEl.duration) * 100;
    vidProgressFill.style.width = `${pct}%`;
    if (slides[currentIndex].dataset.theme === "artist") {
      updateProgressUI(artistVideoEl.currentTime / artistVideoEl.duration);
    }
  });

  artistVideoEl.addEventListener("ended", () => {
    syncVideoUI();
    launchConfetti(90);
  });

  function toggleArtistVideoPlay() {
    if (!videoLoaded) return;
    if (artistVideoEl.paused) {
      audioManager.pause();
      artistVideoEl.play().catch(() => {});
    } else {
      artistVideoEl.pause();
    }
  }

  videoCenterPlay.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleArtistVideoPlay();
  });

  artistVideoEl.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleArtistVideoPlay();
  });

  vidPlayToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleArtistVideoPlay();
  });

  vidMuteToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    artistVideoEl.muted = !artistVideoEl.muted;
  });

  vidProgressWrap.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!artistVideoEl.duration) return;
    const rect = vidProgressWrap.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    artistVideoEl.currentTime = Math.max(0, Math.min(1, ratio)) * artistVideoEl.duration;
  });

  // Local file preview fallback so user can test any video immediately!
  localVideoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    artistVideoEl.src = objectUrl;
    artistVideoEl.load();
    artistVideoEl.onloadeddata = () => {
      showVideoReady();
      audioManager.pause();
      artistVideoEl.play().catch(() => {});
    };
  });

  /* ============================================================
     4B. PHOTO MONTAGE STACK ENGINE (SLIDE 6)
     ============================================================ */
  const photoDeck = document.getElementById("photoDeck");
  const photoCardFront = document.getElementById("photoCardFront");
  const photoMainImg = document.getElementById("photoMainImg");
  const photoCaptionText = document.getElementById("photoCaptionText");
  const photoCardBack1Img = document.querySelector("#photoCardBack1 img");
  const photoCardBack2Img = document.querySelector("#photoCardBack2 img");
  const photoCounterEl = document.getElementById("photoCounter");
  const photoPrevBtn = document.getElementById("photoPrevBtn");
  const photoNextBtn = document.getElementById("photoNextBtn");

  let photoIdx = 0;
  let photoAutoTimer = null;

  function renderPhotoDeck(idx, animate = true) {
    const items = cfg.photos.items || [];
    if (!items.length) return;
    photoIdx = (idx + items.length) % items.length;
    const cur = items[photoIdx];
    const next1 = items[(photoIdx + 1) % items.length];
    const next2 = items[(photoIdx + 2) % items.length];

    const applyImages = () => {
      photoMainImg.src = cur.src;
      photoCaptionText.textContent = cur.caption || "";
      photoCardBack1Img.src = next1.src;
      photoCardBack2Img.src = next2.src;
      const num = String(photoIdx + 1).padStart(2, "0");
      const tot = String(items.length).padStart(2, "0");
      photoCounterEl.textContent = `${num} / ${tot}`;
    };

    if (animate) {
      photoCardFront.classList.add("swapping");
      setTimeout(() => {
        applyImages();
        photoCardFront.classList.remove("swapping");
      }, 170);
    } else {
      applyImages();
    }
  }

  function startPhotoAutoCycle() {
    stopPhotoAutoCycle();
    photoAutoTimer = setInterval(() => {
      if (!isPaused && slides[currentIndex].dataset.theme === "photos") {
        renderPhotoDeck(photoIdx + 1, true);
      }
    }, 2400);
  }

  function stopPhotoAutoCycle() {
    if (photoAutoTimer) {
      clearInterval(photoAutoTimer);
      photoAutoTimer = null;
    }
  }

  if (photoDeck) {
    photoDeck.addEventListener("click", (e) => {
      e.stopPropagation();
      renderPhotoDeck(photoIdx + 1, true);
      startPhotoAutoCycle();
    });
  }
  if (photoPrevBtn) {
    photoPrevBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderPhotoDeck(photoIdx - 1, true);
      startPhotoAutoCycle();
    });
  }
  if (photoNextBtn) {
    photoNextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderPhotoDeck(photoIdx + 1, true);
      startPhotoAutoCycle();
    });
  }

  /* ============================================================
     4C. INTERACTIVE TIUP LILIN 23 (SLIDE 7)
     ============================================================ */
  const wishSlideEl = document.querySelector(".slide-wish");
  const cakeStage = document.getElementById("cakeStage");
  const wishHeadlineEl = document.getElementById("wishHeadline");
  const wishHintEl = document.getElementById("wishHint");
  const wishNextBtn = document.getElementById("wishNextBtn");
  let candlesBlown = false;

  if (cakeStage && wishSlideEl) {
    cakeStage.addEventListener("click", (e) => {
      e.stopPropagation();
      candlesBlown = !candlesBlown;
      wishSlideEl.classList.toggle("candles-blown", candlesBlown);
      if (candlesBlown) {
        wishHeadlineEl.textContent = cfg.wish.afterHeadline;
        wishHintEl.textContent = cfg.wish.blownHint;
        wishNextBtn.classList.remove("hidden");
        launchConfetti(110);
      } else {
        wishHeadlineEl.textContent = cfg.wish.headline;
        wishHintEl.textContent = cfg.wish.hint;
      }
    });
  }

  if (wishNextBtn) {
    wishNextBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      nextSlide();
    });
  }

  /* ============================================================
     5. SLIDE NAVIGATION & AUTO-ADVANCE LOOP
     ============================================================ */
  function goToSlide(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    const prevSlide = slides[currentIndex];
    const nextSlide = slides[clamped];
    const prevTheme = prevSlide.dataset.theme;
    const nextTheme = nextSlide.dataset.theme;

    // If leaving artist video slide, pause video and resume BGM
    if (prevTheme === "artist" && nextTheme !== "artist") {
      artistVideoEl.pause();
      if (hasStarted && !isMuted) {
        audioManager.resume();
      }
    }

    if (prevTheme === "photos" && nextTheme !== "photos") {
      stopPhotoAutoCycle();
    }

    prevSlide.classList.remove("active");
    currentIndex = clamped;
    // Force reflow so CSS keyframe animations replay cleanly
    void nextSlide.offsetWidth;
    nextSlide.classList.add("active");

    slideElapsed = 0;
    lastFrameTime = performance.now();

    // Update ambient desktop glow colors
    const ambient = (nextSlide.dataset.ambient || "#1ED760,#FF2D85").split(",");
    document.documentElement.style.setProperty("--ambient-a", ambient[0]);
    document.documentElement.style.setProperty("--ambient-b", ambient[1] || ambient[0]);

    // Interactive slides disable tap-zone overlay so buttons/video work seamlessly
    const isInteractive = nextTheme === "cover" || nextTheme === "artist" || nextTheme === "summary";
    storyFrame.classList.toggle("interactive-slide", isInteractive);

    // Desktop nav button states
    desktopPrev.disabled = currentIndex === 0;
    desktopNext.disabled = currentIndex === slides.length - 1;

    // Slide-specific audio & triggers
    if (nextTheme === "artist" && videoLoaded) {
      // Artist video ready: pause BGM & autoplay video
      audioManager.pause();
      updateProgressUI(0);
      artistVideoEl.currentTime = 0;
      artistVideoEl.muted = false;
      artistVideoEl.play().catch(() => {
        syncVideoUI();
      });
    } else {
      audioManager.playForTheme(nextTheme);
    }

    if (nextTheme === "stats") {
      animateCounters();
    }
    if (nextTheme === "photos") {
      renderPhotoDeck(photoIdx, false);
      startPhotoAutoCycle();
    }
    if (nextTheme === "summary") {
      updateProgressUI(1);
      launchConfetti(110);
    }

    updateProgressUI(nextTheme === "summary" ? 1 : 0);
  }

  function nextSlide() {
    if (currentIndex < slides.length - 1) {
      goToSlide(currentIndex + 1);
    }
  }

  function prevSlide() {
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }

  function tick(now) {
    if (lastFrameTime === null) lastFrameTime = now;
    const dt = now - lastFrameTime;
    lastFrameTime = now;

    const currentSlide = slides[currentIndex];
    const allowAuto =
      hasStarted &&
      !isPaused &&
      currentIndex > 0 &&
      currentSlide.dataset.autoAdvance !== "false";

    if (allowAuto) {
      slideElapsed += dt;
      const progress = slideElapsed / cfg.slideDurationMs;
      updateProgressUI(progress);
      if (progress >= 1) {
        nextSlide();
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  /* ============================================================
     6. LIVE AGE COUNTER & COUNT-UP ANIMATION (SLIDE 3)
     ============================================================ */
  let liveAgeTimer = null;

  function getAgeStats() {
    const birthMs = new Date(cfg.birthDate || "2003-12-12T00:00:00+08:00").getTime();
    const diffMs = Math.max(0, Date.now() - birthMs);
    const totalSeconds = Math.floor(diffMs / 1000);
    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays = Math.floor(totalHours / 24);
    return { totalDays, totalHours, totalMinutes, totalSeconds };
  }

  function updateLiveAgeValues(skipDays = true) {
    const { totalDays, totalHours, totalMinutes, totalSeconds } = getAgeStats();
    if (!skipDays) {
      document.getElementById("bigStatNumber").textContent = totalDays.toLocaleString("id-ID");
    }
    document.getElementById("liveSecondsNum").textContent = totalSeconds.toLocaleString("id-ID");
    document.getElementById("liveHoursNum").textContent = totalHours.toLocaleString("id-ID");
    document.getElementById("liveMinutesNum").textContent = totalMinutes.toLocaleString("id-ID");
  }

  function animateValue(el, target, duration = 1200) {
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const val = Math.round(target * eased);
      el.textContent = val.toLocaleString("id-ID");
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function animateCounters() {
    const { totalDays } = getAgeStats();
    const bigEl = document.getElementById("bigStatNumber");
    animateValue(bigEl, totalDays, 1300);
    updateLiveAgeValues(true);
    if (!liveAgeTimer) {
      liveAgeTimer = setInterval(() => updateLiveAgeValues(true), 1000);
    }
  }

  /* ============================================================
     7. 3D TILT ARCHETYPE CARD (SLIDE 5)
     ============================================================ */
  const archetypeCard = document.getElementById("archetypeCard");
  if (archetypeCard) {
    archetypeCard.addEventListener("mousemove", (e) => {
      const rect = archetypeCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      archetypeCard.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`;
    });
    archetypeCard.addEventListener("mouseleave", () => {
      archetypeCard.style.transform = "rotateY(0deg) rotateX(0deg)";
    });
  }

  /* ============================================================
     8. CANVAS CONFETTI ENGINE
     ============================================================ */
  const confettiCanvas = document.getElementById("confettiCanvas");
  const ctx = confettiCanvas.getContext("2d");
  let particles = [];
  let confettiRunning = false;

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function launchConfetti(count = 80) {
    const colors = ["#1ED760", "#FF2D85", "#FFE600", "#2EE59D", "#7B61FF", "#FF7A00", "#FFFFFF"];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * 0.45,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 14 - 4,
        size: Math.random() * 8 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 14,
        gravity: 0.28 + Math.random() * 0.14,
        alpha: 1,
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(renderConfetti);
    }
  }

  function renderConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles.forEach((p) => {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      if (p.y > confettiCanvas.height * 0.75) {
        p.alpha -= 0.02;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
      ctx.restore();
    });
    particles = particles.filter((p) => p.alpha > 0 && p.y < confettiCanvas.height + 30);
    if (particles.length > 0) {
      requestAnimationFrame(renderConfetti);
    } else {
      confettiRunning = false;
    }
  }

  /* ============================================================
     9. SUMMARY THEME SWITCHER (SLIDE 9)
     ============================================================ */
  const summaryCard = document.getElementById("summaryCard");
  document.querySelectorAll(".swatch").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      btn.classList.add("active");
      summaryCard.className = `summary-card ${btn.dataset.cardTheme}`;
    });
  });

  /* ============================================================
     10. CONTROLS, SWIPE & KEYBOARD LISTENERS
     ============================================================ */
  function startExperience() {
    hasStarted = true;
    nextSlide();
    audioManager.unlockAndPlay(slides[currentIndex].dataset.theme);
  }

  // Unlock Slide 1 audio on any first tap/click inside the page
  document.addEventListener("pointerdown", () => {
    audioManager.unlockAndPlay(slides[currentIndex].dataset.theme);
  }, { once: true });

  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    startExperience();
  });

  tapPrev.addEventListener("click", () => {
    if (!hasStarted) return;
    prevSlide();
  });

  tapNext.addEventListener("click", () => {
    if (!hasStarted) {
      startExperience();
    } else {
      nextSlide();
    }
  });

  desktopPrev.addEventListener("click", () => prevSlide());
  desktopNext.addEventListener("click", () => {
    if (!hasStarted && currentIndex === 0) {
      startExperience();
    } else {
      nextSlide();
    }
  });

  pauseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    isPaused = !isPaused;
    pauseBtn.querySelector(".icon-pause").classList.toggle("hidden", isPaused);
    pauseBtn.querySelector(".icon-play").classList.toggle("hidden", !isPaused);
  });

  muteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    audioManager.setMuted(!isMuted);
  });

  celebrateBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    launchConfetti(100);
  });

  nextAfterVideoBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    nextSlide();
  });

  replayBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    goToSlide(0);
  });

  finalConfettiBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    launchConfetti(120);
  });

  // Keyboard Navigation
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      if (!hasStarted && currentIndex === 0) startExperience();
      else nextSlide();
    } else if (e.key === "ArrowLeft") {
      prevSlide();
    } else if (e.key === " ") {
      e.preventDefault();
      pauseBtn.click();
    }
  });

  // Touch Swipe Navigation
  let touchStartX = 0;
  let touchStartY = 0;
  storyFrame.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });

  storyFrame.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        if (!hasStarted && currentIndex === 0) startExperience();
        else nextSlide();
      } else {
        prevSlide();
      }
    }
  }, { passive: true });

  /* ============================================================
     INIT
     ============================================================ */
  hydrateContent();
  buildProgressBars();
  goToSlide(0);
  rafId = requestAnimationFrame(tick);
})();
