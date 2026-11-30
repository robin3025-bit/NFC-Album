import * as drive from '../drive.js';
import { loadThemes, mountPlayer } from '../player.js';

const login = $('#drive-login');
const status = $('#drive-status');
const themeReady = loadThemes();
const files = new Map();
const identities = new WeakMap();
let busy = false;
let activePreview;

function message(text) {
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

function showLink(file) {
  message('Google Drive에 저장했습니다. ');
  if (!file.publicLink) { status.append('이 앨범은 비공개입니다.'); return; }
  const link = document.createElement('a');
  link.href = viewerLink(file);
  link.textContent = '감상 · NFC 주소 열기';
  link.target = '_blank';
  link.rel = 'noopener';
  status.append(link);
  status.scrollIntoView({ block: 'nearest' });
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

studioDrive = {
  open, save, run, preview, clearPreview, showLink,
  refreshAfterSave: async () => { try { await refresh(); } catch { /* The completed save remains valid. */ } },
  trackSource: async track => track.drive ? drive.loadEditorMedia(track.drive) : track.src
};
const renderStudio = render;
render = () => { clearPreview(); renderStudio(); preview(); };
login.disabled = !drive.configured;
login.onclick = () => run(async () => {
  await drive.connect();
  login.textContent = 'Google 다시 연결';
  await refresh();
  render();
  message('Google Drive에 연결했습니다.');
});
themeReady.then(() => { if ($('[data-production-player]')) render(); }).catch(() => {});
