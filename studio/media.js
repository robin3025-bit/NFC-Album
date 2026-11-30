const mediaRules = {
  photo: { input: 'photoFiles', accept: 'image/*', label: '사진', extensions: /\.(?:jpe?g|png|webp|gif|avif|heic|heif|bmp|svg|tiff?)$/i },
  track: { input: 'audioFiles', label: '음악', extensions: /\.(?:mp3|m4a|m4b|aac|wav|flac|ogg|oga|opus|aiff?|wma|amr|weba)$/i }
};
let search = '';
let sort = 'album';
let selected = { photo: new Set(), track: new Set() };
let playing;
let trackRename;
const mediaErrors = new WeakMap();

function resetMediaTools() {
  search = '';
  sort = 'album';
  selected = { photo: new Set(), track: new Set() };
  trackRename = undefined;
  $('#audio').pause();
  playing = undefined;
}

function mediaList(kind, album = state) {
  return kind === 'photo' ? album.photos : album.tracks;
}

function trackTitle(track) {
  return track.displayTitle?.trim() || track.name?.trim() || track.fileName || '제목 없는 곡';
}

function visibleMedia(kind) {
  const list = mediaList(kind);
  if (kind === 'photo') return list;
  const query = search.toLowerCase();
  const filtered = list.filter(track => trackTitle(track).toLowerCase().includes(query));
  if (sort === 'name') filtered.sort((a, b) => trackTitle(a).localeCompare(trackTitle(b), 'ko'));
  if (sort === 'added') filtered.sort((a, b) => a.added - b.added);
  return filtered;
}

function canReorder(kind) {
  return kind === 'photo' || (!search && sort === 'album');
}

function uploadControl(kind) {
  const { input, accept, label } = mediaRules[kind];
  return `<label class="upload file-drop" data-file-drop>
    ${isPremium() ? `<span class="upload-icon">${studioIcon(kind === 'photo' ? 'photo' : 'music')}</span>` : '<strong aria-hidden="true">＋</strong>'}
    <span>${label} 추가<small>${kind === 'track' ? '파일 앱에서 여러 곡 선택 · PC에서 끌어 놓기' : '여러 사진 선택 또는 여기에 놓기'}</small></span>
    <input id="${input}" type="file" ${accept ? `accept="${accept}"` : ''} multiple>
  </label>
  <p class="error media-error" role="status" ${mediaErrors.has(state) ? '' : 'hidden'}>${esc(mediaErrors.get(state) || '')}</p>`;
}

function selectionBar(kind) {
  const count = selected[kind].size;
  return `<div class="selection-bar">
    <label class="select-all"><input id="all" type="checkbox" ${visibleMedia(kind).length ? '' : 'disabled'}> ${kind === 'photo' ? '사진 전체 선택' : '표시된 곡 전체 선택'}</label>
    <span class="selection-count" aria-live="polite" ${count ? '' : 'hidden'}>${count}개 선택</span>
    <button type="button" class="batch-delete" ${count ? '' : 'hidden'}>선택 삭제</button>
  </div>`;
}

function dragHandle(kind, label) {
  return `<button type="button" class="handle" data-drag-handle aria-label="${esc(label)} 순서 이동" title="끌어서 이동 · 키보드 위/아래 키" ${canReorder(kind) ? '' : 'disabled'}>⠿</button>`;
}

function photos() {
  return `<h1>${isPremium() ? '사진 담기' : '기억하고 싶은<br><em>장면들.</em>'}</h1>
    <p class="desc">첫 번째 사진이 대표 사진이 됩니다. 사진 없이도 계속할 수 있어요.</p>
    ${uploadControl('photo')}
    ${selectionBar('photo')}
    <p class="hint">⠿를 끌어 사진 순서를 바꿀 수 있습니다.</p>
    <div class="photos" data-media-list>${state.photos.map((photo, index) => `<div class="photo" data-media-id="${esc(photo.id)}">
      ${photo.src ? `<img src="${esc(photo.src)}" alt="${index + 1}번 사진" draggable="false">` : '<span class="media-loading">불러오는 중</span>'}
      <label class="photo-check"><input type="checkbox" data-check="${esc(photo.id)}" aria-label="${index + 1}번 사진 선택" ${selected.photo.has(photo.id) ? 'checked' : ''}></label>
      ${dragHandle('photo', `${index + 1}번 사진`)}
      <span class="num">${index + 1}</span>
      ${index === 0 ? '<span class="rep">대표 사진</span>' : ''}
      <button type="button" class="remove" data-delete="${esc(photo.id)}" aria-label="${index + 1}번 사진 삭제">×</button>
    </div>`).join('')}</div>
    <button class="upload" id="defaultPhoto" type="button">기본 이미지 사용</button>
    <p class="notice">기본 이미지는 테스트용이며, 최종 제작에는 사용자 사진 또는 음악이 필요합니다.</p>`;
}

function trackRows(list) {
  const order = new Map(state.tracks.map((track, index) => [track.id, index + 1]));
  return list.map(track => {
    const id = esc(track.id);
    const title = esc(trackTitle(track));
    return `<div class="track" data-media-id="${id}">
      <div class="track-row">
        ${dragHandle('track', trackTitle(track))}
        <input type="checkbox" data-check="${id}" ${selected.track.has(track.id) ? 'checked' : ''} aria-label="${title} 선택">
        <div class="track-name">
          <strong title="${title}">${title}</strong>
          <div class="track-meta">
            <span class="track-number" aria-label="앨범 순번 ${order.get(track.id)}">${order.get(track.id)}번</span>
            <button type="button" class="track-rename" data-rename="${id}" aria-label="${title} 제목 수정" title="곡 제목 수정">${isPremium() ? studioIcon('edit') : '✎'}</button>
            ${track.src ? '' : '<small>불러오는 중</small>'}
          </div>
        </div>
        <button type="button" class="icon-btn" data-play="${id}" ${track.src ? '' : 'disabled'} aria-label="${title} ${playing === track.id ? '일시정지' : '미리듣기'}">${isPremium() ? studioIcon(playing === track.id ? 'pause' : 'play') : (playing === track.id ? '❚❚' : '▶')}</button>
        <button type="button" class="icon-btn" data-delete="${id}" aria-label="${title} 삭제">${isPremium() ? studioIcon('close') : '×'}</button>
      </div>
      ${trackRename?.id === track.id ? `<form class="track-title-form">
        <label for="track-title">곡 제목</label>
        <input id="track-title" type="text" maxlength="120" required value="${esc(trackRename.value)}">
        <button type="submit">저장</button>
        <button type="button" data-cancel-rename>취소</button>
      </form>` : ''}
    </div>`;
  }).join('');
}

function music() {
  const current = state.tracks.find(track => track.id === playing);
  return `<h1>${isPremium() ? '음악 담기' : '당신의 이야기에<br><em>음악을 더해요.</em>'}</h1>
    <p class="desc">음악이 없어도 괜찮아요. 나중에 추가할 수 있습니다.</p>
    ${uploadControl('track')}
    <div class="tools">
      <input type="search" id="search" value="${esc(search)}" placeholder="곡 제목 검색" aria-label="곡 검색">
      <select class="field" id="sort" aria-label="목록 표시 정렬">
        <option value="album" ${sort === 'album' ? 'selected' : ''}>앨범 순서</option>
        <option value="name" ${sort === 'name' ? 'selected' : ''}>이름순</option>
        <option value="added" ${sort === 'added' ? 'selected' : ''}>등록순</option>
      </select>
    </div>
    ${selectionBar('track')}
    <p class="hint" id="reorder-hint"></p>
    <p id="current-track" class="current-track" ${current || playing === 'default' ? '' : 'hidden'}>재생 중 · ${esc(current ? trackTitle(current) : '기본 음악')}</p>
    <div data-media-list>${trackRows(visibleMedia('track'))}</div>
    <button class="upload" id="defaultMusic" type="button">기본 음악 미리듣기</button>
    <p class="notice">기본 음악은 테스트 콘텐츠입니다.</p>`;
}

function isMediaOpen(owner, kind) {
  return state === owner && !manager && !dashboard && step === (kind === 'photo' ? 1 : 2);
}

function mediaUpdated(owner, kind) {
  if (creationContext().state === owner && !owner.id) {
    draftTouched = true;
    flushDraft();
  }
  if (isMediaOpen(owner, kind)) render();
}

async function addFiles(files, kind) {
  const owner = state;
  const list = mediaList(kind, owner);
  const rule = mediaRules[kind];
  const prefix = kind === 'photo' ? 'image/' : 'audio/';
  let added = list.reduce((latest, item) => Math.max(latest, item.added || 0), Date.now() - 1);
  let invalid = false;
  const reads = [];
  mediaErrors.delete(owner);
  for (const file of files) {
    if (!file.type.startsWith(prefix) && !rule.extensions.test(file.name)) {
      invalid = true;
      continue;
    }
    const fp = [file.name, file.size, file.lastModified].join('|');
    if (list.some(item => item.fp === fp)) continue;
    const item = { id: crypto.randomUUID(), fp, name: file.name.replace(/\.[^.]+$/, ''), added: ++added, src: '', user: true };
    if (kind === 'track') item.fileName = file.name;
    list.push(item);
    reads.push(new Promise(resolve => {
      const reader = new FileReader();
      const failed = () => {
        const index = list.indexOf(item);
        if (index >= 0) list.splice(index, 1);
        if (state === owner) {
          selected[kind].delete(item.id);
          if (trackRename?.id === item.id) trackRename = undefined;
        }
        mediaErrors.set(owner, `읽지 못한 ${rule.label} 파일은 건너뛰었습니다.`);
        resolve();
      };
      reader.onerror = reader.onabort = failed;
      reader.onload = () => { item.src = reader.result; resolve(); };
      try { reader.readAsDataURL(file); }
      catch { failed(); }
    }));
  }
  if (invalid) mediaErrors.set(owner, `추가할 수 없는 ${rule.label} 파일 형식은 건너뛰었습니다.`);
  render();
  if (reads.length) {
    await Promise.all(reads);
    mediaUpdated(owner, kind);
  }
}

function bindUpload(kind) {
  const input = $('#' + mediaRules[kind].input);
  const area = input.closest('[data-file-drop]');
  const hasFiles = event => Array.from(event.dataTransfer.types).includes('Files');
  let entered = 0;
  input.onchange = () => {
    const files = Array.from(input.files);
    input.value = '';
    void addFiles(files, kind);
  };
  area.ondragenter = event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    entered++;
    area.classList.add('drop-active');
  };
  area.ondragover = event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };
  area.ondragleave = () => {
    entered = Math.max(0, entered - 1);
    if (!entered) area.classList.remove('drop-active');
  };
  area.ondrop = event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    entered = 0;
    area.classList.remove('drop-active');
    void addFiles(Array.from(event.dataTransfer.files), kind);
  };
}

function updateSelection(kind) {
  const list = visibleMedia(kind);
  const selection = selected[kind];
  const shown = list.filter(item => selection.has(item.id)).length;
  const all = $('#all');
  all.checked = Boolean(list.length && shown === list.length);
  all.indeterminate = shown > 0 && shown < list.length;
  all.disabled = !list.length;
  const count = $('.selection-count');
  count.hidden = !selection.size;
  count.textContent = `${selection.size}개 선택`;
  $('.batch-delete').hidden = !selection.size;
  sc.querySelectorAll('[data-check]').forEach(input => { input.checked = selection.has(input.dataset.check); });
}

function deleteMedia(kind, ids) {
  const list = mediaList(kind);
  for (let index = list.length - 1; index >= 0; index--) {
    const item = list[index];
    if (!ids.has(item.id)) continue;
    list.splice(index, 1);
    selected[kind].delete(item.id);
    if (trackRename?.id === item.id) trackRename = undefined;
    if (playing === item.id) {
      $('#audio').pause();
      playing = undefined;
    }
  }
  mediaUpdated(state, kind);
}

function moveMedia(kind, fromId, toId, focus = false) {
  if (!canReorder(kind) || fromId === toId) return;
  const list = mediaList(kind);
  const from = list.findIndex(item => item.id === fromId);
  const to = list.findIndex(item => item.id === toId);
  if (from < 0 || to < 0) return;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
  mediaUpdated(state, kind);
  if (focus) sc.querySelector(`[data-media-id="${CSS.escape(fromId)}"] [data-drag-handle]`)?.focus();
}

function bindReorder(kind, listElement) {
  let active;
  let frame;
  const scroll = $('#scroll');
  const itemAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-media-id]');
  const updateTarget = () => {
    const item = itemAt(active.x, active.y);
    const target = item?.parentElement === listElement && item !== active.row ? item : undefined;
    active.target?.classList.remove('drop-target');
    active.target = target;
    target?.classList.add('drop-target');
  };
  const autoScroll = () => {
    if (!active?.moved || !listElement.isConnected) return;
    const box = scroll.getBoundingClientRect();
    const delta = active.y < box.top + 32 ? -10 : active.y > box.bottom - 32 ? 10 : 0;
    if (!delta) return;
    scroll.scrollTop += delta;
    updateTarget();
    frame = requestAnimationFrame(autoScroll);
  };
  listElement.onpointerdown = event => {
    const handle = event.target.closest('[data-drag-handle]');
    if (!handle || handle.disabled || !event.isPrimary || event.button !== 0) return;
    active = { row: handle.closest('[data-media-id]'), pointer: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY };
    handle.setPointerCapture(event.pointerId);
  };
  listElement.onpointermove = event => {
    if (active?.pointer !== event.pointerId) return;
    active.x = event.clientX;
    active.y = event.clientY;
    if (!active.moved && Math.hypot(active.x - active.startX, active.y - active.startY) < 6) return;
    active.moved = true;
    active.row.classList.add('dragging');
    updateTarget();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(autoScroll);
  };
  const finish = event => {
    if (active?.pointer !== event.pointerId) return;
    const { row, target } = active;
    cancelAnimationFrame(frame);
    active = undefined;
    row.classList.remove('dragging');
    target?.classList.remove('drop-target');
    if (event.type === 'pointerup' && target) moveMedia(kind, row.dataset.mediaId, target.dataset.mediaId);
  };
  listElement.onpointerup = listElement.onpointercancel = listElement.onlostpointercapture = finish;
  listElement.onkeydown = event => {
    if (!event.target.matches('[data-drag-handle]') || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const row = event.target.closest('[data-media-id]');
    const before = ['ArrowUp', 'ArrowLeft'].includes(event.key);
    const target = before ? row.previousElementSibling : row.nextElementSibling;
    if (!target) return;
    event.preventDefault();
    moveMedia(kind, row.dataset.mediaId, target.dataset.mediaId, true);
  };
}

function bindMedia(kind) {
  bindUpload(kind);
  const list = $('[data-media-list]');
  bindReorder(kind, list);
  const refresh = () => {
    list.innerHTML = trackRows(visibleMedia('track'));
    $('#reorder-hint').textContent = canReorder('track')
      ? '⠿를 끌어 재생 순서를 바꿀 수 있습니다.'
      : '검색과 표시 정렬은 재생 순서를 바꾸지 않습니다. 이동하려면 검색을 지우고 앨범 순서를 선택하세요.';
    updateSelection(kind);
  };
  list.onchange = event => {
    if (!event.target.matches('[data-check]')) return;
    const { checked, dataset } = event.target;
    if (checked) selected[kind].add(dataset.check);
    else selected[kind].delete(dataset.check);
    updateSelection(kind);
  };
  list.onclick = async event => {
    const remove = event.target.closest('[data-delete]');
    const playButton = event.target.closest('[data-play]');
    const renameButton = event.target.closest('[data-rename]');
    if (remove) deleteMedia(kind, new Set([remove.dataset.delete]));
    if (playButton) {
      const track = state.tracks.find(item => item.id === playButton.dataset.play);
      try {
        if (track.drive && !track.listenUrl) track.listenUrl = await studioDrive.trackSource(track);
        if (state.tracks.includes(track) && isMediaOpen(state, 'track')) play(track.id, track.listenUrl || track.src);
      } catch (error) {
        mediaErrors.set(state, error.message);
        render();
      }
    }
    if (renameButton) {
      const track = state.tracks.find(item => item.id === renameButton.dataset.rename);
      trackRename = { id: track.id, value: trackTitle(track) };
      refresh();
      $('#track-title').focus();
      $('#track-title').select();
    }
    if (event.target.closest('[data-cancel-rename]')) closeRename();
  };
  function closeRename() {
    const id = trackRename.id;
    trackRename = undefined;
    refresh();
    list.querySelector(`[data-rename="${CSS.escape(id)}"]`)?.focus();
  }
  $('#all').onchange = event => {
    for (const item of visibleMedia(kind)) {
      if (event.target.checked) selected[kind].add(item.id);
      else selected[kind].delete(item.id);
    }
    updateSelection(kind);
  };
  $('.batch-delete').onclick = () => deleteMedia(kind, new Set(selected[kind]));
  if (kind === 'photo') {
    $('#defaultPhoto').onclick = () => {
      state.photos.push({ src: '../backgrounds/nature.webp', id: crypto.randomUUID(), user: false });
      mediaUpdated(state, kind);
    };
    updateSelection(kind);
    return;
  }
  $('#search').oninput = event => { search = event.target.value; refresh(); };
  $('#sort').onchange = event => { sort = event.target.value; refresh(); };
  $('#defaultMusic').onclick = () => play('default', 'track0.wav');
  list.oninput = event => {
    if (event.target.id !== 'track-title') return;
    trackRename.value = event.target.value;
    event.target.setCustomValidity('');
  };
  list.onsubmit = event => {
    if (!event.target.matches('.track-title-form')) return;
    event.preventDefault();
    const field = event.target.querySelector('#track-title');
    const title = field.value.trim();
    if (!title) {
      field.setCustomValidity('곡 제목을 입력해 주세요.');
      field.reportValidity();
      return;
    }
    const track = state.tracks.find(item => item.id === trackRename.id);
    const id = track.id;
    if (title !== trackTitle(track)) track.displayTitle = title;
    trackRename = undefined;
    mediaUpdated(state, kind);
    sc.querySelector(`[data-rename="${CSS.escape(id)}"]`)?.focus();
  };
  list.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !event.target.closest('.track-title-form')) return;
    event.preventDefault();
    closeRename();
  });
  refresh();
}

function play(id, src) {
  const audio = $('#audio');
  if (playing === id && !audio.paused) {
    audio.pause();
    playing = undefined;
  } else {
    audio.src = src;
    playing = id;
    audio.play().catch(() => {
      if (playing !== id) return;
      playing = undefined;
      if (isMediaOpen(state, 'track')) render();
    });
  }
  if (isMediaOpen(state, 'track')) render();
}

$('#audio').onended = () => {
  playing = undefined;
  if (isMediaOpen(state, 'track')) render();
};
