// User media stays on this device and is never part of a cloud or JSON backup.
window.GymMedia = (() => {
  let database;
  function connect() {
    if (!database) database = new Promise((resolve,reject) => {
      const request = indexedDB.open('8bitgym-media',1);
      request.onupgradeneeded = () => request.result.createObjectStore('media');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return database;
  }
  async function access(key, files) {
    const db = await connect();
    return new Promise((resolve,reject) => {
      const tx = db.transaction('media', files ? 'readwrite' : 'readonly');
      const store = tx.objectStore('media');
      const req = !files ? store.get(key) : files.length ? store.put(files,key) : store.delete(key);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  async function bind(panel,id,say) {
    const input=panel.querySelector('input');
    const output=panel.querySelector('.local-preview');
    const clear=panel.querySelector('button');
    const message=panel.querySelector('small');
    const urls=[];
    const reset=()=>{
      urls.splice(0).forEach(url=>URL.revokeObjectURL(url));
      output.replaceChildren();
    };
    const show=files=>{
      if(!panel.isConnected) return;
      reset();
      clear.hidden=!files.length;
      files.forEach((file,i)=>{
        const video=file.type.startsWith('video/');
        const item=document.createElement(video?'video':'img');
        item.src=URL.createObjectURL(file);
        urls.push(item.src);
        if(video) {item.controls=true;item.playsInline=true;item.preload='metadata';}
        else item.alt=say('Posisi ','Position ')+(i+1);
        output.appendChild(item);
      });
      if(files.length) panel.open=true;
    };
    panel.releaseMedia=reset;
    const error=()=>{message.textContent=say('Media lokal tidak tersedia. Periksa penyimpanan browser.','Local media unavailable. Check browser storage.');};
    try { show(await access(id)||[]); } catch {error();return;}
    const save=async files=>{
      try { await access(id,files);show(files); }
      catch {error();}
    };
    input.onchange=()=>{
      const files=Array.from(input.files);
      input.value='';
      if(!files.length)return;
      if(files.length>2 || files.some(f=>!/^image\/(png|jpeg|webp|gif)$|^video\/(mp4|webm)$/.test(f.type)) ||
        (files.length>1 && files.some(f=>f.type.startsWith('video/')))){
        message.textContent=say('Pilih satu video atau maksimal dua foto.','Pick one video or up to two photos.');
        return;
      }
      save(files);
    };
    clear.onclick=()=>save([]);
  }
  return {bind};
})();
