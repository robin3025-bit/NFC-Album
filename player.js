import "./studio/theme-data.js?v=finalthemes";

const definitions = [
  ["dark", "클래식 다크", "#141414", "#343434", "#242424", "#fff", "#ddd", "#555", 12],
  ["sunset", "선셋 핑크", "#65204d", "#a63f60", "#582444", "#fff2f5", "#ffb697", "#ba6984", 26],
  ["ocean", "오션 블루", "#07304a", "#17687a", "#154b61", "#edfaff", "#76f1e4", "#44a9b8", 18],
  ["forest", "포레스트 그린", "#102f24", "#41613c", "#234331", "#f3ffe8", "#c6e68b", "#73965d", 9],
  ["lavender", "라벤더 드림", "#e4d8fa", "#f8e7f7", "#f8f0ff", "#392850", "#65469b", "#b99be4", 24],
  ["cherry", "벚꽃 무드", "#fce0e5", "#fff3f2", "#fff5fa", "#682d48", "#993d64", "#e895ad", 30],
  ["vintage", "빈티지 브라운", "#472b20", "#704936", "#583c30", "#fff0d8", "#efbe7f", "#b4835e", 4],
  ["cassette", "카세트 베이지", "#d5ba95", "#f2e2c2", "#f6e9cb", "#392c21", "#6a4528", "#aa8060", 7],
  ["lp", "LP 클래식", "#1b1924", "#3b1826", "#292230", "#fbf1f5", "#ff6c76", "#875463", 48],
  ["navy", "미드나잇 네이비", "#0e142d", "#253560", "#1d2a4b", "#f2f5ff", "#a9b8ff", "#596a9c", 14],
  ["gold", "블랙 골드", "#151108", "#30291a", "#242015", "#fff3cd", "#eec466", "#a6873c", 3],
  ["coral", "코랄 피치", "#ffb199", "#ffe3bb", "#ffebd9", "#5a2e26", "#9e3d37", "#e98772", 20],
  ["mint", "민트 프레시", "#b9f0dc", "#eaffed", "#edfff6", "#134a39", "#24654d", "#69ae96", 16],
  ["cream", "크림 베이지", "#eee1c8", "#fffaf0", "#fffaf3", "#51402e", "#725539", "#baa07c", 11],
  ["garden", "플라워 가든", "#dceab8", "#f1d3e5", "#fcf7e7", "#363929", "#536c36", "#8c9b65", 22],
  ["moon", "문라이트 블루", "#293955", "#59729a", "#35476a", "#f0f7ff", "#c4e5ff", "#819cc3", 32]
];
const light = new Set(["lavender", "cherry", "cassette", "coral", "mint", "cream", "garden"]);
const patterns = [
  "linear-gradient(transparent,transparent)",
  "radial-gradient(circle at 22% 14%,#fff4,transparent 46%)",
  "repeating-linear-gradient(135deg,transparent 0 9px,#fff1 10px 11px)",
  "radial-gradient(circle at 25% 25%,#fff2 1px,transparent 2px) 0 0 / 13px 13px",
];
export const themes = new Map(definitions.map(([id, label, start, end, surface, ink, accent, frame, radius], i) =>
  [id, { label, vars: { bg: `linear-gradient(145deg,${start},${end})`, surface, ink, accent, frame,
    radius: `${radius}px`, on: light.has(id) ? "#fff" : "#16131c", texture: patterns[i % patterns.length] } }]));
export async function loadThemes() {
  const categories = new Map();
  const response = await fetch(new URL("./themes.json", import.meta.url));
  if (!response.ok) throw new Error("테마 목록을 불러올 수 없습니다.");
  const catalog = await response.json();
  for (const { id, categoryId, categoryName, name, background, baseColor, textColor, accentColor } of catalog.themes) {
    const validColor = value => /^#[0-9a-f]{6}$/i.test(value);
    if (themes.has(id) || !id || !categoryId || !categoryName || !name ||
      !/^backgrounds\/[\w-]+\.(webp|svg|png|jpe?g|avif)$/i.test(background) ||
      ![baseColor, textColor, accentColor].every(validColor)) continue;
    const image = new URL(background, import.meta.url).href;
    const dark = /^#[0-7]/i.test(baseColor);
    themes.set(id, { label: name, categoryId, image, vars: {
      bg: baseColor, texture: `linear-gradient(${baseColor}b8,${baseColor}ed)`,
      image: `url("${image}")`, surface: baseColor, ink: textColor,
      accent: accentColor, frame: accentColor, radius: "16px", on: dark ? "#15131a" : "#fff",
    } });
    if (!categories.has(categoryId)) categories.set(categoryId, { name: categoryName, ids: [] });
    categories.get(categoryId).ids.push(id);
  }
  for (const category of globalThis.nfcStudioThemeData) {
    for (const design of category.designs) {
      const existing = themes.get(design.id);
      if (existing) {
        existing.appearance = design.appearance;
        continue;
      }
      const { baseColor, textColor, accentColor } = design;
      themes.set(design.id, { label: design.name, categoryId: category.id, appearance: design.appearance, vars: {
        bg: baseColor, texture: "var(--studio-pattern, linear-gradient(transparent,transparent))",
        surface: baseColor, ink: textColor, accent: accentColor, frame: accentColor, radius: "16px", on: baseColor,
      } });
      if (design.archived) continue;
      if (!categories.has(category.id)) categories.set(category.id, { name: category.name, ids: [] });
      categories.get(category.id).ids.push(design.id);
    }
  }
  return categories;
}
export function applyTheme(element, id) {
  const theme = themes.get(id) ?? themes.get("dark");
  element.style.setProperty("--image", "none");
  element.classList.toggle("image-theme", Boolean(theme.image));
  for (const [name, value] of Object.entries(theme.vars)) element.style.setProperty("--" + name, value);
  element.dataset.theme = themes.has(id) ? id : "dark";
  for (const key of ["pattern", "frame", "font", "player", "layout"]) {
    const value = theme.appearance?.[key];
    if (value) element.dataset[key] = value;
    else delete element.dataset[key];
  }
}
const clock = seconds => Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "0:00";
const ICONS = {
  prevPhoto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  nextPhoto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  autoSlide: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M9 12h6"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>',
  prevTrack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6v12" stroke-width="2.2"/><path d="M18 6.5L9.5 12 18 17.5V6.5z" fill="currentColor" stroke="none"/></svg>',
  nextTrack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6v12" stroke-width="2.2"/><path d="M6 6.5L14.5 12 6 17.5V6.5z" fill="currentColor" stroke="none"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5.5" width="4" height="13" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5.5" width="4" height="13" rx="1.2" fill="currentColor" stroke="none"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

export function mountPlayer(root) {
  root.className = "player";
  root.innerHTML = `<h1></h1><p class="album-note" hidden></p>
    <div class="frame"><span class="placeholder" aria-hidden="true">♫</span><img draggable="false" hidden></div>
    <div class="photo-controls">
      <div class="photo-nav">
        <button type="button" class="photo-prev" aria-label="이전 사진">${ICONS.prevPhoto}</button>
        <span class="photo-counter">사진 없음</span>
        <button type="button" class="photo-next" aria-label="다음 사진">${ICONS.nextPhoto}</button>
      </div>
      <div class="photo-tools">
        <button type="button" class="photo-auto" aria-pressed="false" title="사진 자동 전환">${ICONS.autoSlide}<span>자동 전환</span></button>
        <button type="button" class="photo-fullscreen" aria-label="사진 전체 화면" title="사진 전체 화면">${ICONS.fullscreen}</button>
      </div>
    </div>
    <div class="audio-deck">
      <div class="now-playing">
        <div class="now-playing-left">
          <span class="lp-disc" aria-hidden="true"></span>
          <div class="now-meta"><span class="now-label">현재 곡</span><h2></h2></div>
        </div>
        <div class="play-modes">
          <button type="button" class="repeat-btn" aria-pressed="false" title="반복 재생 전환">${ICONS.repeat}<span>전체</span></button>
          <div class="shuffle-toggle" role="group" aria-label="재생 순서">
            <button type="button" class="mode-seq" aria-pressed="true">순서</button>
            <button type="button" class="mode-rnd" aria-pressed="false">랜덤</button>
          </div>
        </div>
      </div>
      <input class="seek" aria-label="재생 위치" type="range" min="0" max="1" step=".1" value="0" disabled>
      <div class="time"><span>0:00</span><span>0:00</span></div>
      <div class="transport">
        <button type="button" class="t-prev" aria-label="이전 곡">${ICONS.prevTrack}</button>
        <button type="button" class="t-toggle accent" aria-label="재생">${ICONS.play}</button>
        <button type="button" class="t-next" aria-label="다음 곡">${ICONS.nextTrack}</button>
      </div>
      <p class="track-status" role="status" hidden></p><p class="player-error" role="status" hidden></p>
      <div class="playlist-head"><strong>플레이리스트</strong><span class="playlist-hint" hidden>스크롤해서 더 보기</span></div>
      <ol class="playlist"></ol>
    </div>
    <div class="brand-watermark" aria-label="라포에버(RaForever)"><span>라포에버</span>(RaForever)</div>
    <audio preload="metadata"></audio>
    <dialog class="photo-lightbox" aria-label="사진 전체 화면">
      <div class="lb-bar">
        <span class="lb-counter"></span>
        <div class="lb-actions">
          <button type="button" class="lb-auto" aria-pressed="false">${ICONS.autoSlide}<span>자동 전환</span></button>
          <button type="button" class="lb-close" aria-label="전체 화면 닫기">${ICONS.close}</button>
        </div>
      </div>
      <div class="lb-stage">
        <button type="button" class="lb-prev" aria-label="이전 사진">${ICONS.prevPhoto}</button>
        <img class="lb-img" alt="" draggable="false">
        <button type="button" class="lb-next" aria-label="다음 사진">${ICONS.nextPhoto}</button>
      </div>
    </dialog>`;

  const find = s => root.querySelector(s);
  const previous = find(".t-prev"), toggle = find(".t-toggle"), next = find(".t-next");
  const backPhoto = find(".photo-prev"), forwardPhoto = find(".photo-next");
  const autoBtn = find(".photo-auto"), fsBtn = find(".photo-fullscreen");
  const repeatBtn = find(".repeat-btn"), seqBtn = find(".mode-seq"), rndBtn = find(".mode-rnd");
  const [elapsed, duration] = root.querySelectorAll(".time span");
  const audio = find("audio"), img = find(".frame img"), seek = find(".seek"), error = find(".player-error");
  const frameEl = find(".frame"), trackStatus = find(".track-status"), playlistHint = find(".playlist-hint");
  const lightbox = find(".photo-lightbox"), lbImg = find(".lb-img"), lbCounter = find(".lb-counter");
  const lbStage = find(".lb-stage");
  const lbPrev = find(".lb-prev"), lbNext = find(".lb-next"), lbAuto = find(".lb-auto"), lbClose = find(".lb-close");

  let album = { tracks: [], photos: [] }, track = 0, photo = 0, trackSrc, photoSrc;
  let repeatOne = false, shuffle = false, shuffleHistory = [];
  let autoSlide = true, slideTimer = null, slideGen = 0, prefetchGen = 0;
  const photoCache = new Map();
  const photoInflight = new Map();
  const photoControllers = new Set();
  const trackCache = new Map();
  let trackRequest;
  let trackLoad;

  function clearMediaCaches() {
    prefetchGen += 1;
    for (const c of photoControllers) c.abort();
    photoControllers.clear();
    photoInflight.clear();
    trackRequest?.abort();
    trackRequest = undefined;
    for (const url of photoCache.values()) URL.revokeObjectURL(url);
    photoCache.clear();
    for (const url of trackCache.values()) URL.revokeObjectURL(url);
    trackCache.clear();
  }

  function ensurePhotoLoaded(item) {
    if (!item) return Promise.resolve(null);
    if (!item.load) return Promise.resolve(item.src);
    const cached = photoCache.get(item.src);
    if (cached) return Promise.resolve(cached);
    const existing = photoInflight.get(item.src);
    if (existing) return existing;
    const controller = new AbortController();
    photoControllers.add(controller);
    const task = item.load(controller.signal).then(blob => {
      if (controller.signal.aborted || !blob) return null;
      const url = URL.createObjectURL(blob);
      photoCache.set(item.src, url);
      const warm = new Image();
      warm.src = url;
      return (warm.decode ? warm.decode().catch(() => {}) : Promise.resolve()).then(() => url);
    }).finally(() => {
      photoControllers.delete(controller);
      photoInflight.delete(item.src);
    });
    photoInflight.set(item.src, task);
    return task;
  }

  async function prefetchNearbyPhotos() {
    const total = album.photos.length;
    if (total < 2) return;
    const gen = ++prefetchGen;
    const offsets = [1, 2, -1];
    const seen = new Set([photo]);
    for (const offset of offsets) {
      if (gen !== prefetchGen) return;
      const idx = (photo + offset + total) % total;
      if (seen.has(idx)) continue;
      seen.add(idx);
      const item = album.photos[idx];
      if (!item?.load || photoCache.has(item.src)) continue;
      try { await ensurePhotoLoaded(item); } catch { /* ignore prefetch failure */ }
    }
  }

  function showTrackStatus(message) {
    trackStatus.textContent = message;
    trackStatus.hidden = !message;
  }
  function notice(message) { error.textContent = message; error.hidden = !message; }

  function stopAutoSlide() {
    slideGen += 1;
    if (slideTimer) { clearTimeout(slideTimer); slideTimer = null; }
  }
  function syncAutoButtons() {
    const canAuto = album.photos.length >= 2;
    const active = autoSlide && canAuto;
    if (!active) stopAutoSlide();
    else if (!slideTimer) restartAutoSlide();
    autoBtn.disabled = lbAuto.disabled = !canAuto;
    autoBtn.setAttribute("aria-pressed", String(active));
    lbAuto.setAttribute("aria-pressed", String(active));
    autoBtn.classList.toggle("is-on", active);
    lbAuto.classList.toggle("is-on", active);
  }
  function restartAutoSlide() {
    stopAutoSlide();
    if (!autoSlide || album.photos.length < 2) return;
    const gen = slideGen;
    slideTimer = setTimeout(async () => {
      slideTimer = null;
      if (gen !== slideGen || !autoSlide || album.photos.length < 2) return;
      if (document.hidden) { restartAutoSlide(); return; }
      const nextIndex = (photo + 1) % album.photos.length;
      const nextItem = album.photos[nextIndex];
      if (nextItem?.load && !photoCache.has(nextItem.src)) {
        try { await ensurePhotoLoaded(nextItem); } catch { /* move on */ }
      }
      if (gen !== slideGen || !autoSlide || album.photos.length < 2) return;
      movePhoto(1, false);
      restartAutoSlide();
    }, 4500);
  }
  function toggleAutoSlide() {
    if (album.photos.length < 2) return;
    autoSlide = !autoSlide;
    syncAutoButtons();
    if (autoSlide) restartAutoSlide();
    else stopAutoSlide();
  }

  function syncLightbox() {
    if (!lightbox.open) return;
    if (!album.photos.length) {
      lightbox.close();
      return;
    }
    lbCounter.textContent = `${photo + 1} / ${album.photos.length}`;
    lbPrev.disabled = lbNext.disabled = album.photos.length < 2;
    const ready = Boolean(album.photos[photo]) && !img.hidden && Boolean(img.getAttribute("src"));
    if (ready) {
      if (lbImg.src !== img.src) lbImg.src = img.src;
      lbImg.alt = img.alt;
    }
  }

  async function play() {
    const selected = trackSrc, pending = trackLoad;
    if (pending && !await pending) return;
    if (trackSrc !== selected || !audio.hasAttribute("src")) return;
    try { await audio.play(); }
    catch (e) { if (trackSrc === selected && e.name !== "AbortError") notice("음악을 재생할 수 없습니다. 파일 형식 또는 공유 상태를 확인하세요."); }
  }

  function applyPhotoUrl(url, index) {
    if (img.getAttribute("src") !== url) img.src = url;
    img.alt = `앨범 사진 ${index + 1}`;
    img.hidden = false;
    frameEl.classList.remove("is-loading");
    find(".placeholder").hidden = true;
    fsBtn.disabled = false;
    syncLightbox();
    void prefetchNearbyPhotos();
  }

  function showPhoto() {
    const item = album.photos[photo];
    const indicator = find(".photo-counter");
    const targetSrc = item?.src;
    if (!item) {
      photoSrc = undefined;
      img.hidden = true;
      img.removeAttribute("src");
      frameEl.classList.remove("is-loading");
      find(".placeholder").hidden = false;
    } else if (!item.load || photoSrc !== targetSrc || img.hidden) {
      photoSrc = targetSrc;
      img.onerror = () => {
        img.hidden = true;
        frameEl.classList.remove("is-loading");
        find(".placeholder").hidden = false;
        fsBtn.disabled = true;
        syncLightbox();
      };
      const cached = item.load ? photoCache.get(targetSrc) : targetSrc;
      if (cached) {
        applyPhotoUrl(cached, photo);
      } else {
        const hasVisible = !img.hidden && Boolean(img.getAttribute("src"));
        if (!hasVisible) {
          img.hidden = true;
          find(".placeholder").hidden = true;
          frameEl.classList.add("is-loading");
        }
        const expectedIndex = photo;
        ensurePhotoLoaded(item).then(url => {
          if (!url || photoSrc !== targetSrc) return;
          applyPhotoUrl(url, expectedIndex);
        }).catch(() => {
          if (photoSrc !== targetSrc) return;
          frameEl.classList.remove("is-loading");
          if (!img.getAttribute("src")) find(".placeholder").hidden = false;
          syncLightbox();
        });
      }
    }
    backPhoto.disabled = forwardPhoto.disabled = album.photos.length < 2;
    fsBtn.disabled = !item || img.hidden;
    indicator.textContent = item ? `${photo + 1} / ${album.photos.length}` : "사진 없음";
    syncAutoButtons();
    syncLightbox();
  }

  function showTrack() {
    const song = album.tracks[track];
    find("h2").textContent = song?.title || (song ? "제목 없는 곡" : "등록된 음악이 없습니다");
    if (song?.src !== trackSrc) {
      notice("");
      showTrackStatus("");
      trackRequest?.abort();
      trackRequest = undefined;
      trackLoad = undefined;
      trackSrc = song?.src;
      const cached = song?.load ? trackCache.get(song.src) : undefined;
      if (song && !song.load) {
        audio.src = song.src;
      } else if (cached) {
        audio.src = cached;
      } else {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      if (song?.load && !cached) {
        toggle.disabled = true;
        showTrackStatus("음원 불러오는 중");
        const controller = new AbortController();
        trackRequest = controller;
        trackLoad = song.load(controller.signal, percent => {
          if (trackRequest === controller) showTrackStatus(`음원 불러오는 중 · ${percent}%`);
        }).then(blob => {
          if (trackRequest !== controller || !blob) return false;
          const url = URL.createObjectURL(blob);
          trackCache.set(song.src, url);
          audio.src = url;
          trackLoad = undefined;
          toggle.disabled = false;
          showTrackStatus("재생 준비 완료");
          return true;
        }).catch(err => {
          if (trackRequest === controller && trackSrc === song.src) {
            showTrackStatus("");
            notice(err.message);
          }
          return false;
        });
      }
      seek.disabled = true;
      seek.value = 0;
      seek.style.setProperty("--played", "0%");
      elapsed.textContent = duration.textContent = "0:00";
    }
    toggle.disabled = !song || Boolean(trackLoad);
    previous.disabled = next.disabled = album.tracks.length < 2;
    playlistHint.hidden = album.tracks.length <= 4;
    find(".playlist").replaceChildren(...album.tracks.map((s, index) => {
      const li = document.createElement("li"), button = document.createElement("button");
      button.type = "button";
      const num = document.createElement("span");
      num.className = "track-num";
      num.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "track-title";
      name.textContent = s.title || "제목 없는 곡";
      button.append(num, name);
      if (index === track) button.setAttribute("aria-current", "true");
      button.onclick = () => selectTrack(index, true);
      li.append(button);
      return li;
    }));
  }

  function pickRandomTrack() {
    if (album.tracks.length < 2) return track;
    const candidates = album.tracks.map((_, i) => i).filter(i => i !== track);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function selectTrack(index, autoplay, recordHistory = true) {
    if (!album.tracks.length) return;
    if (recordHistory && index !== track) shuffleHistory.push(track);
    if (shuffleHistory.length > 30) shuffleHistory.shift();
    track = (index + album.tracks.length) % album.tracks.length;
    showTrack();
    if (autoplay) void play();
  }

  function stepTrack(delta, autoplay) {
    if (album.tracks.length < 2) return;
    if (shuffle) {
      if (delta < 0 && shuffleHistory.length) {
        const prevIdx = shuffleHistory.pop();
        selectTrack(prevIdx, autoplay, false);
      } else {
        selectTrack(pickRandomTrack(), autoplay, true);
      }
    } else {
      selectTrack(track + delta, autoplay, true);
    }
  }

  function movePhoto(step, userAction = true) {
    if (album.photos.length < 2) return;
    photo = (photo + step + album.photos.length) % album.photos.length;
    showPhoto();
    if (userAction && autoSlide) restartAutoSlide();
  }

  function bindSwipe(target, allowMouse = false) {
    let startX = 0, startY = 0, tracking = false, viaTouch = false;
    target.addEventListener("touchstart", e => {
      if (e.touches.length !== 1 || e.target.closest("button")) return;
      viaTouch = true;
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    target.addEventListener("touchend", e => {
      if (!tracking || !viaTouch || !e.changedTouches.length) return;
      tracking = false;
      viaTouch = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) movePhoto(dx < 0 ? 1 : -1);
    }, { passive: true });
    target.addEventListener("touchcancel", () => { tracking = false; viaTouch = false; }, { passive: true });

    target.addEventListener("pointerdown", e => {
      if (viaTouch || e.pointerType === "touch" || e.target.closest("button")) return;
      if (e.pointerType === "mouse" && !allowMouse) return;
      startX = e.clientX; startY = e.clientY; tracking = true;
    });
    target.addEventListener("pointerup", e => {
      if (!tracking || viaTouch || e.pointerType === "touch") return;
      tracking = false;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) movePhoto(dx < 0 ? 1 : -1);
    });
    target.addEventListener("pointercancel", () => { tracking = false; });
  }
  bindSwipe(frameEl, false);
  bindSwipe(lbStage, true);

  backPhoto.onclick = () => movePhoto(-1);
  forwardPhoto.onclick = () => movePhoto(1);
  lbPrev.onclick = e => { e.stopPropagation(); movePhoto(-1); };
  lbNext.onclick = e => { e.stopPropagation(); movePhoto(1); };
  autoBtn.onclick = toggleAutoSlide;
  lbAuto.onclick = toggleAutoSlide;

  const onLightboxKey = e => {
    if (!lightbox.open) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); movePhoto(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); movePhoto(1); }
  };
  function openLightbox() {
    if (!album.photos[photo] || img.hidden || !img.getAttribute("src")) return;
    if (!lightbox.open) {
      lightbox.showModal();
      document.addEventListener("keydown", onLightboxKey);
    }
    syncLightbox();
  }
  fsBtn.onclick = openLightbox;
  img.onclick = openLightbox;
  lbClose.onclick = () => lightbox.close();
  lightbox.addEventListener("close", () => document.removeEventListener("keydown", onLightboxKey));
  lightbox.addEventListener("click", e => { if (e.target === lightbox) lightbox.close(); });

  repeatBtn.onclick = () => {
    repeatOne = !repeatOne;
    repeatBtn.querySelector("span").textContent = repeatOne ? "1곡" : "전체";
    repeatBtn.setAttribute("aria-pressed", String(repeatOne));
    repeatBtn.classList.toggle("is-on", repeatOne);
  };
  function setShuffle(on) {
    shuffle = on;
    seqBtn.setAttribute("aria-pressed", String(!on));
    rndBtn.setAttribute("aria-pressed", String(on));
    seqBtn.classList.toggle("is-on", !on);
    rndBtn.classList.toggle("is-on", on);
  }
  setShuffle(false);
  seqBtn.onclick = () => setShuffle(false);
  rndBtn.onclick = () => setShuffle(true);

  previous.onclick = () => stepTrack(-1, !audio.paused);
  next.onclick = () => stepTrack(1, !audio.paused);
  toggle.onclick = () => audio.paused ? void play() : audio.pause();

  for (const event of ["play", "pause", "ended", "emptied"]) {
    audio.addEventListener(event, () => {
      const playing = !audio.paused && !audio.ended;
      root.classList.toggle("is-playing", playing);
      toggle.innerHTML = playing ? ICONS.pause : ICONS.play;
      toggle.setAttribute("aria-label", playing ? "일시정지" : "재생");
    });
  }

  audio.onended = () => {
    if (!album.tracks.length) return;
    if (repeatOne || album.tracks.length === 1) {
      audio.currentTime = 0;
      void play();
      return;
    }
    if (shuffle) {
      selectTrack(pickRandomTrack(), true, true);
    } else {
      selectTrack(track + 1, true, true);
    }
  };
  audio.onerror = () => { if (audio.hasAttribute("src")) notice("음악을 불러올 수 없습니다. 파일 형식 또는 공유 상태를 확인하세요."); };

  const syncTime = () => {
    seek.disabled = !Number.isFinite(audio.duration) || audio.duration <= 0;
    seek.max = seek.disabled ? 1 : audio.duration;
    seek.value = audio.currentTime || 0;
    seek.style.setProperty("--played", `${seek.disabled ? 0 : Math.min(100, (audio.currentTime || 0) / audio.duration * 100)}%`);
    elapsed.textContent = clock(audio.currentTime); duration.textContent = clock(audio.duration);
  };
  audio.ontimeupdate = audio.ondurationchange = syncTime;
  seek.oninput = () => { if (!seek.disabled) audio.currentTime = Number(seek.value); };

  return (nextAlbum, prioritizeTrack = false) => {
    if (!nextAlbum.tracks.length && !nextAlbum.photos.length) {
      stopAutoSlide();
      clearMediaCaches();
      if (lightbox.open) lightbox.close();
    } else {
      const nextPhotoKeys = new Set(nextAlbum.photos.map(item => item.src));
      for (const [key, url] of photoCache.entries()) {
        if (!nextPhotoKeys.has(key)) { URL.revokeObjectURL(url); photoCache.delete(key); }
      }
      const nextTrackKeys = new Set(nextAlbum.tracks.map(item => item.src));
      for (const [key, url] of trackCache.entries()) {
        if (!nextTrackKeys.has(key)) { URL.revokeObjectURL(url); trackCache.delete(key); }
      }
    }
    track = Math.max(0, nextAlbum.tracks.findIndex(song => song.src === trackSrc));
    photo = Math.max(0, nextAlbum.photos.findIndex(item => item.src === photoSrc));
    album = nextAlbum;
    shuffleHistory = [];
    find("h1").textContent = album.title || "나의 음악 앨범";
    const note = find(".album-note");
    note.textContent = album.note || "";
    note.hidden = !note.textContent;
    applyTheme(root, album.theme);
    showTrack();
    if (prioritizeTrack && trackLoad) {
      backPhoto.disabled = forwardPhoto.disabled = true;
      return trackLoad.then(showPhoto);
    }
    showPhoto();
  };
}
