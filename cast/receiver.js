(() => {
  const NAMESPACE = 'urn:x-cast:app.janthina.cast';
  const SPEED_STEPS = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.2" height="16" rx="1.2"/><rect x="13.8" y="4" width="4.2" height="16" rx="1.2"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2.2v14H6zM18.2 5.4v13.2a.8.8 0 0 1-1.26.65L8.7 12.65a.8.8 0 0 1 0-1.3l8.24-6.6a.8.8 0 0 1 1.26.65Z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.8 5H18v14h-2.2zM5.8 5.4a.8.8 0 0 1 1.26-.65l8.24 6.6a.8.8 0 0 1 0 1.3l-8.24 6.6a.8.8 0 0 1-1.26-.65V5.4Z"/></svg>',
    back10: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" stroke="none" fill="currentColor" font-family="system-ui,sans-serif">10</text></svg>',
    fwd30: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.2" text-anchor="middle" font-size="7.5" font-weight="700" stroke="none" fill="currentColor" font-family="system-ui,sans-serif">30</text></svg>',
    heartOutline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20.4s-7.2-4.4-9.2-8.7C1.2 8.2 3.3 4.8 7 4.8c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.7 0 5.8 3.4 4.2 6.9-2 4.3-9.2 8.7-9.2 8.7Z"/></svg>',
    heartFilled: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.4s-7.2-4.4-9.2-8.7C1.2 8.2 3.3 4.8 7 4.8c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.7 0 5.8 3.4 4.2 6.9-2 4.3-9.2 8.7-9.2 8.7Z"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/><path d="M7.5 9h9"/><path d="M7.5 12.5h5.5"/></svg>',
  };

  // TV elements
  const lyricsOverlayEl = document.getElementById('lyrics-overlay');
  const lyricsListEl = document.getElementById('lyrics-list');

  // Touch shell elements
  const touchShellEl = document.getElementById('touch-shell');
  const touchBgEl = document.getElementById('touch-bg');
  const touchIdleEl = document.getElementById('touch-idle');
  const touchPlayerEl = document.getElementById('touch-player');
  const touchMainEl = document.getElementById('touch-main');
  const touchAlbumEl = document.getElementById('touch-album');
  const touchTitleEl = document.getElementById('touch-title');
  const touchArtistEl = document.getElementById('touch-artist');
  const touchArtEl = document.getElementById('touch-art');
  const touchLyricsPanelEl = document.getElementById('touch-lyrics-panel');
  const touchLyricsListEl = document.getElementById('touch-lyrics-list');
  const touchTimeCurEl = document.getElementById('touch-time-cur');
  const touchTimeDurEl = document.getElementById('touch-time-dur');
  const touchSeekBarEl = document.getElementById('touch-seek-bar');
  const touchSeekFillEl = document.getElementById('touch-seek-fill');
  const touchSeekThumbEl = document.getElementById('touch-seek-thumb');
  const btnFavEl = document.getElementById('btn-fav');
  const btnSpeedEl = document.getElementById('btn-speed');
  const btnPrevEl = document.getElementById('btn-prev');
  const btnPlayEl = document.getElementById('btn-play');
  const btnNextEl = document.getElementById('btn-next');
  const btnLyricsEl = document.getElementById('btn-lyrics');
  const upNextDrawerEl = document.getElementById('up-next-drawer');
  const upNextHandleEl = document.getElementById('up-next-handle');
  const upNextTitleEl = document.getElementById('up-next-title');
  const upNextPreviewEl = document.getElementById('up-next-preview');
  const upNextCarouselEl = document.getElementById('up-next-carousel');

  const context = cast.framework.CastReceiverContext.getInstance();
  const playerManager = context.getPlayerManager();
  const playerData = {};
  const playerDataBinder = new cast.framework.ui.PlayerDataBinder(playerData);

  let activeTvLyricIndex = -1;
  let activeTouchLyricIndex = -1;
  let lastTouchLyricsKey = '';
  let lastUpNextKey = '';
  let lastArtUrl = '';
  let isSeeking = false;
  let seekTargetSec = 0;

  const overlayState = {
    mediaKind: 'music',
    itemId: '',
    isFavorite: false,
    speed: 1.0,
    showLyrics: false,
    lyricsVttUrl: '',
    lyrics: [],
    upNext: [],
  };

  function isSpokenWord() {
    return overlayState.mediaKind === 'podcast' || overlayState.mediaKind === 'audiobook';
  }

  function hasLyricsContent() {
    return Array.isArray(overlayState.lyrics) && overlayState.lyrics.length > 0;
  }

  function isTouchDisplay() {
    if (playerData.displayType === cast.framework.ui.DisplayType.TOUCH) {
      return true;
    }
    try {
      const caps = context.getDeviceCapabilities();
      const touchCap = cast.framework.system.DeviceCapabilities.TOUCH_INPUT_SUPPORTED;
      if (caps && caps[touchCap]) {
        return true;
      }
    } catch (_) {
      // Ignore if capabilities unavailable before context.start
    }
    return false;
  }

  function formatSpeed(spd) {
    const num = Number(spd || 1.0);
    return `${num.toFixed(2).replace(/\.?0+$/, '')}×`;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${m}:${String(rem).padStart(2, '0')}`;
  }

  function emit(payload) {
    try {
      context.sendCustomMessage(NAMESPACE, undefined, payload);
    } catch (_) {
      // No sender connected
    }
  }

  function updateSupportedCommands() {
    const Command = cast.framework.messages.Command;
    let cmds =
      Command.ALL_BASIC_MEDIA |
      Command.SEEK |
      Command.STREAM_TRANSFER |
      Command.PLAYBACK_RATE |
      Command.QUEUE_PREV |
      Command.QUEUE_NEXT;

    if (!isSpokenWord()) {
      cmds |= Command.LIKE;
      if (hasLyricsContent()) {
        cmds |= Command.LYRICS;
      }
    }

    if (typeof playerManager.setSupportedMediaCommands === 'function') {
      playerManager.setSupportedMediaCommands(cmds, true);
    }
  }

  function syncUserActionStates() {
    const info = playerManager.getMediaInformation();
    if (!info) return;
    const UserAction = cast.framework.messages.UserAction;
    const UserActionState = cast.framework.messages.UserActionState;
    const existing = Array.isArray(info.userActionStates) ? info.userActionStates : [];
    const filtered = existing.filter(
      (s) => s.userAction !== UserAction.LIKE && s.userAction !== UserAction.LYRICS,
    );
    if (!isSpokenWord() && overlayState.isFavorite) {
      filtered.push(new UserActionState(UserAction.LIKE));
    }
    if (!isSpokenWord() && UserAction.LYRICS && overlayState.showLyrics && hasLyricsContent()) {
      filtered.push(new UserActionState(UserAction.LYRICS));
    }
    info.userActionStates = filtered;
  }

  function jumpToQueueItem(item) {
    if (!item) return;
    const rawId = String(item.queueItemId ?? item.id ?? '');
    const qm = playerManager.getQueueManager();
    const items = qm && typeof qm.getItems === 'function' ? qm.getItems() : [];
    const match = items.find(
      (it) =>
        (rawId && String(it.itemId) === rawId) ||
        (it.media && it.media.contentId && String(it.media.contentId) === String(item.id || '')),
    );
    if (match && typeof qm.jumpToItem === 'function') {
      qm.jumpToItem(match.itemId);
    } else {
      const numericId = Number(item.queueItemId);
      emit({
        type: 'JUMP_TO_QUEUE_ITEM',
        entity: `janthina://queue/${rawId}`,
        itemId: String(item.id ?? rawId),
        queueItemId: Number.isFinite(numericId) ? numericId : undefined,
      });
    }
  }

  function setDrawerExpanded(expanded) {
    if (!upNextDrawerEl) return;
    upNextDrawerEl.classList.toggle('expanded', Boolean(expanded));
    upNextHandleEl.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  function renderTouchUpNext() {
    const items = Array.isArray(overlayState.upNext) ? overlayState.upNext.slice(0, 30) : [];
    const hasItems = items.length > 0;
    upNextDrawerEl.classList.toggle('hidden', !hasItems);
    touchPlayerEl.classList.toggle('has-drawer', hasItems);
    if (!hasItems) {
      setDrawerExpanded(false);
      lastUpNextKey = '';
      upNextCarouselEl.innerHTML = '';
      return;
    }

    upNextTitleEl.textContent = overlayState.mediaKind === 'audiobook' ? 'Chapters' : 'Up Next';
    const first = items[0];
    upNextPreviewEl.textContent = first
      ? [first.title, first.artist].filter(Boolean).join(' · ')
      : '';

    const nextKey = items
      .map((it) => `${it.queueItemId ?? it.id ?? ''}:${it.title ?? ''}:${it.artworkUrl ?? ''}`)
      .join('|');
    if (nextKey === lastUpNextKey) return;
    lastUpNextKey = nextKey;

    upNextCarouselEl.innerHTML = '';
    items.forEach((item) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'up-next-card';

      const img = document.createElement('img');
      img.className = 'up-next-card-art';
      img.alt = '';
      if (item.artworkUrl) {
        img.src = item.artworkUrl;
      }

      const title = document.createElement('span');
      title.className = 'up-next-card-title';
      title.textContent = item.title || 'Untitled';

      const artist = document.createElement('span');
      artist.className = 'up-next-card-artist';
      artist.textContent = item.artist || '';

      card.appendChild(img);
      card.appendChild(title);
      card.appendChild(artist);
      card.addEventListener('click', () => {
        jumpToQueueItem(item);
        setDrawerExpanded(false);
      });
      upNextCarouselEl.appendChild(card);
    });
  }

  function renderTvLyrics() {
    lyricsListEl.innerHTML = '';
    activeTvLyricIndex = -1;
    const shouldShow =
      !isTouchDisplay() &&
      overlayState.showLyrics &&
      !isSpokenWord() &&
      hasLyricsContent();

    if (!shouldShow) {
      lyricsOverlayEl.classList.add('hidden');
      return;
    }

    overlayState.lyrics.forEach((line, idx) => {
      const p = document.createElement('p');
      p.className = 'lyric-line';
      p.dataset.index = String(idx);
      p.textContent = line.text || '♪';
      lyricsListEl.appendChild(p);
    });

    lyricsOverlayEl.classList.remove('hidden');
    updateActiveLyricInList(
      lyricsListEl,
      overlayState.lyrics,
      playerManager.getCurrentTimeSec() || 0,
      'tv',
    );
  }

  function renderTouchLyrics() {
    const show = isTouchDisplay() && overlayState.showLyrics && !isSpokenWord() && hasLyricsContent();
    touchMainEl.classList.toggle('lyrics-active', show);
    touchArtEl.classList.toggle('hidden', show);
    touchLyricsPanelEl.classList.toggle('hidden', !show);

    if (!show) {
      activeTouchLyricIndex = -1;
      return;
    }

    const lines = overlayState.lyrics;
    const key = `${overlayState.itemId}:${lines.length}:${lines[0]?.timeMs ?? 0}:${lines[0]?.text ?? ''}`;
    if (key !== lastTouchLyricsKey) {
      lastTouchLyricsKey = key;
      activeTouchLyricIndex = -1;
      touchLyricsListEl.innerHTML = '';
      lines.forEach((line, idx) => {
        const p = document.createElement('p');
        p.className = 'lyric-line';
        p.dataset.index = String(idx);
        p.textContent = line.text || '♪';
        p.addEventListener('click', () => {
          const sec = Number(line.timeMs) / 1000;
          if (Number.isFinite(sec) && sec >= 0) {
            try {
              playerManager.seek(sec);
            } catch (_) {
              // Ignore seek errors if not ready
            }
          }
        });
        touchLyricsListEl.appendChild(p);
      });
    }

    updateActiveLyricInList(
      touchLyricsListEl,
      lines,
      playerManager.getCurrentTimeSec() || 0,
      'touch',
    );
  }

  function updateActiveLyricInList(container, lines, currentSec, target) {
    if (!container || !Array.isArray(lines) || lines.length === 0) return;
    const currentMs = currentSec * 1000;
    let nextIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const t = Number(lines[i].timeMs);
      if (t >= 0 && t <= currentMs) nextIdx = i;
    }

    const prevIdx = target === 'touch' ? activeTouchLyricIndex : activeTvLyricIndex;
    if (nextIdx === prevIdx) return;

    if (prevIdx >= 0 && container.children[prevIdx]) {
      container.children[prevIdx].classList.remove('active');
    }
    if (target === 'touch') {
      activeTouchLyricIndex = nextIdx;
    } else {
      activeTvLyricIndex = nextIdx;
    }
    if (nextIdx >= 0 && container.children[nextIdx]) {
      const activeEl = container.children[nextIdx];
      activeEl.classList.add('active');
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function updateTouchProgress(curSec, durSec) {
    const duration = Math.max(0, Number(durSec) || 0);
    const current = Math.min(duration > 0 ? duration : curSec, Math.max(0, Number(curSec) || 0));
    const pct = duration > 0 ? (current / duration) * 100 : 0;

    touchTimeCurEl.textContent = formatTime(current);
    touchTimeDurEl.textContent = formatTime(duration);
    touchSeekFillEl.style.width = `${pct}%`;
    touchSeekThumbEl.style.left = `${pct}%`;
    touchSeekBarEl.setAttribute('aria-valuemax', String(Math.floor(duration)));
    touchSeekBarEl.setAttribute('aria-valuenow', String(Math.floor(current)));
  }

  function renderTouchPlayer() {
    if (!isTouchDisplay()) return;
    const info = playerManager.getMediaInformation();
    const state = playerData.state;
    const hasMedia = Boolean(info) && state !== cast.framework.ui.State.IDLE;

    touchIdleEl.classList.toggle('hidden', hasMedia);
    touchPlayerEl.classList.toggle('hidden', !hasMedia);
    if (!hasMedia) {
      upNextDrawerEl.classList.add('hidden');
      setDrawerExpanded(false);
      return;
    }

    const md = info.metadata || {};
    const title = md.title || playerData.title || 'Untitled';
    const artist = md.artist || md.subtitle || md.seriesTitle || playerData.subtitle || '';
    const album = md.albumName || md.seriesTitle || '';
    const artUrl =
      (Array.isArray(md.images) && md.images[0] && md.images[0].url) ||
      playerData.thumbnailUrl ||
      '';

    touchTitleEl.textContent = title;
    touchArtistEl.textContent = artist;
    touchAlbumEl.textContent = album;
    touchAlbumEl.classList.toggle('hidden', !album || album === artist);

    if (artUrl !== lastArtUrl) {
      lastArtUrl = artUrl;
      if (artUrl) {
        touchArtEl.src = artUrl;
        touchBgEl.style.backgroundImage = `url("${artUrl}")`;
      } else {
        touchArtEl.removeAttribute('src');
        touchBgEl.style.backgroundImage = '';
      }
    }

    const spoken = isSpokenWord();
    btnFavEl.classList.toggle('hidden', spoken);
    btnFavEl.classList.toggle('is-favorite', !spoken && overlayState.isFavorite);
    btnFavEl.innerHTML = overlayState.isFavorite ? ICONS.heartFilled : ICONS.heartOutline;

    btnSpeedEl.classList.toggle('hidden', !spoken);
    btnSpeedEl.textContent = formatSpeed(overlayState.speed);

    const canLyrics = !spoken && hasLyricsContent();
    btnLyricsEl.classList.toggle('hidden', !canLyrics);
    btnLyricsEl.classList.toggle('is-active', canLyrics && overlayState.showLyrics);
    btnLyricsEl.innerHTML = ICONS.lyrics;

    btnPrevEl.innerHTML = spoken ? ICONS.back10 : ICONS.prev;
    btnPrevEl.setAttribute('aria-label', spoken ? 'Back 10 seconds' : 'Previous');
    btnNextEl.innerHTML = spoken ? ICONS.fwd30 : ICONS.next;
    btnNextEl.setAttribute('aria-label', spoken ? 'Forward 30 seconds' : 'Next');

    const isPlaying = state === cast.framework.ui.State.PLAYING;
    btnPlayEl.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
    btnPlayEl.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');

    if (!isSeeking) {
      const cur = playerManager.getCurrentTimeSec() || 0;
      const dur = playerManager.getDurationSec() || info.duration || 0;
      updateTouchProgress(cur, dur);
    }

    renderTouchLyrics();
    renderTouchUpNext();
  }

  function syncDisplayMode() {
    const touch = isTouchDisplay();
    document.body.classList.toggle('display-touch', touch);
    document.body.classList.toggle('display-tv', !touch);
    touchShellEl.classList.toggle('hidden', !touch);

    if (touch) {
      lyricsOverlayEl.classList.add('hidden');
      renderTouchPlayer();
    } else {
      renderTvLyrics();
    }
  }

  function applyPlaybackSpeed(speed) {
    const clamped = Math.min(2.0, Math.max(0.75, Number(speed || 1.0)));
    overlayState.speed = clamped;
    btnSpeedEl.textContent = formatSpeed(clamped);
    try {
      playerManager.setPlaybackRate(clamped);
    } catch (_) {
      // Ignore if player not yet loaded
    }
  }

  function refreshAll() {
    updateSupportedCommands();
    syncUserActionStates();
    syncDisplayMode();
  }

  // Touch transport interactions
  btnPlayEl.addEventListener('click', () => {
    if (playerData.state === cast.framework.ui.State.PLAYING) {
      playerManager.pause();
    } else {
      playerManager.play();
    }
  });

  btnPrevEl.addEventListener('click', () => {
    if (isSpokenWord()) {
      const cur = playerManager.getCurrentTimeSec() || 0;
      playerManager.seek(Math.max(0, cur - 10));
    } else {
      const qm = playerManager.getQueueManager();
      if (qm && typeof qm.prev === 'function') qm.prev();
    }
  });

  btnNextEl.addEventListener('click', () => {
    if (isSpokenWord()) {
      const cur = playerManager.getCurrentTimeSec() || 0;
      const dur = playerManager.getDurationSec() || cur + 30;
      playerManager.seek(Math.min(dur, cur + 30));
    } else {
      const qm = playerManager.getQueueManager();
      if (qm && typeof qm.next === 'function') qm.next();
    }
  });

  btnFavEl.addEventListener('click', () => {
    overlayState.isFavorite = !overlayState.isFavorite;
    syncUserActionStates();
    renderTouchPlayer();
    emit({
      type: 'TOGGLE_FAVORITE',
      itemId: overlayState.itemId,
      isFavorite: overlayState.isFavorite,
    });
  });

  btnLyricsEl.addEventListener('click', () => {
    overlayState.showLyrics = !overlayState.showLyrics;
    syncUserActionStates();
    renderTouchPlayer();
    emit({
      type: 'LYRICS_VISIBILITY_CHANGED',
      showLyrics: overlayState.showLyrics,
    });
  });

  btnSpeedEl.addEventListener('click', () => {
    const cur = Number(overlayState.speed || 1.0);
    let idx = SPEED_STEPS.findIndex((s) => Math.abs(s - cur) < 0.05);
    idx = (idx + 1) % SPEED_STEPS.length;
    const nextSpeed = SPEED_STEPS[idx];
    applyPlaybackSpeed(nextSpeed);
    emit({ type: 'SET_SPEED', speed: nextSpeed });
  });

  // Scrubbing interaction
  function seekSecFromClientX(clientX) {
    const rect = touchSeekBarEl.getBoundingClientRect();
    const ratio = rect.width > 0 ? Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) : 0;
    const dur = playerManager.getDurationSec() || 0;
    return ratio * dur;
  }

  touchSeekBarEl.addEventListener('pointerdown', (e) => {
    isSeeking = true;
    seekTargetSec = seekSecFromClientX(e.clientX);
    updateTouchProgress(seekTargetSec, playerManager.getDurationSec() || 0);
    try {
      touchSeekBarEl.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore if unsupported
    }
  });

  touchSeekBarEl.addEventListener('pointermove', (e) => {
    if (!isSeeking) return;
    seekTargetSec = seekSecFromClientX(e.clientX);
    updateTouchProgress(seekTargetSec, playerManager.getDurationSec() || 0);
  });

  function finishSeek() {
    if (!isSeeking) return;
    isSeeking = false;
    try {
      playerManager.seek(seekTargetSec);
    } catch (_) {
      // Ignore seek errors if not ready
    }
  }

  touchSeekBarEl.addEventListener('pointerup', finishSeek);
  touchSeekBarEl.addEventListener('pointercancel', finishSeek);

  // Up Next drawer tap + swipe gesture
  let drawerTouchStartY = null;
  let drawerSwiped = false;

  upNextHandleEl.addEventListener('click', () => {
    if (drawerSwiped) {
      drawerSwiped = false;
      return;
    }
    setDrawerExpanded(!upNextDrawerEl.classList.contains('expanded'));
  });

  upNextHandleEl.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches && e.touches.length === 1) {
        drawerTouchStartY = e.touches[0].clientY;
        drawerSwiped = false;
      }
    },
    { passive: true },
  );

  upNextHandleEl.addEventListener(
    'touchmove',
    (e) => {
      if (drawerTouchStartY == null || !e.touches || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - drawerTouchStartY;
      if (dy < -24) {
        setDrawerExpanded(true);
        drawerSwiped = true;
        drawerTouchStartY = null;
      } else if (dy > 24) {
        setDrawerExpanded(false);
        drawerSwiped = true;
        drawerTouchStartY = null;
      }
    },
    { passive: true },
  );

  upNextHandleEl.addEventListener(
    'touchend',
    () => {
      drawerTouchStartY = null;
    },
    { passive: true },
  );

  // Intercept queue carousel selection from Cast Media Browse (non-touch / sender)
  playerManager.setMessageInterceptor(cast.framework.messages.MessageType.LOAD, (loadRequestData) => {
    const entity = loadRequestData && loadRequestData.media ? loadRequestData.media.entity : '';
    if (typeof entity === 'string' && entity.startsWith('janthina://queue/')) {
      const rawId = entity.slice('janthina://queue/'.length);
      jumpToQueueItem({ id: rawId, queueItemId: Number(rawId) });
      return null;
    }
    return loadRequestData;
  });

  // Intercept native LIKE / LYRICS user actions (phone sender / remote)
  playerManager.setMessageInterceptor(
    cast.framework.messages.MessageType.USER_ACTION,
    (userActionRequest) => {
      const UserAction = cast.framework.messages.UserAction;
      if (userActionRequest.userAction === UserAction.LIKE) {
        overlayState.isFavorite = !overlayState.isFavorite;
        syncUserActionStates();
        if (isTouchDisplay()) renderTouchPlayer();
        emit({
          type: 'TOGGLE_FAVORITE',
          itemId: overlayState.itemId,
          isFavorite: overlayState.isFavorite,
        });
      } else if (userActionRequest.userAction === UserAction.LYRICS) {
        overlayState.showLyrics = !overlayState.showLyrics;
        syncUserActionStates();
        syncDisplayMode();
        emit({
          type: 'LYRICS_VISIBILITY_CHANGED',
          showLyrics: overlayState.showLyrics,
        });
      }
      return userActionRequest;
    },
  );

  // React to player data updates
  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.PLAYBACK_RATE_CHANGED,
    (e) => {
      if (typeof e.value === 'number' && Number.isFinite(e.value)) {
        overlayState.speed = e.value;
        btnSpeedEl.textContent = formatSpeed(e.value);
      }
    },
  );

  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.DISPLAY_TYPE_CHANGED,
    () => syncDisplayMode(),
  );

  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.MEDIA_CHANGED,
    () => {
      if (isTouchDisplay()) renderTouchPlayer();
    },
  );

  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.STATE_CHANGED,
    () => {
      if (isTouchDisplay()) renderTouchPlayer();
    },
  );

  playerManager.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, () => {
    const info = playerManager.getMediaInformation();
    if (info && info.customData && info.customData.kind) {
      overlayState.mediaKind = info.customData.kind;
    }
    if (info && info.contentId && !overlayState.itemId) {
      overlayState.itemId = info.contentId;
    }
    if (isSpokenWord() && overlayState.speed !== 1.0) {
      applyPlaybackSpeed(overlayState.speed);
    }
    refreshAll();
  });

  // Two-way custom channel (backward compatible when data.type is omitted)
  context.addCustomMessageListener(NAMESPACE, (event) => {
    let data = event.data;
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch (_) {
        return;
      }
    }
    if (!data) return;
    const msgType = data.type || 'STATE_SYNC';
    if (msgType !== 'STATE_SYNC') return;

    if (data.mediaKind) overlayState.mediaKind = data.mediaKind;
    if (data.itemId || data.trackId) overlayState.itemId = data.itemId || data.trackId;
    if (typeof data.isFavorite === 'boolean') overlayState.isFavorite = data.isFavorite;
    if (typeof data.speed === 'number') applyPlaybackSpeed(data.speed);
    if (typeof data.showLyrics === 'boolean') overlayState.showLyrics = data.showLyrics;
    if (typeof data.lyricsVttUrl === 'string') overlayState.lyricsVttUrl = data.lyricsVttUrl;
    if (Array.isArray(data.lyrics)) overlayState.lyrics = data.lyrics;
    if (Array.isArray(data.upNext)) overlayState.upNext = data.upNext;

    refreshAll();
  });

  // Smooth progress + lyric sync timer
  setInterval(() => {
    const cur = playerManager.getCurrentTimeSec() || 0;
    if (isTouchDisplay()) {
      if (!isSeeking && !touchPlayerEl.classList.contains('hidden')) {
        updateTouchProgress(cur, playerManager.getDurationSec() || 0);
      }
      if (!touchLyricsPanelEl.classList.contains('hidden')) {
        updateActiveLyricInList(touchLyricsListEl, overlayState.lyrics, cur, 'touch');
      }
    } else if (!lyricsOverlayEl.classList.contains('hidden')) {
      updateActiveLyricInList(lyricsListEl, overlayState.lyrics, cur, 'tv');
    }
  }, 350);

  // Suppress Nest Hub's opaque OS media overlay so our custom touch UI + lyrics render
  const options = new cast.framework.CastReceiverOptions();
  options.uiConfig = new cast.framework.ui.UiConfig();
  options.uiConfig.touchScreenOptimizedApp = true;
  options.customNamespaces = {
    [NAMESPACE]: cast.framework.system.MessageType.JSON,
  };
  options.supportedCommands =
    cast.framework.messages.Command.ALL_BASIC_MEDIA |
    cast.framework.messages.Command.QUEUE_NEXT |
    cast.framework.messages.Command.QUEUE_PREV |
    cast.framework.messages.Command.SEEK |
    cast.framework.messages.Command.STREAM_TRANSFER |
    cast.framework.messages.Command.PLAYBACK_RATE;

  context.start(options);
  refreshAll();
})();
