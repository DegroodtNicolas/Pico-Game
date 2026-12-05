// Service worker registration, offline-readiness and update handling.
// status: 'unsupported' | 'dev' | 'caching' | 'ready'
let status = 'caching';
let updateWorker = null;
const listeners = new Set();

export const getPwaState = () => ({ status, update: !!updateWorker });

export function onPwaChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function set(next) {
  status = next.status ?? status;
  if ('update' in next) updateWorker = next.update;
  listeners.forEach((fn) => fn(getPwaState()));
}

/** Ask the worker whether every precached file is in the cache. */
function askReady(worker) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => resolve(!!e.data?.ready);
    worker.postMessage({ type: 'GET_STATUS' }, [channel.port2]);
    setTimeout(() => resolve(false), 4000);
  });
}

export function applyUpdate() {
  updateWorker?.postMessage({ type: 'SKIP_WAITING' });
}

export async function initPwa() {
  if (!import.meta.env.PROD) return set({ status: 'dev' });
  if (!('serviceWorker' in navigator)) return set({ status: 'unsupported' });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !updateWorker) return; // first install also fires this: no reload then
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'CACHE_READY') set({ status: 'ready' });
  });

  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    const trackUpdate = (worker) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) set({ update: worker });
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) set({ update: reg.waiting });
    reg.addEventListener('updatefound', () => reg.installing && trackUpdate(reg.installing));

    const ready = await navigator.serviceWorker.ready;
    if (ready.active && (await askReady(ready.active))) set({ status: 'ready' });
  } catch {
    set({ status: 'unsupported' });
  }
}
