const $ = selector => document.querySelector(selector);
const names = ['정보', '사진', '음악', '디자인', '완성'];
let studioDrive;
const sc = $('#screen');
const screenStart = ['CREATE YOUR STORY', 'MEMORIES IN PICTURES', 'THE SOUND OF YOUR STORY', 'MAKE IT YOURS', 'READY TO SHARE'];

function emptyAlbum() {
  return { title: '', note: '', photos: [], tracks: [], ...initialAlbumTheme(), private: false, id: null };
}

let albums = [];
let state = emptyAlbum();
let step = 0;
let visited = new Set([0]);
let manager = false;
let creationBeforeEdit;
let draftId = crypto.randomUUID();
let draftTouched = false;
let draftReady = false;
let offeredDraft;
let draftTimer;
let draftFailed = false;

const esc = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

const concept = new URLSearchParams(location.search).get('design');
$('#concept').value = ['a', 'b', 'c'].includes(concept) ? concept : 'a';
function applyConcept() {
  const design = $('#concept').value;
  $('.app').className = 'app ' + design;
  const mark = $('.studio-brand-mark');
  mark.hidden = design !== 'a';
  $('.legacy-mark').hidden = design === 'a';
  if (!mark.firstChild) {
    mark.innerHTML = studioIcon('record');
    $('.album-icon').insertAdjacentHTML('afterbegin', studioIcon('album'));
  }
  const url = new URL(location);
  url.searchParams.set('design', design);
  history.replaceState(null, '', url);
}
$('#concept').onchange = () => {
  applyConcept();
  render();
};
applyConcept();

function creationContext() {
  return creationBeforeEdit || { state, step, visited };
}

function keepCreationForEdit() {
  flushDraft();
  creationBeforeEdit = creationContext();
  resetMediaTools();
}

function returnToCreation() {
  if (!creationBeforeEdit) return;
  ({ state, step, visited } = creationBeforeEdit);
  creationBeforeEdit = undefined;
  resetMediaTools();
}

function draftError() {
  draftFailed = true;
  updateDraftControls();
}

function flushDraft() {
  clearTimeout(draftTimer);
  const current = creationContext();
  if (!draftReady || offeredDraft || !draftTouched || current.state.id) return;
  const { photos, tracks } = current.state;
  writeDraft({
    id: draftId,
    state: { ...current.state, photos: photos.filter(item => item.src), tracks: tracks.filter(item => item.src) },
    step: current.step,
    visited: [...current.visited]
  }).then(() => {
    if (draftFailed) {
      draftFailed = false;
      updateDraftControls();
    }
  }).catch(draftError);
}

function queueDraft(delay = 0) {
  if (creationBeforeEdit || state.id) return;
  draftTouched = true;
  if (delay) {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(flushDraft, delay);
  } else {
    flushDraft();
  }
}

async function initializeDraft() {
  try {
    await openDraftStorage();
    const saved = await readDraft();
    if (saved?.id && saved.state && !saved.state.id && Number.isInteger(saved.step) && saved.step >= 0 && saved.step < names.length) {
      offeredDraft = saved;
      if (!manager && !creationBeforeEdit) {
        step = 0;
        render();
      }
    }
    draftReady = true;
    if (!offeredDraft) flushDraft();
  } catch {
    draftError();
  }
}

function forgetDraft(id) {
  if (draftReady) deleteDraft(id).catch(draftError);
}

function startFresh() {
  if (offeredDraft || draftTouched) {
    showStudioMessage({
      title: '새 앨범을 만들까요?',
      message: '임시저장한 앨범을 삭제하고 새로 만들까요?',
      detail: '새로 만들면 이 브라우저에 임시저장한 앨범이 삭제됩니다.',
      action: '새로 만들기',
      cancel: '취소'
    }, resetCreation);
    return;
  }
  resetCreation();
}

function resetCreation() {
  clearTimeout(draftTimer);
  if (offeredDraft || draftTouched) forgetDraft(offeredDraft?.id || draftId);
  offeredDraft = undefined;
  draftTouched = false;
  draftId = crypto.randomUUID();
  state = emptyAlbum();
  visited = new Set([0]);
  resetMediaTools();
  go(0, false);
}

$('#resume-draft').onclick = () => {
  if (!offeredDraft) return;
  const saved = offeredDraft;
  offeredDraft = undefined;
  draftId = saved.id;
  draftTouched = true;
  state = restoreAlbumTheme(saved.state);
  visited = new Set(saved.visited || [0]);
  resetMediaTools();
  go(saved.step, false);
};
$('#discard-draft').onclick = startFresh;
window.addEventListener('pagehide', flushDraft);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushDraft(); });

function updateDraftControls() {
  const offer = !creationBeforeEdit && !manager && Boolean(offeredDraft);
  $('#draft-choice').hidden = !offer;
  $('#draft-status').hidden = Boolean(creationBeforeEdit || manager || offer || !draftFailed);
  sc.inert = offer;
  $('.actions').inert = offer;
  $('#steps').inert = offer;
}

function updateAlbumMenu() {
  $('#album-count').textContent = albums.length;
  $('#manage').setAttribute('aria-label', `내 앨범 ${albums.length}개`);
}

function go(target, remember = true) {
  manager = false;
  step = target;
  visited.add(target);
  render();
  $('#scroll').scrollTop = 0;
  if (remember) queueDraft();
}

function nav() {
  updateAlbumMenu();
  updateDraftControls();
  $('footer').classList.toggle('studio-library-footer', isPremium() && manager);
  if (manager) $('#manage').setAttribute('aria-current', 'page');
  else $('#manage').removeAttribute('aria-current');
  $('#counter').textContent = manager ? (isPremium() ? '' : 'LIBRARY') : `${String(step + 1).padStart(2, '0')} / 05`;
  $('#eyebrow').textContent = isPremium() ? (manager ? '보관함' : '앨범 제작') : (manager ? 'YOUR COLLECTION' : screenStart[step]);
  sc.dataset.view = manager ? 'library' : names[step];
  $('#steps').innerHTML = names.map((name, index) => `<button type="button" data-step="${index}" data-number="${index + 1}" class="${!manager && index === step ? 'current' : ''} ${visited.has(index) && index !== step ? 'done' : ''}" aria-label="${name} 단계" ${!manager && index === step ? 'aria-current="step"' : ''}>${name}</button>`).join('');
  $('#steps').querySelectorAll('button').forEach(button => button.onclick = () => go(+button.dataset.step));
  $('#back').disabled = step === 0 && !manager;
  $('#next').textContent = isPremium() && manager ? '제작으로 돌아가기'
    : step === 4 ? (state.id ? '수정 내용 저장' : '앨범 만들기')
    : isPremium() ? `다음 · ${names[step + 1]}` : '다음';
  $('#back').textContent = manager ? '제작으로' : '이전';
}

function render() {
  nav();
  sc.className = 'screen-in';
  sc.innerHTML = manager ? managerView() : [info, photos, music, design, finish][step]();
  bind();
  sc.onanimationend = () => sc.classList.remove('screen-in');
}

function info() {
  const fields = `
    <label class="label" for="title">앨범 제목</label>
    <input id="title" type="text" maxlength="120" value="${esc(state.title)}" placeholder="앨범에 이름을 붙여주세요">
    <label class="label" for="note">짧은 소개 <span class="hint">선택</span></label>
    <input id="note" type="text" maxlength="150" value="${esc(state.note)}" placeholder="이 앨범을 소개해 주세요">`;
  if (!isPremium()) return `<h1>당신의 순간을<br><em>하나의 앨범으로.</em></h1>
    <p class="desc">사진과 음악을 담아, 오래 간직하고 싶은 이야기를 만들어 보세요.</p>
    <div class="hero" aria-hidden="true"></div>${fields}`;
  if (editingView) return `<h1>앨범 정보 수정</h1><p class="desc">앨범 제목과 소개를 수정하세요.</p>
    <div class="studio-fields">${fields}</div>`;
  return `<div class="studio-welcome">
    <div class="welcome-copy">
      <span class="welcome-eyebrow">CREATE YOUR MEMORY ALBUM</span>
      <h1>당신의 이야기를<br><em>손 안의 앨범 키링으로.</em></h1>
      <p class="desc">좋아하는 사진과 음악을 한곳에 담아, 스마트폰만 톡 대면 열리는 나만의 앨범을 만들어 보세요.</p>
    </div>
    <div class="welcome-art" aria-hidden="true">
      <div class="welcome-keyring">
        <span class="welcome-keyring-loop"></span>
        <img src="studio-hero.jpg" alt="" draggable="false">
        <strong id="welcome-keyring-title">${esc(state.title.trim() || '나의 첫 메모리 앨범')}</strong>
        <small>NFC KEYRING ALBUM</small>
      </div>
    </div>
  </div>
  <section class="studio-fields" aria-labelledby="studio-fields-heading">
    <h2 id="studio-fields-heading">앨범 정보</h2>${fields}
  </section>`;
}

function albumPreview() { return '<div data-production-player></div>'; }

function themeGroup() {
  return themeCategories.find(group => group.id === state.categoryId);
}

function themeCard(design, next = false) {
  const artwork = themeArtwork(design);
  const contents = `${artwork ? `<img src="${esc(artwork)}" alt="" draggable="false">` : ''}
    <span>${esc(design.name)}</span>`;
  const style = `data-pattern="${esc(design.appearance?.pattern || '')}" style="--card-base:${esc(design.baseColor || '#173e31')};--preview-accent:${esc(design.accentColor || '#caebd9')}"`;
  return next
    ? `<button type="button" class="theme-card" data-theme-next aria-label="다음 시안 · ${esc(design.name)}" ${style}>${contents}</button>`
    : `<div class="theme-card" ${style}>${contents}</div>`;
}

function themePicker() {
  const group = themeGroup();
  const designs = group?.designs || [];
  const current = designs.findIndex(design => design.id === state.themeId);
  if (current < 0) {
    const archived = themesById.get(state.themeId);
    const message = archived?.archived ? `${archived.name} · 기존 적용 디자인. 새 디자인을 고르기 전까지 유지됩니다.`
      : state.themeId ? '저장된 디자인이 현재 카탈로그에 없습니다.' : '선택할 수 있는 디자인이 없습니다.';
    return `<p class="hint theme-unavailable">${message}
      ${designs.length ? ' 아래에서 사용할 디자인을 선택할 수 있습니다.' : themeCategories.length ? ' 새 디자인을 적용하려면 테마 카테고리를 선택하세요.' : ''}
    </p>
    ${designs.length ? `<div class="theme-available">${designs.map(design => `<button type="button" data-theme-id="${esc(design.id)}">${esc(design.name)}</button>`).join('')}</div>` : ''}`;
  }
  const design = designs[current];
  const multiple = designs.length > 1;
  const next = designs[(current + 1) % designs.length];
  const status = `<div class="theme-current"><strong>${current + 1} / ${designs.length}</strong>
    <span>${esc(design.name)} · 적용 중</span></div>`;
  return `<div class="theme-carousel ${multiple ? 'has-next' : ''}" id="swipe">${themeCard(design)}${multiple ? themeCard(next, true) : ''}</div>
    ${multiple ? `<div class="theme-controls">
      <button type="button" id="prevTheme" aria-label="이전 시안">‹</button>
      ${status}
      <button type="button" id="nextTheme" aria-label="다음 시안">›</button>
    </div>
    <div class="theme-dots" aria-label="시안 바로 이동">${designs.map((entry, index) => `
      <button type="button" data-theme-id="${esc(entry.id)}" aria-label="시안 ${index + 1} · ${esc(entry.name)}" ${index === current ? 'aria-current="true"' : ''}></button>`).join('')}
    </div>` : status}`;
}

function design() {
  const group = themeGroup();
  return `<div class="design-screen">
    <h1>앨범 <em>디자인</em></h1>
    <section class="theme-category" aria-labelledby="category-label">
      <label class="label" id="category-label" for="category">① 테마 카테고리 선택</label>
      <select class="field" id="category" ${themeCategories.length ? '' : 'disabled'}>
        ${group ? '' : '<option value="" selected disabled>카테고리를 선택하세요</option>'}
        ${themeCategories.map(category => `<option value="${esc(category.id)}" ${category === group ? 'selected' : ''}>${esc(category.name)}</option>`).join('')}
      </select>
    </section>
    <section aria-labelledby="theme-heading">
      <h2 id="theme-heading">② 세부 디자인 선택 <small id="theme-count">${group?.designs.length || 0}개</small></h2>
      <div id="theme-picker">${themePicker()}</div>
    </section>
    <section aria-labelledby="preview-heading">
      <h2 id="preview-heading">③ 내 앨범 미리보기</h2>
      <div id="design-preview">${albumPreview()}</div>
    </section>
  </div>`;
}

function bindDesign() {
  const picker = $('#theme-picker');
  const selectDesign = (id, focusSelector) => {
    const design = themesById.get(id);
    if (!design || design.archived) return;
    state.themeId = design.id;
    state.categoryId = design.categoryId;
    $('#theme-count').textContent = themeGroup().designs.length + '개';
    picker.innerHTML = themePicker();
    studioDrive?.clearPreview();
    $('#design-preview').innerHTML = albumPreview();
    studioDrive?.preview();
    if (focusSelector) picker.querySelector(focusSelector)?.focus({ preventScroll: true });
    queueDraft();
  };
  const move = (offset, focusSelector) => {
    const designs = themeGroup()?.designs;
    if (!designs || designs.length < 2) return;
    const index = designs.findIndex(design => design.id === state.themeId);
    selectDesign(designs[(index + offset + designs.length) % designs.length].id, focusSelector);
  };
  $('#category').onchange = event => {
    const group = themeCategories.find(category => category.id === event.target.value);
    if (group) selectDesign(group.designs[0].id);
  };
  picker.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.themeId) {
      const id = button.dataset.themeId;
      selectDesign(id, `[data-theme-id="${CSS.escape(id)}"]`);
    } else {
      move(button.id === 'prevTheme' ? -1 : 1, button.id ? '#' + button.id : '[data-theme-next]');
    }
  };
  let start;
  picker.addEventListener('touchstart', event => {
    if (!event.target.closest('.theme-carousel.has-next')) return;
    const touch = event.touches[0];
    start = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  picker.addEventListener('touchcancel', () => { start = undefined; });
  picker.addEventListener('touchend', event => {
    if (!start) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - start.x;
    const y = touch.clientY - start.y;
    start = undefined;
    if (Math.abs(x) < 35 || Math.abs(x) <= Math.abs(y)) return;
    event.preventDefault();
    move(x < 0 ? 1 : -1);
  }, { passive: false });
}

function finish() {
  if (isPremium()) return `<h1>앨범 완성</h1>
    <p class="desc">감상 화면과 공개 설정을 확인한 뒤 앨범을 저장하세요.</p>
    <div class="studio-finish">
      <section class="studio-preview-card" aria-label="앨범 감상 미리보기">${albumPreview(state, Boolean(editingView))}</section>
      <div class="studio-finish-details">${finishDetails()}</div>
    </div>`;
  return `<h1>당신의 앨범이<br><em>완성되어 가요.</em></h1>
    <p class="desc">마지막으로 감상 화면과 공개 설정을 확인해 주세요.</p>
    ${albumPreview(state, Boolean(editingView))}${finishDetails()}`;
}

function finishDetails() {
  return `<div class="share">
      ${isPremium() ? '<h2>공개 설정</h2>' : ''}
      <label><input type="checkbox" id="private" hidden disabled> Google Drive에 저장</label>
      <p>새 앨범은 링크를 가진 사람이 감상할 수 있습니다. 기존 앨범의 공유 설정은 유지됩니다.</p>
    </div>
    ${state.id ? `<button type="button" class="secondary finish-share-btn" id="open-share-sheet">${studioIcon('qr')} <span>주소 바로가기 · 복사 · QR 코드 보기</span></button>` : ''}
    <p class="notice">제작 중인 초안은 이 브라우저에 보관됩니다.</p>
    <p class="error" id="error" role="alert"></p>`;
}

function managerView() {
  if (isPremium()) {
    return `<div class="studio-library">
      <div class="library-heading"><div><h1>내 앨범</h1><p class="desc">Google Drive 앨범 ${albums.length}개</p></div>
        <button id="new" class="primary library-new" type="button">${studioIcon('plus')} 새 앨범 만들기</button>
      </div>
      ${albums.length ? `<div class="library-grid">${albums.map(album => {
        const cover = albumCover(restoreAlbumTheme(album));
        return `<div class="manager-item">
          <span class="library-cover">${cover ? `<img src="${esc(cover)}" alt="">` : studioIcon('record')}</span>
          <div><strong>${esc(album.title)}</strong><div class="hint">사진 ${album.photos.length}장 · 음악 ${album.tracks.length}곡 · ${album.private ? '개인용' : '공유용'}</div></div>
          <div class="manager-actions"><button type="button" class="share-action-btn" data-share="${esc(album.id)}">${studioIcon('qr')}<span>공유·QR</span></button><a class="drive-view play-action-btn" href="${esc(album.link)}" target="_blank" rel="noopener">${studioIcon('play')}<span>감상</span></a><button type="button" data-edit="${esc(album.id)}">${studioIcon('edit')}<span>수정</span></button><button type="button" class="danger-btn" data-delete="${esc(album.id)}">${studioIcon('trash')}<span>삭제</span></button></div>
        </div>`;
      }).join('')}</div>` : `<div class="library-empty">${studioIcon('album')}<p>저장된 앨범이 없습니다.</p></div>`}
    </div>`;
  }
  return `<h1>내 앨범 <em>모음.</em></h1><p class="desc">Google Drive 앨범입니다.</p>
    ${albums.length ? albums.map(album => `<div class="manager-item">
      <div><strong>${esc(album.title)}</strong><div class="hint">사진 ${album.photos.length}장 · 음악 ${album.tracks.length}곡 · ${album.private ? '개인용' : '공유용'}</div></div>
      <div class="manager-actions"><a class="drive-view" href="${esc(album.link)}">감상</a><button type="button" data-share="${esc(album.id)}">공유·QR</button><button type="button" data-edit="${esc(album.id)}">수정하기</button><button type="button" class="danger-btn" data-delete="${esc(album.id)}">삭제</button></div>
    </div>`).join('') : '<p class="hint">저장된 앨범이 없습니다.</p>'}
    <button id="new" class="upload" type="button" style="width:100%">＋ 새 앨범 만들기</button>`;
}

function bind() {
  if (manager) {
    $('#new').onclick = startFresh;
    return;
  }
  if (step === 0) {
    $('#title').oninput = event => {
      state.title = event.target.value;
      const kt = $('#welcome-keyring-title');
      if (kt) kt.textContent = state.title.trim() || '나의 첫 메모리 앨범';
      queueDraft(150);
    };
    $('#note').oninput = event => { state.note = event.target.value; queueDraft(150); };
    $('#title').onblur = $('#note').onblur = flushDraft;
  }
  if (step === 1) bindMedia('photo');
  if (step === 2) bindMedia('track');
  if (step === 3) bindDesign();
  if (step === 4) {
    $('#private').onchange = event => {
      state.private = event.target.checked;
      queueDraft();
      render();
    };
    const shareBtn = $('#open-share-sheet');
    if (shareBtn && studioDrive?.openCurrentShare) {
      shareBtn.onclick = () => studioDrive.openCurrentShare();
    }
  }
}

function pendingMedia() {
  return [...state.photos, ...state.tracks].some(item => !item.src && !item.drive);
}

function albumValidation() {
  if (!state.title.trim()) return '앨범 제목을 입력해 주세요.';
  if (pendingMedia()) return '파일을 읽고 있습니다. 잠시 후 다시 저장해 주세요.';
  if (!state.id && (!state.photos.length || !state.tracks.length)) return '사진과 음악을 각각 하나 이상 추가해 주세요.';
  if (state.id && !state.photos.length && !state.tracks.length && !state.legacyVideos?.length) return '앨범 미디어를 추가해 주세요.';
  return '';
}

$('#back').onclick = () => manager ? go(step, false) : go(Math.max(0, step - 1));
$('#next').onclick = () => {
  if (manager) return go(step, false);
  if (step < 4) return go(step + 1);
  const error = $('#error');
  const validation = albumValidation();
  error.style.color = '';
  delete error.dataset.success;
  if (validation) {
    error.textContent = validation;
    if (isPremium()) error.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (!state.id) {
    showStudioMessage({
      title: '공유용 앨범을 만들까요?',
      message: '링크 또는 NFC를 가진 사람이 읽기 전용으로 감상할 수 있습니다. 공유용 앨범을 만들까요?',
      detail: '링크 또는 NFC를 가진 사람은 앨범을 읽기 전용으로 감상할 수 있습니다.',
      action: '공유용으로 저장',
      cancel: '취소'
    }, saveCreation);
    return;
  }
  saveCreation();
};

async function saveCreation() {
  const error = $('#error');
  if (!studioDrive) { error.textContent = 'Google 연결 준비 중입니다.'; return; }
  const current = state;
  await studioDrive.run(async () => {
    const saved = await studioDrive.save(current, true);
    current.id = saved.id;
    await studioDrive.refreshAfterSave();
    clearTimeout(draftTimer);
    if (draftTouched) forgetDraft(draftId);
    draftTouched = false;
    render();
    studioDrive.showLink(saved);
  });
}
