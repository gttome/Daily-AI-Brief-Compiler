(() => {
  const panel = document.querySelector('[data-private-article-audio]');
  if (!panel || !panel.dataset.manifest) return;
  const form = panel.querySelector('form');
  const input = form.querySelector('input');
  const status = panel.querySelector('[role=status]');
  const list = panel.querySelector('ol');
  const lock = panel.querySelector('[data-lock]');
  const url = new URL(panel.dataset.manifest, location.href);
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
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const attempt = ++epoch;
    let code = input.value.trim();
    input.value = '';
    status.textContent = 'Unlocking…';
    try {
      if (!/^[A-Za-z0-9_-]{43}$/.test(code)) throw Error('Invalid key');
      const catalog = await (await fetchFile(url)).json();
      const date = panel.dataset.edition;
      if (![1,2].includes(catalog.version) || catalog.edition !== date || catalog.tracks.length !== 6) throw Error('Incorrect edition');
      let material = decode(code);
      if (catalog.version === 2) {
        const curve = {name:'ECDH',namedCurve:'P-256'};
        const owner = await crypto.subtle.importKey('jwk',{...catalog.recipient,d:code},curve,false,['deriveBits']);
        const sender = await crypto.subtle.importKey('raw',decode(catalog.sender),curve,false,[]);
        material = await crypto.subtle.deriveBits({name:'ECDH',public:sender},owner,256);
      }
      code = '';
      const secret = await crypto.subtle.importKey('raw',material,'HKDF',false,['deriveKey']);
      const key = await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:decode(catalog.salt),
        info:bytes('brief-audio-v1/' + date)}, secret, {name:'AES-GCM',length:256}, false, ['decrypt']);
      const decrypt = (data, label) => crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),
        additionalData:bytes(date + '/' + label)}, key, data.slice(12));
      await decrypt(decode(catalog.check), 'check');
      if (attempt !== epoch) return;
      form.hidden = true;
      lock.hidden = false;
      const available = catalog.tracks.filter(track => track.size > 0).length;
      status.textContent = available === 6 ? 'Six articles unlocked.' : available + ' of 6 articles available.';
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
  });
  lock.addEventListener('click', () => { reset(); input.focus(); });
  window.addEventListener('pagehide', reset);
})();
