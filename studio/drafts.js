const draftScope = 'local';
let draftDatabase;

function openDraftStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nfc-drive-studio-drafts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Draft storage is blocked'));
    request.onsuccess = () => {
      draftDatabase = request.result;
      draftDatabase.onversionchange = () => {
        draftDatabase.close();
        draftDatabase = null;
      };
      resolve();
    };
  });
}

function draftTransaction(mode, run) {
  return new Promise((resolve, reject) => {
    const transaction = draftDatabase.transaction('drafts', mode);
    const request = run(transaction.objectStore('drafts'));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function readDraft() {
  return draftTransaction('readonly', store => store.get(draftScope));
}

function writeDraft(draft) {
  return draftTransaction('readwrite', store => store.put(draft, draftScope));
}

function deleteDraft(id) {
  return draftTransaction('readwrite', store => {
    const request = store.get(draftScope);
    request.onsuccess = () => {
      if (request.result?.id === id) store.delete(draftScope);
    };
    return request;
  });
}
