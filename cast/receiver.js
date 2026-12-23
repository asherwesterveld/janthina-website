(() => {
  const NAMESPACE = 'urn:x-cast:app.janthina.cast';

  const backdropEl = document.getElementById('backdrop');
  const stageEl = document.getElementById('stage');
  const albumArtEl = document.getElementById('album-art');
  const artPlaceholderEl = document.getElementById('art-placeholder');
  const titleEl = document.getElementById('track-title');
  const artistEl = document.getElementById('track-artist');
  const albumEl = document.getElementById('track-album');
  const statusBadgeEl = document.getElementById('status-badge');
  const progressFillEl = document.getElementById('progress-fill');
  const elapsedEl = document.getElementById('time-elapsed');
  const durationEl = document.getElementById('time-duration');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const lyricsPanelEl = document.getElementById('lyrics-panel');
  const lyricsListEl = document.getElementById('lyrics-list');
  const upNextStripEl = document.getElementById('up-next-strip');
  const upNextItemsEl = document.getElementById('up-next-items');

  let overlayState = {
    mediaKind: 'music',
    isFavorite: false,
    speed: 1.0,
    showLyrics: true,
    lyrics: [],
    upNext: [],
  };
  let activeLyricIndex = -1;

  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function setArtwork(url) {
    if (url) {
      albumArtEl.src = url;
      albumArtEl.classList.remove('hidden');
      artPlaceholderEl.classList.add('hidden');
      backdropEl.style.backgroundImage = `url("${url.replace(/"/g, '\\"')}")`;
    } else {
      albumArtEl.classList.add('hidden');
      artPlaceholderEl.classList.remove('hidden');
      backdropEl.style.backgroundImage = 'none';
    }
  }

  function renderBadge() {
    const isSpoken = overlayState.mediaKind === 'podcast' || overlayState.mediaKind === 'audiobook';
    if (isSpoken) {
      const spd = Number(overlayState.speed || 1.0);
      statusBadgeEl.textContent = `${spd.toFixed(2).replace(/\.?0+$/, '')}× Speed`;
      statusBadgeEl.classList.remove('hidden');
      btnPrev.textContent = '↺10';
      btnNext.textContent = '30↻';
    } else if (overlayState.isFavorite) {
      statusBadgeEl.textContent = '♥ Favorite';
      statusBadgeEl.classList.remove('hidden');
      btnPrev.textContent = '⏮';
      btnNext.textContent = '⏭';
    } else {
      statusBadgeEl.classList.add('hidden');
      btnPrev.textContent = '⏮';
      btnNext.textContent = '⏭';
    }
  }

  function renderUpNext(items) {
    upNextItemsEl.innerHTML = '';
    if (!Array.isArray(items) || items.length === 0) {
      upNextStripEl.classList.add('hidden');
      return;
    }
    items.slice(0, 6).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'up-next-card';
      if (item.artworkUrl) {
        const img = document.createElement('img');
        img.src = item.artworkUrl;
        img.alt = '';
        card.appendChild(img);
      }
      const textWrap = document.createElement('div');
      textWrap.className = 'un-text';
      const t = document.createElement('div');
      t.className = 'un-title';
      t.textContent = item.title || '';
      const a = document.createElement('div');
      a.className = 'un-artist';
      a.textContent = item.artist || '';
      textWrap.appendChild(t);
      textWrap.appendChild(a);
      card.appendChild(textWrap);
      upNextItemsEl.appendChild(card);
    });
    upNextStripEl.classList.remove('hidden');
  }

  function renderLyrics(lines) {
    lyricsListEl.innerHTML = '';
    activeLyricIndex = -1;
    const show = overlayState.showLyrics && Array.isArray(lines) && lines.length > 0;
    if (!show) {
      lyricsPanelEl.classList.add('hidden');
      stageEl.classList.remove('with-lyrics');
      return;
    }
    lines.forEach((line, idx) => {
      const p = document.createElement('p');
      p.className = 'lyric-line';
      p.dataset.index = String(idx);
      p.textContent = line.text || '♪';
      lyricsListEl.appendChild(p);
    });
    lyricsPanelEl.classList.remove('hidden');
    stageEl.classList.add('with-lyrics');
  }

  function updateActiveLyric(currentSec) {
    const lines = overlayState.lyrics;
    if (!overlayState.showLyrics || !Array.isArray(lines) || lines.length === 0) return;
    const currentMs = currentSec * 1000;
    let nextIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      const t = Number(lines[i].timeMs);
      if (t >= 0 && t <= currentMs) {
        nextIdx = i;
      }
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

  const context = cast.framework.CastReceiverContext.getInstance();
  const playerManager = context.getPlayerManager();

  function syncFromMediaInfo() {
    const info = playerManager.getMediaInformation();
    if (!info) return;
    const meta = info.metadata || {};
    titleEl.textContent = meta.title || 'Janthina';
    artistEl.textContent = meta.artist || meta.subtitle || '';
    albumEl.textContent = meta.albumName || '';
    const artUrl = meta.images && meta.images[0] ? meta.images[0].url : '';
    setArtwork(artUrl);
    if (info.customData && info.customData.kind) {
      overlayState.mediaKind = info.customData.kind;
      renderBadge();
    }
  }

  playerManager.addEventListener(cast.framework.events.EventType.MEDIA_STATUS, () => {
    syncFromMediaInfo();
    const state = playerManager.getPlayerState();
    btnPlay.textContent = state === cast.framework.messages.PlayerState.PLAYING ? '❚❚' : '▶';
  });

  playerManager.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, () => {
    syncFromMediaInfo();
  });

  context.addCustomMessageListener(NAMESPACE, (event) => {
    const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
    if (!data) return;
    if (data.title) titleEl.textContent = data.title;
    if (typeof data.artist === 'string') artistEl.textContent = data.artist;
    if (typeof data.album === 'string') albumEl.textContent = data.album;
    if (data.artworkUrl) setArtwork(data.artworkUrl);

    overlayState.mediaKind = data.mediaKind || overlayState.mediaKind;
    overlayState.isFavorite = Boolean(data.isFavorite);
    overlayState.speed = Number(data.speed || 1.0);
    overlayState.showLyrics = data.showLyrics !== false;
    overlayState.lyrics = Array.isArray(data.lyrics) ? data.lyrics : [];
    overlayState.upNext = Array.isArray(data.upNext) ? data.upNext : [];

    renderBadge();
    renderUpNext(overlayState.upNext);
    renderLyrics(overlayState.lyrics);
  });

  btnPlay.addEventListener('click', () => {
    const state = playerManager.getPlayerState();
    if (state === cast.framework.messages.PlayerState.PLAYING) {
      playerManager.pause();
    } else {
      playerManager.play();
    }
  });

  btnPrev.addEventListener('click', () => {
    const isSpoken = overlayState.mediaKind === 'podcast' || overlayState.mediaKind === 'audiobook';
    if (isSpoken) {
      const cur = playerManager.getCurrentTimeSec() || 0;
      playerManager.seek(Math.max(0, cur - 10));
    } else {
      playerManager.queuePrev();
    }
  });

  btnNext.addEventListener('click', () => {
    const isSpoken = overlayState.mediaKind === 'podcast' || overlayState.mediaKind === 'audiobook';
    if (isSpoken) {
      const cur = playerManager.getCurrentTimeSec() || 0;
      playerManager.seek(cur + 30);
    } else {
      playerManager.queueNext();
    }
  });

  setInterval(() => {
    const cur = playerManager.getCurrentTimeSec() || 0;
    const dur = playerManager.getDurationSec() || 0;
    elapsedEl.textContent = fmtTime(cur);
    durationEl.textContent = fmtTime(dur);
    progressFillEl.style.width = dur > 0 ? `${Math.min(100, (cur / dur) * 100)}%` : '0%';
    updateActiveLyric(cur);
  }, 500);

  const options = new cast.framework.CastReceiverOptions();
  options.mediaElement = document.getElementById('player');
  options.customNamespaces = {
    [NAMESPACE]: cast.framework.system.MessageType.JSON,
  };
  options.supportedCommands =
    cast.framework.messages.Command.ALL_BASIC_MEDIA |
    cast.framework.messages.Command.QUEUE_NEXT |
    cast.framework.messages.Command.QUEUE_PREV |
    cast.framework.messages.Command.SEEK |
    cast.framework.messages.Command.STREAM_TRANSFER;

  context.start(options);
})();
