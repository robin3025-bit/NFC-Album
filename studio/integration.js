import * as drive from '../drive.js?v=cache1';
import { loadThemes, mountPlayer } from '../player.js?v=brand2';
import { renderQrCardCanvas } from './qr.js';

const login = $('#drive-login');
const status = $('#drive-status');
const themeReady = loadThemes();
const files = new Map();
const identities = new WeakMap();
let busy = false;
let activePreview;

function clearStatus() {
  delete status.dataset.albumId;
  status.replaceChildren();
  status.hidden = true;
}

function addStatusClose() {
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'status-close-btn';
  close.setAttribute('aria-label', '알림 닫기');
  close.textContent = '×';
  close.onclick = clearStatus;
  status.append(close);
}

function message(text) {
  delete status.dataset.albumId;
  status.replaceChildren(document.createTextNode(text));
  status.hidden = false;
}

function viewerLink(file) {
  const url = new URL('../', location.href);
  url.search = new URL(drive.albumLink(file)).search;
  return url.href;
}

async function refresh() {
  const found = await drive.listAlbums();
  const summaries = await Promise.all(found.map(async file => {
    const [album, sharing] = await Promise.allSettled([drive.loadAlbum(file, true), drive.hasLinkSharing(file)]);
    const data = album.status === 'fulfilled' ? album.value : {};
    return { id: file.id, title: data.title || file.name.replace(/\.album\.json$/, ''), themeId: data.theme,
      photos: data.photos || [], tracks: data.tracks || [], private: sharing.status === 'fulfilled' && !sharing.value,
      link: viewerLink(file) };
  }));
  files.clear();
  for (const file of found) files.set(file.id, file);
  albums = summaries;
  updateAlbumMenu();
}

async function run(task) {
  if (busy) return;
  busy = true;
  login.disabled = true;
  $('.header-actions').inert = true;
  sc.inert = $('footer').inert = true;
  try { await task(); }
  catch (error) { message(error.message); }
  finally {
    busy = false;
    login.disabled = !drive.configured;
    $('.header-actions').inert = $('footer').inert = false;
    updateDraftControls();
  }
}

async function open(id) {
  const file = files.get(id);
  if (!file) throw new Error('앨범 목록을 다시 불러와 주세요.');
  message('앨범을 불러오는 중입니다.');
  const [data, publicLink] = await Promise.all([drive.loadAlbum(file, true), drive.hasLinkSharing(file)]);
  const photos = await Promise.all(data.photos.map(async item => ({
    id: item.id, drive: item, src: await drive.loadEditorMedia(item).catch(() => ''),
  })));
  const tracks = data.tracks.map(item => ({ id: item.id, drive: item, src: item.id, name: item.title || item.name || '음악' }));
  const album = restoreAlbumTheme({ id, title: data.title, note: data.note || '', themeId: data.theme,
    photos, tracks, private: !publicLink, legacyFormat: data.legacyFormat, legacyVideos: data.legacyVideos });
  identities.set(album, { ...file, folderId: file.parents?.[0], publicLink });
  message('앨범을 열었습니다.');
  return album;
}

async function uploadItem(item, kind) {
  let file = item.pendingUpload;
  if (!item.drive && !file) {
    const blob = await (await fetch(item.src)).blob();
    const name = item.fileName || item.fp?.split('|')[0] || (kind === 'photo' ? '기본 이미지.webp' : item.name);
    file = new File([blob], name, { type: blob.type });
  }
  return { ...item.drive, file, title: trackTitle(item), name: item.name };
}

async function save(album, consent) {
  if (!drive.connected()) throw new Error('먼저 Google 계정을 연결하세요.');
  const identity = identities.get(album) || {};
  identities.set(album, identity);
  const tracks = await Promise.all(album.tracks.map(item => uploadItem(item, 'track')));
  const photos = await Promise.all(album.photos.map(item => uploadItem(item, 'photo')));
  let saved = false;
  try {
    await drive.saveAlbum({ ...album, title: album.title.trim(), theme: album.themeId || 'dark', tracks, photos }, identity, message, consent);
    saved = true;
    return identity;
  } finally {
    // Retain successful uploads and their sharing state if a later Drive request fails.
    for (const [originals, refs] of [[album.tracks, tracks], [album.photos, photos]]) {
      refs.forEach(({ id, resourceKey, shared, file }, index) => {
        if (!id) return;
        originals[index].drive = { id, resourceKey, shared };
        originals[index].pendingUpload = saved ? undefined : file;
      });
    }
  }
}

const shareDialog = $('#share-dialog');
const shareBadge = $('#share-badge');
const shareTitle = $('#share-title');
const shareDesc = $('#share-desc');
const sharePublicBody = $('#share-public-body');
const shareUrlInput = $('#share-url');
const shareOpenLink = $('#share-open');
const shareCopyBtn = $('#share-copy');
const shareQrToggle = $('#share-qr-toggle');
const shareQrPanel = $('#share-qr-panel');
const shareQrImg = $('#share-qr-img');
const shareQrSave = $('#share-qr-save');
const shareQrShare = $('#share-qr-share');
const shareFeedback = $('#share-feedback');
const shareCloseBtn = $('#share-close');

let currentShare = null;
let currentQrCanvas = null;
let shareFeedbackTimer;

function showShareFeedback(text) {
  shareFeedback.textContent = text;
  shareFeedback.hidden = false;
  clearTimeout(shareFeedbackTimer);
  shareFeedbackTimer = setTimeout(() => { shareFeedback.hidden = true; }, 3200);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
  }
  shareUrlInput.focus();
  shareUrlInput.select();
  try { return document.execCommand('copy'); } catch { return false; }
}

function safeFileName(title) {
  const cleaned = String(title || 'NFC-Album').trim().replace(/[\\/:*?"<>|]+/g, '_').slice(0, 40);
  return `${cleaned || 'NFC-Album'}_QR.png`;
}

function canvasToBlob(canvas) {
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'));
}

function ensureQrRendered() {
  if (!currentShare?.link) return null;
  if (!currentQrCanvas) {
    currentQrCanvas = renderQrCardCanvas(currentShare.link, { title: currentShare.title });
    shareQrImg.src = currentQrCanvas.toDataURL('image/png');
  }
  return currentQrCanvas;
}

function openShareSheet({ title = '', link = '', publicLink = true, badgeText = '저장 완료 · NFC & QR 공유' } = {}) {
  const albumTitle = (title || state.title || '나의 음악 앨범').trim();
  currentShare = { title: albumTitle, link, publicLink };
  currentQrCanvas = null;
  shareQrPanel.hidden = true;
  shareQrToggle.textContent = 'QR 코드 변환';
  shareQrToggle.setAttribute('aria-expanded', 'false');
  shareQrImg.removeAttribute('src');
  shareQrShare.hidden = true;
  shareFeedback.hidden = true;
  shareBadge.textContent = badgeText;

  if (!publicLink || !link) {
    shareTitle.textContent = `${albumTitle} (비공개 저장)`;
    shareDesc.textContent = '이 앨범은 비공개 상태입니다. 공유용 감상 주소와 QR 코드는 공개 앨범에서 사용할 수 있습니다.';
    sharePublicBody.hidden = true;
  } else {
    shareTitle.textContent = albumTitle;
    shareDesc.textContent = '아래 주소를 NFC 키링에 기록하거나 QR 코드 이미지로 저장해 바로 공유할 수 있습니다.';
    sharePublicBody.hidden = false;
    shareUrlInput.value = link;
    shareOpenLink.href = link;
  }
  if (!shareDialog.open) shareDialog.showModal();
}

shareCloseBtn.onclick = () => shareDialog.close();
shareDialog.addEventListener('click', event => {
  if (event.target === shareDialog) shareDialog.close();
});

shareCopyBtn.onclick = async () => {
  if (!currentShare?.link) return;
  const ok = await copyText(currentShare.link);
  showShareFeedback(ok ? '주소를 복사했습니다! NFC 앱이나 메신저에 바로 붙여넣으세요.' : '주소창을 길게 눌러 복사해 주세요.');
};

shareQrToggle.onclick = async () => {
  const willShow = shareQrPanel.hidden;
  if (willShow) {
    try {
      const canvas = ensureQrRendered();
      shareQrPanel.hidden = false;
      shareQrToggle.textContent = 'QR 코드 닫기';
      shareQrToggle.setAttribute('aria-expanded', 'true');
      const blob = await canvasToBlob(canvas);
      if (blob && navigator.canShare) {
        const file = new File([blob], safeFileName(currentShare.title), { type: 'image/png' });
        shareQrShare.hidden = !navigator.canShare({ files: [file] });
      }
    } catch (error) {
      showShareFeedback(error.message || 'QR 코드를 생성할 수 없습니다.');
    }
  } else {
    shareQrPanel.hidden = true;
    shareQrToggle.textContent = 'QR 코드 변환';
    shareQrToggle.setAttribute('aria-expanded', 'false');
  }
};

shareQrSave.onclick = async () => {
  const canvas = ensureQrRendered();
  if (!canvas) return;
  const fileName = safeFileName(currentShare.title);
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  showShareFeedback(`QR 이미지를 저장했습니다 (${fileName}). 저장이 안 되면 위 이미지를 길게 눌러 저장하세요.`);
};

shareQrShare.onclick = async () => {
  const canvas = ensureQrRendered();
  if (!canvas || !navigator.share) return;
  const blob = await canvasToBlob(canvas);
  if (!blob) return;
  const file = new File([blob], safeFileName(currentShare.title), { type: 'image/png' });
  try {
    await navigator.share({ title: currentShare.title, text: 'NFC-Album 감상 QR 코드', files: [file] });
    showShareFeedback('QR 이미지를 공유했습니다.');
  } catch (error) {
    if (error?.name !== 'AbortError') showShareFeedback('공유를 완료하지 못했습니다. 저장 버튼을 이용해 주세요.');
  }
};

function showLink(file) {
  message('Google Drive에 저장했습니다. ');
  status.dataset.albumId = file.id || state.id || 'saved';
  const albumTitle = (state.title || '나의 음악 앨범').trim();
  if (!file.publicLink) {
    status.append('이 앨범은 비공개입니다.');
    addStatusClose();
    openShareSheet({ title: albumTitle, link: '', publicLink: false });
    return;
  }
  const url = viewerLink(file);
  const link = document.createElement('a');
  link.href = url;
  link.textContent = '감상 · NFC 주소 열기';
  link.target = '_blank';
  link.rel = 'noopener';
  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'status-share-btn';
  openBtn.textContent = '복사 · QR 보기';
  openBtn.onclick = () => openShareSheet({ title: albumTitle, link: url, publicLink: true });
  status.append(link, openBtn);
  addStatusClose();
  status.scrollIntoView({ block: 'nearest' });
  openShareSheet({ title: albumTitle, link: url, publicLink: true });
}

function clearPreview() {
  if (!activePreview) return;
  activePreview({ tracks: [], photos: [], theme: 'dark' });
  activePreview = undefined;
}

function preview() {
  const root = $('[data-production-player]');
  if (!root) return;
  activePreview = mountPlayer(root);
  const media = item => item.drive ? {
    ...item, src: item.drive.id, load: signal => drive.loadEditorMediaBlob(item.drive, signal)
  } : item;
  activePreview({
    title: state.title, note: state.note, theme: state.themeId,
    tracks: state.tracks.filter(item => item.src).map(item => ({ ...media(item), title: trackTitle(item) })),
    photos: state.photos.filter(item => item.src || item.drive).map(media)
  });
}

async function remove(id) {
  const file = files.get(id);
  const existing = albums.find(item => item.id === id);
  if (!file && !existing?.previewMock) throw new Error('앨범 목록을 다시 불러와 주세요.');
  message('앨범을 삭제하는 중입니다.');
  if (file) {
    await drive.trashAlbum(file);
    files.delete(id);
  }
  albums = albums.filter(item => item.id !== id);
  updateAlbumMenu();
  message('앨범을 삭제했습니다. (Google Drive 휴지통에서 30일 이내 복구 가능)');
}

function openCurrentShare() {
  if (!state.id) return;
  const identity = identities.get(state) || files.get(state.id);
  const fromList = albums.find(item => item.id === state.id);
  const link = identity ? viewerLink(identity) : (fromList?.link || '');
  const publicLink = identity ? identity.publicLink !== false : (fromList ? !fromList.private : !state.private);
  openShareSheet({ title: state.title || fromList?.title || '나의 음악 앨범', link, publicLink, badgeText: '저장 완료 · NFC & QR 공유' });
}

studioDrive = {
  open, save, remove, run, preview, clearPreview, showLink,
  openShare: openShareSheet, openCurrentShare,
  refreshAfterSave: async () => { try { await refresh(); } catch { /* The completed save remains valid. */ } },
  trackSource: async track => track.drive ? drive.loadEditorMedia(track.drive) : track.src
};
const renderStudio = render;
render = () => {
  if (status.dataset.albumId && (manager || !state.id || state.id !== status.dataset.albumId)) {
    clearStatus();
  }
  clearPreview();
  renderStudio();
  preview();
};
login.disabled = !drive.configured;
login.onclick = () => run(async () => {
  await drive.connect();
  login.textContent = 'Google 다시 연결';
  await refresh();
  render();
  message('Google Drive에 연결했습니다.');
});
themeReady.then(() => { if ($('[data-production-player]')) render(); }).catch(() => {});

// Local-only visual preview triggers (?preview=saved or ?preview=library) for inspecting UI without Google login.
if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
  const previewMode = new URLSearchParams(location.search).get('preview');
  if (previewMode === 'saved') {
    queueMicrotask(() => {
      openShareSheet({
        title: state.title?.trim() || '진안의 바람, 치유의 선율',
        link: 'https://robin3025-bit.github.io/NFC-Album-v02-test/integration/?album=SAMPLE_ALBUM_ID&rk=SAMPLE_RESOURCE_KEY',
        publicLink: true,
        badgeText: '로컬 미리보기 · 저장 완료 화면'
      });
    });
  } else if (previewMode === 'library') {
    queueMicrotask(() => {
      albums = [
        {
          id: 'mock-album-1', title: '진안의 바람, 치유의 선율', themeId: 'nature-04',
          photos: [{ src: 'studio-hero.jpg' }], tracks: [{ name: '마이산의 아침.m4a' }],
          private: false, previewMock: true,
          link: 'https://robin3025-bit.github.io/NFC-Album-v02-test/integration/?album=SAMPLE_1&rk=KEY_1'
        },
        {
          id: 'mock-album-2', title: '가족 여행 추억 앨범', themeId: 'classic-04',
          photos: [{ src: 'studio-hero.jpg' }, { src: 'studio-hero.jpg' }], tracks: [{ name: '노을 편지.m4a' }],
          private: false, previewMock: true,
          link: 'https://robin3025-bit.github.io/NFC-Album-v02-test/integration/?album=SAMPLE_2&rk=KEY_2'
        }
      ];
      updateAlbumMenu();
      go(step, true);
    });
  } else if (previewMode === 'player') {
    queueMicrotask(() => {
      const sampleRate = 8000, seconds = 12, samples = sampleRate * seconds;
      const buf = new ArrayBuffer(44 + samples);
      const view = new DataView(buf);
      const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
      str(0, 'RIFF'); view.setUint32(4, 36 + samples, true); str(8, 'WAVE'); str(12, 'fmt ');
      view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate, true);
      view.setUint16(32, 1, true); view.setUint16(34, 8, true); str(36, 'data'); view.setUint32(40, samples, true);
      new Uint8Array(buf, 44).fill(128);
      const wavUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
      state.title = '함께한 순간들';
      state.note = '한자리에 모여 나눈 이야기와 음악을 담았습니다.';
      state.themeId = new URLSearchParams(location.search).get('theme') || 'nature-04';
      state.photos = [
        { name: 'cover1.jpg', src: 'studio-hero.jpg' },
        { name: 'cover2.webp', src: '../backgrounds/sentimental.webp' },
        { name: 'cover3.webp', src: '../backgrounds/retro.webp' }
      ];
      state.tracks = [
        { name: '마이산의 아침 · 치유 선율', src: wavUrl + '#1' },
        { name: '저녁의 노을 편지', src: wavUrl + '#2' },
        { name: '바람이 머무는 숲길', src: wavUrl + '#3' },
        { name: '따뜻한 바이닐의 기억', src: wavUrl + '#4' },
        { name: '별빛 아래 자장가', src: wavUrl + '#5' }
      ];
      go(4, true);
    });
  }
}
