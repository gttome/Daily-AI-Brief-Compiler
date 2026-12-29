(() => {
  const panel = document.querySelector('[data-private-article-audio]');
  if (!panel) return;
  const form = panel.querySelector('form');
  const input = form.querySelector('input');
  const status = panel.querySelector('[role=status]');
  const list = panel.querySelector('ol');
  const lock = panel.querySelector('[data-lock]');
  const url = panel.dataset.manifest ? new URL(panel.dataset.manifest, location.href) : null;
  const recipient = JSON.parse(panel.dataset.recipient);
  const curve = {name:'ECDH',namedCurve:'P-256'};
  const remember = panel.querySelector('[data-remember]');
  const forget = panel.querySelector('[data-forget]');
  const channel = window.BroadcastChannel ? new BroadcastChannel('brief-private-audio-settings') : null;
  const storeId = 'owner:' + recipient.x + ':' + recipient.y;
  function deviceKey(action, value) {
    return new Promise((resolve,reject) => {
      const request = indexedDB.open('brief-private-article-keys',1);
      request.onupgradeneeded = () => request.result.createObjectStore('keys');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('keys', action === 'get' ? 'readonly' : 'readwrite');
        const keys = tx.objectStore('keys');
        let row;
        if (action === 'get') row = keys.get(storeId);
        else if (action === 'save') keys.put(value,storeId);
        else keys.delete(storeId);
        tx.oncomplete = () => { db.close(); resolve(row?.result); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }
  const urls = new Set();
  let epoch = 0;
  const decode = value => Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
  const bytes = text => new TextEncoder().encode(text);
  function reset() {
    epoch++;
    list.querySelectorAll('audio').forEach(audio => { audio.pause(); audio.removeAttribute('src'); audio.load(); });
    list.replaceChildren();
    urls.forEach(value => URL.revokeObjectURL(value));
    urls.clear();
    form.reset();
    form.hidden = false;
    lock.hidden = true;
    status.textContent = '';
  }
  async function fetchFile(resource) {
    const response = await fetch(resource, {credentials:'omit', referrerPolicy:'no-referrer'});
    if (!response.ok) throw Error('File unavailable');
    return response;
  }
  async function enter(code, stored, save) {
    const attempt = ++epoch;
    status.textContent = 'Unlocking…';
    try {
      if (!stored && !/^[A-Za-z0-9_-]{43}$/.test(code)) throw Error('Invalid key');
      const catalog = url ? await (await fetchFile(url)).json() : null;
      const date = panel.dataset.edition;
      if (catalog && (![1,2].includes(catalog.version) || catalog.edition !== date || catalog.tracks.length !== 6)) throw Error('Incorrect edition');
      // Legacy packages use a symmetric code. The reusable editorial credential is a non-exportable ECDH key.
      let secret, owner;
      if (catalog?.version === 1) {
        if (remember) remember.parentElement.hidden = true;
        if (stored) {status.textContent = 'Enter the code for this legacy edition.';return;}
        secret = await crypto.subtle.importKey('raw',decode(code),'HKDF',false,['deriveKey']);
      } else {
        if (catalog && (catalog.recipient.x !== recipient.x || catalog.recipient.y !== recipient.y)) throw Error('Recipient mismatch');
        owner = stored || await crypto.subtle.importKey('jwk',{...recipient,d:code},curve,false,['deriveBits']);
        if (!catalog) {
          // Validate the code against the publisher's recipient even on an edition without recordings.
          const check = await crypto.subtle.generateKey(curve,false,['deriveBits']);
          const publicKey = await crypto.subtle.importKey('jwk',recipient,curve,false,[]);
          const derive = (pub,priv) => crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256);
          const [a,b] = await Promise.all([derive(publicKey,check.privateKey),derive(check.publicKey,owner)]);
          if (!new Uint8Array(a).every((byte,i)=>byte===new Uint8Array(b)[i])) throw Error('Invalid code');
        } else {
          const sender = await crypto.subtle.importKey('raw',decode(catalog.sender),curve,false,[]);
          const material = await crypto.subtle.deriveBits({name:'ECDH',public:sender},owner,256);
          secret = await crypto.subtle.importKey('raw',material,'HKDF',false,['deriveKey']);
        }
      }
      code = '';
      let decrypt;
      if (catalog) {
        const key = await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:decode(catalog.salt),
        info:bytes('brief-audio-v1/' + date)}, secret, {name:'AES-GCM',length:256}, false, ['decrypt']);
        decrypt = (data, label) => crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),
        additionalData:bytes(date + '/' + label)}, key, data.slice(12));
        await decrypt(decode(catalog.check), 'check');
      }
      if (attempt !== epoch) return;
      let saved = Boolean(stored);
      if (owner && !stored && !save && !forget.hidden) {
        await deviceKey('delete'); channel?.postMessage('forget');
      }
      if (owner && !stored && save) {
        try { await deviceKey('save',owner); saved = true; } catch { /* Private storage may be unavailable. */ }
      }
      if (attempt !== epoch) return;
      forget.hidden = !saved;
      if (!catalog) {
        form.hidden = saved;
        status.textContent = saved ? 'This browser is ready for private audio across Briefs.' : 'This browser could not remember your code. Check its site storage settings.';
        return;
      }
      if (attempt !== epoch) return;
      form.hidden = true;
      lock.hidden = false;
      const available = catalog.tracks.filter(track => track.size > 0).length;
      status.textContent = available === 6 ? 'Six articles unlocked.' : available + ' of 6 articles available.';
      if (save && !saved && owner) status.textContent += ' This browser could not remember your code.';
      catalog.tracks.forEach((track,i) => {
        const row = document.createElement('li');
        if (!track.size) {
          row.textContent = track.title + ' — recording unavailable';
          list.append(row);
          return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Load ' + track.title;
        row.append(button);
        list.append(row);
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            const sealed = new Uint8Array(await (await fetchFile(new URL((i+1) + '.bin',url))).arrayBuffer());
            if (sealed.length !== track.size) throw Error('Incomplete track');
            const raw = await decrypt(sealed,String(i+1));
            if (epoch !== attempt) return;
            const src = URL.createObjectURL(new Blob([raw],{type:'audio/mpeg'}));
            urls.add(src);
            const audio = document.createElement('audio');
            audio.controls = true;
            audio.style.maxWidth = '100%';
            audio.src = src;
            const link = document.createElement('a');
            link.href = src;
            link.download = date + '-article-' + (i+1) + '.mp3';
            link.textContent = 'Download MP3';
            row.replaceChildren(document.createTextNode(track.title + ' '),audio,document.createTextNode(' '),link);
          } catch {
            if (epoch === attempt) { button.disabled = false; status.textContent = 'Could not load this track. Try again.'; }
          }
        });
      });
    } catch {
      if (attempt === epoch) status.textContent = 'Could not unlock. Check your code and connection.';
    }
  }
  form.addEventListener('submit',event => {
    event.preventDefault();
    const code = input.value.trim();
    input.value = '';
    enter(code,null,remember ? remember.checked : true);
  });
  async function restore() {
    const before = epoch;
    try {
      const owner = await deviceKey('get');
      if (owner && before === epoch) {
        forget.hidden = false;
        if (url) await enter('',owner,false);
        else {form.hidden=true;status.textContent='This browser is ready for private audio across Briefs.';}
      }
    } catch { /* Manual entry remains available. */ }
  }
  function forgotten() {
    reset(); forget.hidden = true; status.textContent = 'Saved access removed from this browser.';
  }
  forget.addEventListener('click',async () => {
    try { await deviceKey('delete'); forgotten(); channel?.postMessage('forget'); }
    catch { status.textContent = 'Could not remove saved access. Check this browser’s site storage settings.'; }
  });
  if (channel) channel.onmessage = event => { if (event.data === 'forget') forgotten(); };
  restore();
  window.addEventListener('pageshow',event=>{if(event.persisted)restore()});
  lock.addEventListener('click', () => { reset(); input.focus(); });
  window.addEventListener('pagehide', reset);
})();
