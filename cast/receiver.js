(() => {
  const NAMESPACE = 'urn:x-cast:app.janthina.cast';
  const SPEED_STEPS = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  const LYRICS_TRACK_ID = 9001;

  const lyricsOverlayEl = document.getElementById('lyrics-overlay');
  const lyricsListEl = document.getElementById('lyrics-list');
  const speedPillEl = document.getElementById('speed-pill');

  const context = cast.framework.CastReceiverContext.getInstance();
  const playerManager = context.getPlayerManager();
  const controls = cast.framework.ui.Controls.getInstance();
  const playerData = {};
  const playerDataBinder = new cast.framework.ui.PlayerDataBinder(playerData);

  let hasNativeOverlay = false;
  let activeLyricIndex = -1;
  let currentVttBlobUrl = null;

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

  function isTouchDisplay() {
    return playerData.displayType === cast.framework.ui.DisplayType.TOUCH;
  }

  function formatSpeed(spd) {
    const num = Number(spd || 1.0);
    return `${num.toFixed(2).replace(/\.?0+$/, '')}×`;
  }

  function emit(payload) {
    try {
      context.sendCustomMessage(NAMESPACE, undefined, payload);
    } catch (_) {
      // No sender connected
    }
  }

  function syncDisplayClasses() {
    document.body.classList.remove('display-tv', 'display-touch');
    if (playerData.displayType === cast.framework.ui.DisplayType.TOUCH) {
      document.body.classList.add('display-touch');
    } else {
      document.body.classList.add('display-tv');
    }
  }

  function updateSupportedCommands() {
    const Command = cast.framework.messages.Command;
    let cmds =
      Command.ALL_BASIC_MEDIA |
      Command.SEEK |
      Command.STREAM_TRANSFER |
      Command.PLAYBACK_RATE;

    if (!isSpokenWord()) {
      cmds |= Command.QUEUE_PREV | Command.QUEUE_NEXT | Command.LIKE;
      if (hasLyricsContent()) {
        cmds |= Command.LYRICS;
      }
    } else {
      cmds |= Command.QUEUE_PREV | Command.QUEUE_NEXT;
    }

    if (typeof playerManager.setSupportedMediaCommands === 'function') {
      playerManager.setSupportedMediaCommands(cmds, true);
    }
  }

  function hasLyricsContent() {
    return (
      (Array.isArray(overlayState.lyrics) && overlayState.lyrics.length > 0) ||
      Boolean(overlayState.lyricsVttUrl)
    );
  }

  function updateTouchSlots() {
    if (!controls) return;
    controls.clearDefaultSlotAssignments();
    const Slot = cast.framework.ui.ControlsSlot;
    const Btn = cast.framework.ui.ControlsButton;

    if (isSpokenWord()) {
      controls.assignButton(Slot.SLOT_SECONDARY_1, Btn.NO_BUTTON);
      controls.assignButton(Slot.SLOT_PRIMARY_1, Btn.SEEK_BACKWARD_10);
      controls.assignButton(Slot.SLOT_PRIMARY_2, Btn.SEEK_FORWARD_30);
      controls.assignButton(Slot.SLOT_SECONDARY_2, Btn.NO_BUTTON);
    } else {
      controls.assignButton(Slot.SLOT_SECONDARY_1, Btn.LIKE_HEART);
      controls.assignButton(Slot.SLOT_PRIMARY_1, Btn.QUEUE_PREV);
      controls.assignButton(Slot.SLOT_PRIMARY_2, Btn.QUEUE_NEXT);
      controls.assignButton(
        Slot.SLOT_SECONDARY_2,
        hasLyricsContent() ? Btn.LYRICS : Btn.NO_BUTTON,
      );
    }
  }

  function syncUserActionStates() {
    const info = playerManager.getMediaInformation();
    if (!info) return;
    const UserAction = cast.framework.messages.UserAction;
    const UserActionState = cast.framework.messages.UserActionState;
    const existing = Array.isArray(info.userActionStates) ? info.userActionStates : [];
    const filtered = existing.filter((s) => s.userAction !== UserAction.LIKE);
    if (!isSpokenWord() && overlayState.isFavorite) {
      filtered.push(new UserActionState(UserAction.LIKE));
    }
    info.userActionStates = filtered;
  }

  function updateMediaBrowse(upNextItems) {
    if (!Array.isArray(upNextItems) || upNextItems.length === 0) {
      controls.setBrowseContent(null);
      return;
    }

    const browseItems = upNextItems.slice(0, 30).map((item, idx) => {
      const b = new cast.framework.ui.BrowseItem();
      b.entity = `janthina://queue/${item.queueItemId ?? item.id ?? idx}`;
      b.title = item.title || 'Untitled';
      b.subtitle = item.artist || '';
      b.duration = Number(item.durationSec || 0);
      if (item.artworkUrl) {
        b.image = new cast.framework.messages.Image(item.artworkUrl);
      }
      b.imageType =
        overlayState.mediaKind === 'music'
          ? cast.framework.ui.BrowseImageType.MUSIC_TRACK
          : overlayState.mediaKind === 'audiobook'
            ? cast.framework.ui.BrowseImageType.AUDIO_BOOK
            : cast.framework.ui.BrowseImageType.PODCAST;
      return b;
    });

    const browseContent = new cast.framework.ui.BrowseContent();
    browseContent.title = overlayState.mediaKind === 'audiobook' ? 'Chapters' : 'Up Next';
    browseContent.items = browseItems;
    browseContent.targetAspectRatio = cast.framework.ui.BrowseImageAspectRatio.SQUARE_1_TO_1;
    controls.setBrowseContent(browseContent);
  }

  function fmtVttTime(ms) {
    const clamped = Math.max(0, Math.floor(ms));
    const h = Math.floor(clamped / 3600000);
    const m = Math.floor((clamped % 3600000) / 60000);
    const s = Math.floor((clamped % 60000) / 1000);
    const rem = clamped % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
  }

  function buildVttFromLines(lines) {
    const out = ['WEBVTT', ''];
    for (let i = 0; i < lines.length; i++) {
      const startMs = Math.max(0, Number(lines[i].timeMs || 0));
      const nextMs =
        i + 1 < lines.length
          ? Math.max(startMs + 500, Number(lines[i + 1].timeMs || startMs + 4000))
          : startMs + 5000;
      out.push(`${fmtVttTime(startMs)} --> ${fmtVttTime(nextMs)}`);
      out.push(lines[i].text || '♪');
      out.push('');
    }
    return out.join('\n');
  }

  function attachLyricsVttIfOverlay() {
    if (!hasNativeOverlay) return;
    const info = playerManager.getMediaInformation();
    if (!info) return;

    let vttUrl = overlayState.lyricsVttUrl || '';
    if (!vttUrl && Array.isArray(overlayState.lyrics) && overlayState.lyrics.length > 0) {
      if (currentVttBlobUrl) {
        URL.revokeObjectURL(currentVttBlobUrl);
        currentVttBlobUrl = null;
      }
      const blob = new Blob([buildVttFromLines(overlayState.lyrics)], {
        type: 'text/vtt',
      });
      currentVttBlobUrl = URL.createObjectURL(blob);
      vttUrl = currentVttBlobUrl;
    }

    const otherTracks = (Array.isArray(info.tracks) ? info.tracks : []).filter(
      (t) => t.trackId !== LYRICS_TRACK_ID,
    );
    if (vttUrl) {
      const track = new cast.framework.messages.Track(
        LYRICS_TRACK_ID,
        cast.framework.messages.TrackType.TEXT,
      );
      track.trackContentId = vttUrl;
      track.trackContentType = 'text/vtt';
      track.subtype = cast.framework.messages.TextTrackType.SUBTITLES;
      track.name = 'Lyrics';
      track.language = 'en';
      info.tracks = [...otherTracks, track];
    } else {
      info.tracks = otherTracks;
    }
  }

  function renderDomLyrics() {
    lyricsListEl.innerHTML = '';
    activeLyricIndex = -1;
    const lines = overlayState.lyrics;
    const shouldShow =
      !hasNativeOverlay &&
      overlayState.showLyrics &&
      !isSpokenWord() &&
      Array.isArray(lines) &&
      lines.length > 0;

    if (!shouldShow) {
      lyricsOverlayEl.classList.add('hidden');
      return;
    }

    lines.forEach((line, idx) => {
      const p = document.createElement('p');
      p.className = 'lyric-line';
      p.dataset.index = String(idx);
      p.textContent = line.text || '♪';
      lyricsListEl.appendChild(p);
    });

    if (isTouchDisplay() && typeof controls.getSafeAreaHeight === 'function') {
      const safeH = controls.getSafeAreaHeight();
      if (safeH > 0) {
        lyricsOverlayEl.style.maxHeight = `${Math.max(120, safeH - 72)}px`;
      }
    } else {
      lyricsOverlayEl.style.maxHeight = '';
    }

    lyricsOverlayEl.classList.remove('hidden');
  }

  function updateActiveLyric(currentSec) {
    if (lyricsOverlayEl.classList.contains('hidden')) return;
    const lines = overlayState.lyrics;
    if (!Array.isArray(lines) || lines.length === 0) return;

    const currentMs = currentSec * 1000;
    let nextIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const t = Number(lines[i].timeMs);
      if (t >= 0 && t <= currentMs) nextIdx = i;
    }
    if (nextIdx === activeLyricIndex) return;
    if (activeLyricIndex >= 0) {
      const prevEl = lyricsListEl.children[activeLyricIndex];
      if (prevEl) prevEl.classList.remove('active');
    }
    activeLyricIndex = nextIdx;
    if (nextIdx >= 0) {
      const activeEl = lyricsListEl.children[nextIdx];
      if (activeEl) {
        activeEl.classList.add('active');
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  function syncOverlayVisibility() {
    syncDisplayClasses();
    const showSpeedPill = isTouchDisplay() && !hasNativeOverlay && isSpokenWord();
    if (showSpeedPill) {
      speedPillEl.textContent = formatSpeed(overlayState.speed);
      speedPillEl.classList.remove('hidden');
    } else {
      speedPillEl.classList.add('hidden');
    }
    renderDomLyrics();
    attachLyricsVttIfOverlay();
  }

  function applyPlaybackSpeed(speed) {
    const clamped = Math.min(2.0, Math.max(0.75, Number(speed || 1.0)));
    overlayState.speed = clamped;
    speedPillEl.textContent = formatSpeed(clamped);
    try {
      playerManager.setPlaybackRate(clamped);
    } catch (_) {
      // Ignore if player not yet loaded
    }
  }

  function refreshAllControls() {
    updateSupportedCommands();
    updateTouchSlots();
    syncUserActionStates();
    updateMediaBrowse(overlayState.upNext);
    syncOverlayVisibility();
  }

  speedPillEl.addEventListener('click', () => {
    const cur = Number(overlayState.speed || 1.0);
    let idx = SPEED_STEPS.findIndex((s) => Math.abs(s - cur) < 0.05);
    idx = (idx + 1) % SPEED_STEPS.length;
    const nextSpeed = SPEED_STEPS[idx];
    applyPlaybackSpeed(nextSpeed);
    emit({ type: 'SET_SPEED', speed: nextSpeed });
  });

  // Intercept queue carousel selection from Cast Media Browse
  playerManager.setMessageInterceptor(cast.framework.messages.MessageType.LOAD, (loadRequestData) => {
    const entity = loadRequestData && loadRequestData.media ? loadRequestData.media.entity : '';
    if (typeof entity === 'string' && entity.startsWith('janthina://queue/')) {
      const rawId = entity.slice('janthina://queue/'.length);
      const qm = playerManager.getQueueManager();
      const items = qm && typeof qm.getItems === 'function' ? qm.getItems() : [];
      const match = items.find(
        (it) => String(it.itemId) === rawId || (it.media && it.media.contentId === rawId),
      );
      if (match && typeof qm.jumpToItem === 'function') {
        qm.jumpToItem(match.itemId);
      } else {
        const numericId = Number(rawId);
        emit({
          type: 'JUMP_TO_QUEUE_ITEM',
          entity,
          itemId: rawId,
          queueItemId: Number.isFinite(numericId) ? numericId : undefined,
        });
      }
      return null;
    }
    return loadRequestData;
  });

  // Intercept native LIKE_HEART / LYRICS actions
  playerManager.setMessageInterceptor(
    cast.framework.messages.MessageType.USER_ACTION,
    (userActionRequest) => {
      const UserAction = cast.framework.messages.UserAction;
      if (userActionRequest.userAction === UserAction.LIKE) {
        overlayState.isFavorite = !overlayState.isFavorite;
        syncUserActionStates();
        emit({
          type: 'TOGGLE_FAVORITE',
          itemId: overlayState.itemId,
          isFavorite: overlayState.isFavorite,
        });
      } else if (userActionRequest.userAction === UserAction.LYRICS) {
        overlayState.showLyrics = !overlayState.showLyrics;
        renderDomLyrics();
        emit({
          type: 'LYRICS_VISIBILITY_CHANGED',
          showLyrics: overlayState.showLyrics,
        });
      }
      return userActionRequest;
    },
  );

  // React to playback rate updates initiated via Cast SDK / phone sender
  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.PLAYBACK_RATE_CHANGED,
    (e) => {
      if (typeof e.value === 'number' && Number.isFinite(e.value)) {
        overlayState.speed = e.value;
        speedPillEl.textContent = formatSpeed(e.value);
      }
    },
  );

  playerDataBinder.addEventListener(
    cast.framework.ui.PlayerDataEventType.DISPLAY_TYPE_CHANGED,
    () => syncOverlayVisibility(),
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
    refreshAllControls();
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

    refreshAllControls();
  });

  // Smooth lyric sync timer
  setInterval(() => {
    const cur = playerManager.getCurrentTimeSec() || 0;
    updateActiveLyric(cur);
  }, 350);

  // Detect whether Nest Hub's native OS media controls overlay covers the DOM
  if (typeof controls.hasMediaControlsOverlay === 'function') {
    controls.hasMediaControlsOverlay().then((hasOverlay) => {
      hasNativeOverlay = Boolean(hasOverlay);
      syncOverlayVisibility();
    });
  }

  // Keep touchScreenOptimizedApp unset/default so Nest Hub retains its native overlay + output pill
  const options = new cast.framework.CastReceiverOptions();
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
  refreshAllControls();
})();
