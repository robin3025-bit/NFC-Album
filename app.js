import { applyTheme, loadThemes, mountPlayer, themes } from "./player.js?v=brand2";
import * as drive from "./drive.js?v=cache1";
import { coordinateAlbumTabs } from "./tab-control.js?v=brand3";

const get = id => document.getElementById(id);
const status = message => { get("status").textContent = message; };
const updatePlayer = mountPlayer(get("player"));
const query = new URLSearchParams(location.search);
const themeCatalog = loadThemes().catch(() => new Map());
const preview = get("preview");
preview.hidden = false;


async function withEditorSources(album) {
  const tracks = album.tracks.map(item => ({
    ...item, src: drive.mediaUrl(item, true).href, load: signal => drive.loadEditorMediaBlob(item, signal),
  }));
  const photos = await Promise.all(album.photos.map(async item => {
    try { return { ...item, src: await drive.loadEditorMedia(item) }; }
    catch (error) { return { ...item, mediaError: error.message }; }
  }));
  return { ...album, tracks, photos };
}
if (query.has("album")) {
  document.body.classList.add("viewer");
  get("header").hidden = true;
  const file = { id: query.get("album"), resourceKey: query.get("rk") };
  coordinateAlbumTabs(file.id);
  preview.hidden = true;
  async function openViewer() {
    status("앨범을 불러오는 중입니다.");
    try {
      const album = await drive.loadAlbum(file);
      const inline = item => ({ ...item, src: item.id, load: (signal, progress) => drive.loadViewerMedia(item, signal, progress) });
      const ready = updatePlayer({ ...album, theme: "dark", tracks: album.tracks.map(inline), photos: album.photos.map(inline) }, true);
      void Promise.all([themeCatalog, ready]).then(() => applyTheme(get("player"), album.theme));
      for (const item of album.legacyVideos ?? []) {
        const video = document.createElement("video");
        video.className = "legacy-video"; video.controls = true; video.preload = "none";
        video.src = drive.mediaUrl(item).href;
        video.setAttribute("aria-label", item.name || "기존 앨범 영상");
        get("player").append(video);
      }
      preview.hidden = false;
      document.title = album.title + " · 나만의 음악 앨범";
      status("");
    } catch (error) {
      preview.hidden = true;
      status(error.message);
    }
  }
  void openViewer();
} else {
  const gis = document.createElement("script");
  gis.src = "https://accounts.google.com/gsi/client";
  gis.async = true;
  document.head.append(gis);
  setupEditor(await themeCatalog);
}

function setupEditor(categories) {
  const defaultTheme = categories.values().next().value?.ids[0] ?? "dark";
  const blank = () => ({ title: "", theme: defaultTheme, tracks: [], photos: [] });
  const form = get("editor");
  const saved = get("saved"), save = get("save"), login = get("login"), link = get("link");
  let album = blank(), identity = {}, known = new Map(), dirty = false, busy = false;
  form.hidden = false;
  get("editor-nav").hidden = false;
  function showScreen(manage) {
    get("album-manager").hidden = !manage;
    form.hidden = manage;
    preview.hidden = manage;
    get("nav-create").toggleAttribute("aria-current", !manage);
    get("nav-manage").toggleAttribute("aria-current", manage);
    get("layout").classList.toggle("managing", manage);
  }
  get("nav-create").onclick = () => showScreen(false);
  get("nav-manage").onclick = () => showScreen(true);

  function showLink() {
    link.value = identity.id ? drive.albumLink(identity) : "";
    get("link-row").hidden = !link.value;
  }
  function renderPreview() {
    updatePlayer(album);
    renderThemePicker();
  }
  function syncSaveUI() {
    const existing = Boolean(identity.id);
    save.textContent = existing ? "수정 내용 저장" : "저장 및 감상 페이지 생성";
    get("existing-share").hidden = !existing;
    get("existing-share").textContent = identity.publicLink
      ? "기존 링크 공유 설정을 유지합니다."
      : "현재 링크 공개가 꺼져 있습니다. 기존 공유 설정을 유지합니다.";
    const addsFiles = [...album.tracks, ...album.photos].some(item => item.file && !item.shared);
    get("share-label").hidden = existing && (!identity.publicLink || !addsFiles);
    get("share-text").textContent = existing
      ? "이 앨범에 새로 추가한 파일을 링크로 감상할 수 있도록 공유합니다."
      : "이 앨범의 제목, 사진, 음악을 링크가 있는 누구나 볼 수 있도록 공유합니다.";
  }
  function changed() { dirty = true; renderPreview(); syncSaveUI(); }
  function release(item) { if (item.src?.startsWith("blob:")) URL.revokeObjectURL(item.src); }
  function reset(next, file = {}) {
    const old = album;
    album = next; identity = file; dirty = false;
    get("editor-heading").textContent = identity.id ? "앨범 수정" : "새 앨범 만들기";
    get("title").value = album.title;
    get("share").checked = false;
    syncSaveUI();
    renderFiles("tracks");
    renderFiles("photos");
    renderPreview();
    showLink();
    [...old.tracks, ...old.photos].forEach(release);
  }
  function renderFiles(kind) {
    const tracks = kind === "tracks";
    const list = get(tracks ? "track-list" : "photo-list");
    const items = album[kind];
    list.replaceChildren(...items.map((item, index) => {
      const row = document.createElement("li"), controls = document.createElement("div");
      controls.className = "file-controls";
      if (tracks) {
        const title = document.createElement("input");
        title.value = item.title ?? ""; title.maxLength = 120;
        title.setAttribute("aria-label", `${index + 1}번 곡 제목`);
        title.oninput = () => { item.title = title.value; changed(); };
        row.append(title);
      } else {
        const img = document.createElement("img"), name = document.createElement("span");
        img.className = "mini"; img.alt = ""; if (item.src) img.src = item.src;
        if (item.mediaError) img.title = item.mediaError;
        name.className = "filename"; name.textContent = item.file?.name ?? `사진 ${index + 1}`;
        row.append(img, name);
      }
      if (!tracks) {
        const representative = document.createElement("button");
        representative.type = "button";
        representative.textContent = index === 0 ? "대표 사진" : "대표로 지정";
        representative.disabled = index === 0;
        representative.onclick = () => {
          items.unshift(items.splice(index, 1)[0]);
          renderFiles(kind);
          changed();
        };
        controls.append(representative);
      }
      const replace = document.createElement("label");
      replace.className = "replace-file";
      replace.textContent = "교체";
      const replacement = document.createElement("input");
      replacement.type = "file";
      replacement.accept = tracks ? "audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac" : "image/*";
      replacement.setAttribute("aria-label", (index + 1) + "번 " + (tracks ? "곡" : "사진") + " 교체");
      replacement.onchange = () => {
        const file = replacement.files[0];
        const prefix = tracks ? "audio/" : "image/";
        const compatible = file && (file.type.startsWith(prefix) || (tracks && /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name)));
        const total = [...album.tracks, ...album.photos].reduce((sum, entry) => sum + (entry === item ? 0 : entry.file?.size ?? 0), 0);
        if (!compatible || !file.size || file.size > 20 * 1024 * 1024 || total + file.size > 50 * 1024 * 1024) {
          status("파일 형식과 용량을 확인하세요.");
          return;
        }
        const next = { file, src: URL.createObjectURL(file), ...(tracks ? { title: file.name.replace(/\.[^.]+$/, "").slice(0, 120) } : {}) };
        items[index] = next;
        renderFiles(kind);
        changed();
        release(item);
      };
      replace.append(replacement);
      controls.append(replace);
      for (const [text, label, delta] of [["↑", "위로", -1], ["↓", "아래로", 1], ["삭제", "삭제", 0]]) {
        const button = document.createElement("button");
        button.type = "button"; button.textContent = text;
        button.setAttribute("aria-label", `${index + 1}번 ${tracks ? "곡" : "사진"} ${label}`);
        button.disabled = delta !== 0 && (index + delta < 0 || index + delta >= items.length);
        button.onclick = () => {
          const [selected] = items.splice(index, 1);
          if (delta) items.splice(index + delta, 0, selected);
          renderFiles(kind);
          changed();
          if (!delta) release(selected);
        };
        controls.append(button);
      }
      row.append(controls);
      return row;
    }));
  }
  for (const [kind, prefix] of [["tracks", "audio"], ["photos", "image"]]) {
    const input = get(kind);
    const addFiles = files => {
      const limit = 1024 * 1024;
      let total = [...album.tracks, ...album.photos].reduce((sum, item) => sum + (item.file?.size ?? 0), 0);
      const accepted = [...files].filter(file => {
        const supported = file.type.startsWith(prefix + "/") ||
          (kind === "tracks" && /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(file.name));
        if (!supported || !file.size || file.size > 20 * limit || total + file.size > 50 * limit) return false;
        total += file.size;
        return true;
      });
      album[kind].push(...accepted.map(file => ({
        file, title: file.name.replace(/\.[^.]+$/, "").slice(0, 120), src: URL.createObjectURL(file),
      })));
      status(accepted.length < files.length ? "지원 형식 또는 용량 기준에 맞지 않는 파일을 건너뛰었습니다." : "");
      renderFiles(kind);
      changed();
    };
    input.onchange = () => { addFiles([...input.files]); input.value = ""; };
    const dropZone = input.closest("section");
    dropZone.addEventListener("dragover", event => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); });
    dropZone.addEventListener("drop", event => { event.preventDefault(); addFiles([...event.dataTransfer.files]); });
  }
  const category = get("theme-category"), slide = get("theme-slide"), image = get("theme-image");
  const previousTheme = get("theme-prev"), nextTheme = get("theme-next");
  const currentThemeOption = new Option("현재 테마", "");
  currentThemeOption.disabled = true;
  category.append(currentThemeOption);
  for (const [id, { name }] of categories) category.append(new Option(name, id));
  category.disabled = !categories.size;
  get("theme-error").hidden = !!categories.size;

  function renderThemePicker() {
    const theme = themes.get(album.theme) ?? themes.get("dark");
    const ids = categories.get(theme.categoryId)?.ids ?? [];
    const index = ids.indexOf(album.theme);
    currentThemeOption.textContent = `현재 테마 · ${theme.label}`;
    currentThemeOption.hidden = index >= 0;
    category.value = theme.categoryId ?? "";
    applyTheme(get("theme-art"), album.theme);
    image.hidden = !theme.image;
    if (theme.image) {
      if (image.src !== theme.image) image.src = theme.image;
    } else image.removeAttribute("src");
    get("theme-caption").textContent = index >= 0 ? `${theme.label} · ${index + 1} / ${ids.length}` : theme.label;
    previousTheme.disabled = nextTheme.disabled = ids.length < 2;
  }
  function selectTheme(id) {
    if (!id || id === album.theme) return;
    album.theme = id;
    dirty = true;
    applyTheme(get("player"), id);
    renderThemePicker();
  }
  function moveTheme(step) {
    const ids = categories.get(category.value)?.ids ?? [];
    if (ids.length < 2) return;
    const index = ids.indexOf(album.theme);
    selectTheme(ids[(index + step + ids.length) % ids.length]);
  }
  category.onchange = () => selectTheme(categories.get(category.value)?.ids[0]);
  previousTheme.onclick = () => moveTheme(-1);
  nextTheme.onclick = () => moveTheme(1);
  let start;
  slide.onpointerdown = event => {
    if (event.pointerType !== "touch" || !event.isPrimary || nextTheme.disabled) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    slide.setPointerCapture(event.pointerId);
  };
  slide.onpointercancel = event => { if (start?.id === event.pointerId) start = undefined; };
  slide.onpointerup = event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    start = undefined;
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.3) moveTheme(dx < 0 ? 1 : -1);
  };
  get("title").oninput = event => { album.title = event.target.value; changed(); };
  function controls(locked) {
    busy = locked;
    get("album-manager").inert = locked;
    form.inert = locked;
    login.disabled = locked || !drive.configured;
    save.disabled = locked || !drive.connected();
    saved.disabled = locked || !drive.connected() || !known.size;
    get("open").disabled = saved.disabled || !saved.value;
  }
  let listVersion = 0;
  let coverUrls = [];
  async function showCards(files) {
    const version = ++listVersion;
    coverUrls.forEach(url => URL.revokeObjectURL(url));
    coverUrls = [];
    const container = get("album-cards");
    container.replaceChildren();
    const search = get("album-search").value.trim().toLocaleLowerCase();
    const sort = get("album-sort").value;
    const ordered = [...files].sort((a, b) => sort === "title" ? a.name.localeCompare(b.name, "ko") :
      sort === "oldest" ? (a.modifiedTime || "").localeCompare(b.modifiedTime || "") : (b.modifiedTime || "").localeCompare(a.modifiedTime || ""));
    get("album-message").textContent = files.length ? "앨범을 선택하세요." : "저장된 앨범이 없습니다.";
    for (const file of ordered) {

      const card = document.createElement("article"), cover = document.createElement("div");
      card.className = "album-card";
      cover.className = "album-cover";
      const heading = document.createElement("h3"), info = document.createElement("p");
      heading.textContent = file.name.replace(/\.album\.json$/, "");
      info.textContent = "앨범 정보를 불러오는 중";
      const actions = document.createElement("div");
      actions.className = "album-actions";
      const edit = document.createElement("button");
      edit.type = "button"; edit.textContent = "수정";
      edit.onclick = () => { saved.value = file.id; controls(busy); get("open").click(); };
      const view = document.createElement("a");
      view.textContent = "감상"; view.href = drive.albumLink(file); view.target = "_blank"; view.rel = "noopener";
      const copy = document.createElement("button");
      copy.type = "button"; copy.textContent = "주소 복사";
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(drive.albumLink(file)); status("감상 링크를 복사했습니다."); }
        catch { status("감상 링크를 복사할 수 없습니다. 감상 링크를 길게 눌러 복사하세요."); }
      };
      actions.append(edit, view, copy);
      card.append(cover, heading, info, actions);
      container.append(card);
      try {
        const data = await drive.loadAlbum(file, true);
        if (version !== listVersion) return;
        heading.textContent = data.title || "제목 없는 앨범";
        file.albumTitle = data.title;
        card.hidden = Boolean(search && !heading.textContent.toLocaleLowerCase().includes(search));
        info.textContent = `음악 ${data.tracks.length}곡 · 사진 ${data.photos.length}장`;
        if (data.photos[0]) {
          const src = await drive.loadEditorMedia(data.photos[0]);
          if (version !== listVersion) { URL.revokeObjectURL(src); return; }
          coverUrls.push(src);
          const img = document.createElement("img"); img.src = src; img.alt = "";
          cover.replaceWith(img);
        }
      } catch {
        if (version !== listVersion) return;
        card.hidden = Boolean(search && !heading.textContent.toLocaleLowerCase().includes(search));
        info.textContent = "앨범 정보를 불러오지 못했습니다. 다시 연결해 주세요.";
      }
    }
  }
  async function refresh() {
    const files = await drive.listAlbums();
    known = new Map(files.map(file => [file.id, file]));
    get("nav-manage").textContent = `내 앨범 관리 (${files.length})`;
    const placeholder = new Option("저장한 앨범 선택", "");
    saved.replaceChildren(placeholder, ...files.map(file => new Option(file.name.replace(/\.album\.json$/, ""), file.id)));
    saved.value = known.has(identity.id) ? identity.id : "";
    void showCards(files);
  }
  get("album-search").oninput = () => { void showCards([...known.values()]); };
  get("album-sort").onchange = () => { void showCards([...known.values()]); };
  function canDiscard() { return !dirty || confirm("저장하지 않은 변경 내용을 버릴까요?"); }
  saved.onchange = () => controls(busy);
  get("new").onclick = () => { if (canDiscard()) { reset(blank()); saved.value = ""; controls(false); status(""); } };
  get("open").onclick = async () => {
    if (busy || !canDiscard()) return;
    const file = known.get(saved.value);
    if (!file) return;
    controls(true);
    try {
      const [data, publicLink] = await Promise.all([drive.loadAlbum(file, true), drive.hasLinkSharing(file)]);
      reset(await withEditorSources(data), { ...file, publicLink, folderId: file.parents?.[0] });
      showScreen(false);
      status("앨범을 열었습니다.");
    }
    catch (error) { status(error.message); }
    finally { controls(false); }
  };
  login.onclick = async () => {
    controls(true);
    try {
      const email = await drive.connect();
      login.textContent = "Google 계정 다시 연결";
      await refresh();
      status(email ? email + " 연결됨" : "Google 계정 연결됨");
    } catch (error) { status(error.message); }
    finally { controls(false); }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    if (!drive.connected()) { controls(false); status("Google 계정을 다시 연결하세요."); return; }
    const hasMedia = identity.id
      ? album.tracks.length || album.photos.length || album.legacyVideos?.length
      : album.tracks.length && album.photos.length;
    if (!album.title.trim() || !hasMedia) {
      status(identity.id ? "앨범 제목과 미디어를 추가하세요." : "앨범 제목과 음악 및 사진을 각각 추가하세요.");
      return;
    }
    controls(true);
    try {
      await drive.saveAlbum({ ...album, title: album.title.trim() }, identity, status, get("share").checked);
      dirty = false;
      get("editor-heading").textContent = "앨범 수정";
      get("share").checked = false;
      syncSaveUI();
      showLink();
      status("Google Drive에 저장했습니다. 감상 주소를 확인하세요.");
      try { await refresh(); }
      catch { status("앨범을 저장했습니다. 앨범 목록은 다시 연결하면 갱신됩니다."); }
    } catch (error) { status(error.message); }
    finally { controls(false); }
  };
  get("copy").onclick = async () => {
    try { await navigator.clipboard.writeText(link.value); status("감상 링크를 복사했습니다."); }
    catch { link.select(); status("선택한 감상 링크를 복사하세요."); }
  };
  window.addEventListener("beforeunload", event => { if (dirty) { event.preventDefault(); event.returnValue = ""; } });
  renderPreview();
  controls(false);
  if (!drive.configured) get("login").textContent = "Google 연결 설정 필요";
}
