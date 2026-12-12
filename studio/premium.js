function isPremium() {
  return document.querySelector('#concept').value === 'a';
}

const studioGlyphs = {
  record: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 6a6 6 0 0 1 6 6M12 18a6 6 0 0 1-6-6"/>',
  album: '<rect x="5" y="4" width="15" height="15" rx="3"/><path d="M3 8v10a3 3 0 0 0 3 3h10m-7-6 3-4 2.5 3 1.5-2 2 3"/><circle cx="15.5" cy="8" r=".6"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  music: '<path d="M9 18V6l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
  arrow: '<path d="m10 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
  play: '<path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  close: '<path d="m7 7 10 10M17 7 7 17"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  notice: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.5v2.5H14zm4 0h2.5v2.5H18zm-4 4h2.5v2.5H14zm4 0h2.5v2.5H18z"/>',
  trash: '<path d="M4 7h16M9.5 7V4.8a.8.8 0 0 1 .8-.8h3.4a.8.8 0 0 1 .8.8V7m-8 0 .8 12a1.6 1.6 0 0 0 1.6 1.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-12M10 11v6m4-6v6"/>'
};

function studioIcon(name) {
  return `<svg class="studio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${studioGlyphs[name]}</svg>`;
}

function showStudioMessage({ title, message, detail = message, action, cancel }, onAccept = () => {}) {
  const dialog = document.querySelector('#studio-dialog');
  if (!isPremium() || typeof dialog.showModal !== 'function') {
    if (cancel) {
      if (window.confirm(message)) onAccept();
    } else {
      window.alert(message);
    }
    return;
  }
  if (dialog.open) return;
  dialog.querySelector('.dialog-icon').innerHTML = studioIcon('notice');
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = detail;
  const cancelButton = dialog.querySelector('[value="cancel"]');
  const acceptButton = dialog.querySelector('[value="accept"]');
  cancelButton.hidden = !cancel;
  cancelButton.textContent = cancel || '';
  acceptButton.textContent = action;
  dialog.returnValue = '';
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'accept') onAccept();
  }, { once: true });
  dialog.showModal();
  (cancel ? cancelButton : acceptButton).focus();
}
