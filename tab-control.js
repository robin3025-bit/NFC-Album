// Duplicate-tab coordination is optional and never blocks the album viewer.
export function coordinateAlbumTabs(albumId) {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(albumId) || !("BroadcastChannel" in window)) return;
  try {
    const channel = new BroadcastChannel("nfc-album-viewer-v1:" + location.pathname.replace(/(?:index\.html)?$/, "") + ":" + albumId);
    const id = crypto.randomUUID();
    const started = Date.now();
    let active = true;
    let timer;
    channel.onmessage = ({ data }) => {
      if (!active || !data || data.id === id) return;
      if (data.type === "probe") {
        channel.postMessage({ type: "ack", id, started, target: data.id });
      } else if (data.type === "ack" && data.target === id &&
        (data.started < started || (data.started === started && data.id < id))) {
        active = false;
        clearTimeout(timer);
        channel.close();
        window.close();
      }
    };
    channel.postMessage({ type: "probe", id });
    timer = setTimeout(() => { active = false; channel.onmessage = ({ data }) => {
      if (data?.type === "probe" && data.id !== id) {
        channel.postMessage({ type: "ack", id, started, target: data.id });
      }
    }; }, 950);
    window.addEventListener("pagehide", () => { clearTimeout(timer); channel.close(); }, { once: true });
    window.addEventListener("pageshow", event => {
      if (event.persisted) coordinateAlbumTabs(albumId);
    }, { once: true });
  } catch {
    // The viewer continues independently if tab coordination is unavailable.
  }
}
