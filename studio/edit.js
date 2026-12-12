let editingView=false;let dashboard=false;let savedSnapshot=null;let savedMessage='';const oldRender=render;const oldBind=bind;const oldNav=nav;const oldNext=$('#next').onclick;const oldBack=$('#back').onclick;
function snapshot(){return JSON.stringify(state)}
function changed(){return savedSnapshot!==null&&snapshot()!==savedSnapshot}
function differences(){if(savedSnapshot===null)return [];let saved=JSON.parse(savedSnapshot);return [['앨범 정보',state.title!==saved.title||state.note!==saved.note],['사진',JSON.stringify(state.photos)!==JSON.stringify(saved.photos)],['음악',JSON.stringify(state.tracks)!==JSON.stringify(saved.tracks)],['디자인',state.categoryId!==saved.categoryId||state.themeId!==saved.themeId]].filter(x=>x[1]).map(x=>x[0])}
window.addEventListener('beforeunload',e=>{if(changed()){e.preventDefault();e.returnValue=''}});
function showDashboard(){manager=false;editingView=true;dashboard=true;render();$('#scroll').scrollTop=0}
function editDashboard(){
  const diff=differences();
  const image=albumCover(state);
  const theme=activeTheme(state);
  const sections=[
    ['앨범 정보 수정','앨범 정보'],
    ['사진 수정','사진'],
    ['음악 수정','음악'],
    ['디자인 변경','디자인'],
    ['감상 화면 미리보기']
  ];
  return `<div class="edit-dashboard">
    <h1>${isPremium()?'앨범 수정':'앨범 <em>수정하기.</em>'}</h1>
    <div class="edit-cover">
      ${image?`<img src="${esc(image)}" alt="대표 사진" width="60" height="60">`:'<span class="edit-cover-empty" aria-hidden="true"></span>'}
      <div class="edit-summary">
        <h2>${esc(state.title||'나의 앨범')}</h2>
        <p>사진 ${state.photos.length}장 · 음악 ${state.tracks.length}곡</p>
        <p>${esc(theme?.name||'기본 미리보기')} · ${state.private?'개인용':'공유용'}</p>
      </div>
    </div>
    <nav class="edit-list" aria-label="앨범 수정 메뉴">
      ${sections.map(([label,section],i)=>`<button type="button" data-edit-section="${i}">
        ${isPremium()?`<span class="edit-menu-icon">${studioIcon(['edit','photo','music','album','play'][i])}</span>`:''}
        <span class="edit-label">${label}</span>
        ${diff.includes(section)?'<small class="edit-changed">변경됨</small>':''}
        <span class="edit-arrow" aria-hidden="true">›</span>
      </button>`).join('')}
    </nav>
  </div>`;
}
nav=function(){
  const home=editingView&&dashboard;
  const status=$('#edit-home-status');
  $('#scroll').classList.toggle('edit-home',home);
  status.hidden=!home;

  if(!editingView){
    document.querySelector('footer').classList.remove('edit-footer');
    $('#steps').classList.remove('hidden');
    oldNav();
    return;
  }

  updateDraftControls();
  $('footer').classList.remove('studio-library-footer');
  $('#manage').removeAttribute('aria-current');
  sc.dataset.view=home?'edit-home':names[step];
  const dirty=changed();
  if(home){
    const message=dirty?'저장하지 않은 변경 사항이 있습니다.':savedMessage||'저장됨';
    if(status.textContent!==message)status.textContent=message;
  }else{
    $('#eyebrow').textContent='EDIT / '+['앨범 정보','사진','음악','디자인','미리보기'][step];
    $('#counter').textContent=dirty?'저장 전':'저장됨';
  }
  $('#steps').classList.add('hidden');
  document.querySelector('footer').classList.add('edit-footer');
  $('#back').disabled=false;
  $('#back').textContent=home?'목록':'수정 홈';
  $('#next').textContent='수정 내용 저장';
};
render=function(){sc.querySelector("[data-album-audio]")?.pause();if(!editingView){oldRender();return}nav();sc.className='screen-in';sc.innerHTML=dashboard?editDashboard():[info,photos,music,design,finish][step]();if(dashboard){sc.querySelectorAll('[data-edit-section]').forEach(b=>b.onclick=()=>{dashboard=false;step=+b.dataset.editSection;render();$('#scroll').scrollTop=0})}else{oldBind();if(step===0){sc.querySelector('h1').innerHTML='앨범 <u>정보 수정</u>';sc.querySelector('.desc').textContent='앨범 제목과 소개를 수정하세요.';sc.querySelector('.hero')?.remove()}if(step===4){sc.querySelector('h1').innerHTML='감상 화면 <u>미리보기</u>';sc.querySelector('.desc').textContent='수정한 앨범의 감상 화면입니다.'}}sc.onanimationend=()=>sc.classList.remove('screen-in')};
sc.addEventListener('input',()=>{if(editingView){requestAnimationFrame(nav)}},true);sc.addEventListener('change',()=>{if(editingView){requestAnimationFrame(nav)}},true);
sc.addEventListener('click', event => {
  const shareBtn = event.target.closest('[data-share]');
  if (manager && shareBtn && studioDrive?.openShare) {
    const found = albums.find(item => item.id === shareBtn.dataset.share);
    if (found) studioDrive.openShare({ title: found.title, link: found.link, publicLink: !found.private, badgeText: '내 앨범 · NFC & QR 공유' });
    return;
  }
  const delBtn = event.target.closest('[data-delete]');
  if (manager && delBtn && studioDrive?.remove) {
    const found = albums.find(item => item.id === delBtn.dataset.delete);
    if (!found) return;
    showStudioMessage({
      title: '이 앨범을 삭제할까요?',
      message: `'${found.title}' 앨범을 내 앨범 목록에서 삭제하고 Google Drive 휴지통으로 이동합니다.`,
      detail: '기존 감상 주소와 NFC 키링에서는 더 이상 열리지 않습니다. 원본 사진·음악 파일은 Google Drive에 보존되며, 휴지통에서 30일 이내 복구할 수 있습니다.',
      action: '삭제하기',
      cancel: '취소'
    }, () => studioDrive.run(async () => {
      await studioDrive.remove(found.id);
      if (state.id === found.id) {
        editingView = false;
        dashboard = false;
        savedSnapshot = null;
        state = emptyAlbum();
      }
      render();
    }));
    return;
  }
  const edit = event.target.closest('[data-edit]');
  if (!manager || !edit || !studioDrive) return;
  studioDrive.run(async () => {
    const album = await studioDrive.open(edit.dataset.edit);
    keepCreationForEdit();
    state = album;
    savedSnapshot = snapshot();
    savedMessage = '';
    showDashboard();
  });
});
function openAlbumList(){
  if(editingView&&changed()){
    showStudioMessage({
      title:'수정을 종료할까요?',
      message:'저장하지 않은 수정 내용이 있습니다. 이 화면을 나가시겠습니까?',
      detail:'지금 나가면 저장하지 않은 수정 내용은 사라집니다.',
      action:'저장하지 않고 나가기',
      cancel:'계속 수정'
    },enterAlbumList);
    return;
  }
  enterAlbumList();
}

function enterAlbumList(){
  flushDraft();
  returnToCreation();
  editingView=false;
  dashboard=false;
  savedSnapshot=null;
  manager=true;
  render();
  $('#scroll').scrollTop=0;
}

$('#manage').onclick=openAlbumList;
$('#back').onclick=()=>{
  if(!editingView){oldBack();return}
  if(!dashboard){showDashboard();return}
  openAlbumList();
};
$('#next').onclick=()=>{
  if(!editingView){oldNext();return}
  const validation=albumValidation();
  if(validation){showStudioMessage({title:'앨범을 확인해 주세요',message:validation,action:'확인'});return}
  const save = consent => studioDrive.run(async () => {
    const saved = await studioDrive.save(state, consent);
    savedSnapshot = snapshot();
    savedMessage = '수정 내용을 저장했습니다.';
    await studioDrive.refreshAfterSave();
    showDashboard();
    studioDrive.showLink(saved);
  });
  if (!state.private && [...state.photos, ...state.tracks].some(item => !item.drive || item.pendingUpload)) {
    showStudioMessage({
      title: '추가한 파일을 공유할까요?',
      message: '기존 공개 앨범에 추가한 파일을 링크로 감상할 수 있게 공유합니다.',
      action: '공유하고 저장', cancel: '취소'
    }, () => save(true));
  } else save(false);
};
render();
initializeDraft();