/* PWA glue: service worker registration, update prompt, online/offline indicator.
   Not part of the standalone single-file export. User data stays in IndexedDB and is never cached by the service worker. */
(function () {
  const PWA = window.MCCC_PWA = { reg: null, updateShown: false };
  function bar(worker) {
    if (PWA.updateShown) return; PWA.updateShown = true;
    const el = document.createElement('div'); el.className = 'update-bar'; el.setAttribute('role', 'status'); el.id = 'updateBar';
    el.innerHTML = '<span>มีเวอร์ชันใหม่ของแอป · ข้อมูลของคุณจะไม่หาย</span><button class="btn sm" id="updNow">อัปเดตตอนนี้</button><button class="btn sm" id="updLater">ภายหลัง</button>';
    document.body.appendChild(el);
    el.querySelector('#updLater').onclick = () => { el.remove(); PWA.updateShown = false; };
    el.querySelector('#updNow').onclick = async () => {
      el.querySelector('#updNow').disabled = true;
      try { if (typeof doSaveNow === 'function' && state) await doSaveNow(); } catch (e) {}
      worker.postMessage({ type: 'SKIP_WAITING' });
    };
  }
  function netTag() {
    let t = document.getElementById('offTag');
    if (navigator.onLine) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('span'); t.id = 'offTag'; t.className = 'offline-tag'; t.textContent = 'ออฟไลน์ · ใช้งานได้ ข้อมูลบันทึกในเครื่อง'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  }
  window.addEventListener('online', netTag); window.addEventListener('offline', netTag);
  window.addEventListener('load', () => {
    netTag();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist().catch(() => {}); }); } catch (e) {}
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('./service-worker.js').then(reg => {
      PWA.reg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) bar(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing; if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) bar(w); });
      });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 3600000);
    }).catch(e => console.warn('service worker not registered', e));
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading || !PWA.updateShown) return; reloading = true; location.reload(); });
  });
})();
