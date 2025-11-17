// Shared script for MUJ Lost & Found demo
(function(){
  'use strict';
  const STORAGE_KEY = 'muj_lf_items';
  const USER_KEY = 'muj_user';

  function readItems(){
    try{ return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }catch(e){return []}
  }
  function writeItems(items){ localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  function getUser(){ try{ return JSON.parse(localStorage.getItem(USER_KEY)); }catch(e){return null} }
  function setUser(u){ localStorage.setItem(USER_KEY, JSON.stringify(u)); }

  function showToast(msg,ms=3000){
    const wrap = document.getElementById('toastWrap'); if(!wrap) return; const t = document.createElement('div'); t.className='toast'; t.textContent = msg; wrap.appendChild(t);
    requestAnimationFrame(()=> t.classList.add('show'));
    setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>wrap.removeChild(t),260); }, ms);
  }

  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

  document.addEventListener('DOMContentLoaded', ()=>{
    const page = document.body.dataset.page || '';

    // Home hero animation
    if(page === 'index'){ initHeroTypewriter(); }

    if(page === 'report'){
      initReportPage();
    } else if(page === 'browse'){
      initBrowsePage();
    } else if(page === 'dashboard'){
      initDashboard();
    }

    // user badge removed: site runs without sign-in UI

    // keyboard shortcuts: 'n' -> report, 'b' -> browse
    document.addEventListener('keydown', (ev)=>{
      if(ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return; // avoid typing interference
      if(ev.key === 'n') { window.location.href = 'report.html'; }
      if(ev.key === 'b') { window.location.href = 'browse.html'; }
    });

    // persistent small help tooltip for keyboard shortcuts (dismissible)
    try{
      const HELP_KEY = 'muj_help_dismissed';
      if(!localStorage.getItem(HELP_KEY)){
        const help = document.createElement('div'); help.className='shortcut-help';
        help.innerHTML = '<span class="kbd">N</span> Report &nbsp; <span class="kbd">B</span> Browse <button aria-label="Dismiss shortcuts">×</button>';
        const btn = help.querySelector('button'); btn.addEventListener('click', ()=>{ localStorage.setItem(HELP_KEY, '1'); help.remove(); });
        document.body.appendChild(help);
      }
    }catch(e){ /* ignore */ }

    // Background blur toggle: wire any toggle buttons on the page
    try{
      const TOGGLE_KEY = 'muj_bg_disabled';
      const applyState = (disabled) => {
        if(disabled) document.body.classList.add('bg-disabled'); else document.body.classList.remove('bg-disabled');
        // update all toggle buttons on the page
        document.querySelectorAll('#bgToggle').forEach(btn => { btn.setAttribute('aria-pressed', disabled ? 'true' : 'false'); btn.textContent = disabled ? 'Background: Off' : 'Background'; });
      };
      const saved = localStorage.getItem('muj_bg_disabled');
      const initialDisabled = saved === '1';
      applyState(initialDisabled);

      // delegate click — buttons may exist multiple times across pages
      document.addEventListener('click', (ev)=>{
        const b = ev.target.closest && ev.target.closest('#bgToggle');
        if(!b) return;
        const cur = document.body.classList.contains('bg-disabled');
        const next = !cur;
        localStorage.setItem(TOGGLE_KEY, next ? '1' : '0');
        applyState(next);
        showToast(next ? 'Background disabled' : 'Background enabled');
      });
    }catch(e){ /* ignore if DOM not ready or localStorage disabled */ }
  });

  /* ---------- Report page ---------- */
  function initReportPage(){
    const form = document.getElementById('reportForm');
    if(!form) return;
    let droppedFiles = [];
    const typeToggle = document.querySelectorAll('input[name="type"]');
    const previewWrap = document.getElementById('previewWrap');
    const imgInput = document.getElementById('photo');
    const dropArea = document.getElementById('dropArea');

    // prefill type from query
    const params = new URLSearchParams(window.location.search);
    const qtype = params.get('type'); if(qtype){ const t = Array.from(typeToggle).find(i=>i.value===qtype); if(t) t.checked = true }

    function showPreviews(files){
      previewWrap.innerHTML = '';
      const list = Array.from(files || []).slice(0,6);
      list.forEach((f, i)=>{
        const url = typeof f === 'string' ? f : URL.createObjectURL(f);
        const tile = document.createElement('div'); tile.className = 'preview-tile'; tile.dataset.index = i; tile.draggable = true; tile.tabIndex = 0;
        const img = document.createElement('img'); img.src = url; img.className='preview-img'; img.alt = `preview-${i}`;
        const handle = document.createElement('button'); handle.className = 'drag-handle'; handle.setAttribute('aria-label','reorder'); handle.title = 'Drag to reorder — use Left/Right arrows to move'; handle.innerHTML = '&#9776;';
        // attach drag handlers to tile (drag initiated from handle is also fine)
        tile.addEventListener('dragstart', (ev)=>{ ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', tile.dataset.index); tile.classList.add('dragging'); });
        tile.addEventListener('dragend', ()=>{ tile.classList.remove('dragging'); });
        tile.addEventListener('dragover', (ev)=>{ ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; tile.classList.add('drag-over'); });
        tile.addEventListener('dragleave', ()=> tile.classList.remove('drag-over'));
        tile.addEventListener('drop', (ev)=>{
          ev.preventDefault(); tile.classList.remove('drag-over');
          const from = parseInt(ev.dataTransfer.getData('text/plain'), 10);
          const to = parseInt(tile.dataset.index, 10);
          if(Number.isFinite(from) && Number.isFinite(to) && from !== to){
            const arr = Array.from(droppedFiles || []);
            const [moved] = arr.splice(from,1);
            arr.splice(to,0,moved);
            droppedFiles = arr;
            showPreviews(droppedFiles);
          }
        });

        tile.appendChild(img);
        tile.appendChild(handle);

        // keyboard-accessible reordering: Left/Right arrows move the tile
        tile.addEventListener('keydown', (ev)=>{
          if(ev.key === 'ArrowLeft' || ev.key === 'ArrowRight'){
            ev.preventDefault();
            const dir = ev.key === 'ArrowLeft' ? -1 : 1;
            const from = parseInt(tile.dataset.index, 10);
            const to = from + dir;
            const arr = Array.from(droppedFiles || []);
            if(to < 0 || to >= arr.length) return;
            const [moved] = arr.splice(from,1);
            arr.splice(to,0,moved);
            droppedFiles = arr;
            showPreviews(droppedFiles);
            // focus the moved tile after re-render
            setTimeout(()=>{
              const newTile = previewWrap.querySelector(`.preview-tile[data-index="${to}"]`);
              if(newTile) newTile.focus();
            }, 40);
          }
        });
        previewWrap.appendChild(tile);
      });
    }

    imgInput.addEventListener('change', (e)=>{
      droppedFiles = Array.from(e.target.files || []);
      showPreviews(droppedFiles);
    });

    // drag & drop handling
    if(dropArea){
      ['dragenter','dragover'].forEach(ev=> dropArea.addEventListener(ev, (e)=>{ e.preventDefault(); e.stopPropagation(); dropArea.classList.add('dragover'); }));
      ['dragleave','drop','dragend'].forEach(ev=> dropArea.addEventListener(ev, (e)=>{ e.preventDefault(); e.stopPropagation(); dropArea.classList.remove('dragover'); }));
      dropArea.addEventListener('drop', (e)=>{
        const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        if(files.length){ droppedFiles = files; showPreviews(droppedFiles); }
      });
      // clicking dropArea should open file chooser (input is full overlay)
    }

    form.addEventListener('submit', (ev)=>{
      ev.preventDefault();
      // show spinner on submit
      const submitBtn = form.querySelector('button[type="submit"]');
      const origText = submitBtn.textContent;
      submitBtn.disabled = true; submitBtn.innerHTML = 'Submitting <span class="spinner" aria-hidden="true"></span>';
      const fd = new FormData(form);
      const item = {
        id: uid(),
        type: fd.get('type') || 'lost',
        category: fd.get('category') || 'Other',
        title: fd.get('title') || '',
        datetime: fd.get('datetime') || new Date().toISOString(),
        location: fd.get('location') || '',
        description: fd.get('description') || '',
        photos: [],
        contact: fd.get('contact') || '',
        createdAt: new Date().toISOString(),
        returned: false
      };
      // prefer droppedFiles if present
      const files = (droppedFiles && droppedFiles.length) ? droppedFiles : fd.getAll('photo');

      // helper to read a File as DataURL returning a Promise
      function readFileAsDataURL(file){
        return new Promise((resolve, reject)=>{
          if(!file || !file.size) return resolve(null);
          const r = new FileReader();
          r.onload = ()=> resolve(r.result);
          r.onerror = ()=> reject(new Error('Failed to read file'));
          r.readAsDataURL(file);
        });
      }

      // read all files, then save once
      const toRead = Array.from(files || []).filter(f=>f && f.size);
      if(toRead.length === 0){
        saveItem(item);
        submitBtn.disabled = false; submitBtn.innerHTML = origText;
        return;
      }

      Promise.all(toRead.map(readFileAsDataURL)).then(results=>{
        results.forEach(d=>{ if(d) item.photos.push(d); });
        saveItem(item);
      }).catch(err=>{
        console.error('Error reading files', err);
        showToast('Error reading photos — report saved without images');
        saveItem(item);
      }).finally(()=>{
        // re-enable button briefly (saveItem will redirect)
        setTimeout(()=>{ submitBtn.disabled = false; submitBtn.innerHTML = origText; }, 800);
      });
    });

    function saveItem(item){
      const items = readItems(); items.unshift(item); writeItems(items);
      showToast('Report saved');
      setTimeout(()=> window.location.href = 'browse.html', 900);
    }
  }

  /* ---------- Browse page ---------- */
  function initBrowsePage(){
    const listWrap = document.getElementById('listWrap');
    const search = document.getElementById('q');
    const category = document.getElementById('filterCategory');
    const dateFrom = document.getElementById('dateFrom');
    const dateTo = document.getElementById('dateTo');
    const sort = document.getElementById('sortBy');

    function render(){
      const items = readItems();
      const q = (search && search.value || '').toLowerCase().trim();
      const cat = category && category.value;
      const from = dateFrom && dateFrom.value;
      const to = dateTo && dateTo.value;
      const s = sort && sort.value;

      let out = items.slice();
      if(q) out = out.filter(i => (i.title + ' ' + i.description + ' ' + i.location).toLowerCase().includes(q));
      if(cat && cat!=='all') out = out.filter(i=>i.category===cat);
      if(from) out = out.filter(i=> new Date(i.datetime) >= new Date(from));
      if(to) out = out.filter(i=> new Date(i.datetime) <= new Date(to));
      if(s==='new') out.sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
      if(s==='old') out.sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt));

      listWrap.innerHTML = '';
      if(out.length===0){ listWrap.innerHTML = '<p class="muted">No items found. Try changing filters or report an item.</p>'; return; }
      out.forEach((it, idx)=> renderCard(it, idx));
      renderChips();
    }

    function renderCard(item, idx){
      const el = document.createElement('div'); el.className='item-card card animate-in';
      const img = document.createElement('img'); img.alt = item.title || 'item'; img.src = item.photos && item.photos[0] || 'IMG_2542.jpg'; el.appendChild(img);
      // open lightbox when clicking the thumbnail
      img.style.cursor = 'pointer'; img.addEventListener('click', ()=> openLightbox(item.photos && item.photos[0] || img.src));
      const h = document.createElement('h4'); h.textContent = item.title || (item.category + ' • ' + item.type); h.style.margin='10px 0 6px'; el.appendChild(h);
      const p = document.createElement('div'); p.className='muted'; p.textContent = item.location + ' • ' + new Date(item.datetime).toLocaleString(); el.appendChild(p);
      const meta = document.createElement('div'); meta.className='item-meta'; const badge = document.createElement('span'); badge.className='badge'; badge.textContent = item.type.toUpperCase(); meta.appendChild(badge);
      const small = document.createElement('div'); small.className='small-muted'; small.textContent = item.category; meta.appendChild(small); el.appendChild(meta);
      const actions = document.createElement('div'); actions.className='card-actions';
      const view = document.createElement('button'); view.className='small-btn'; view.textContent='View'; view.addEventListener('click', ()=> openModal(item));
      const del = document.createElement('button'); del.className='small-btn'; del.textContent='Delete'; del.addEventListener('click', ()=>{
        if(!confirm('Delete this report?')) return;
        const all = readItems().filter(x=>x.id!==item.id); writeItems(all);
        // show undo toast
        const wrap = document.getElementById('toastWrap'); const t = document.createElement('div'); t.className='toast'; t.innerHTML = 'Deleted — <button class="action" aria-label="Undo delete">Undo</button>';
        wrap.appendChild(t); requestAnimationFrame(()=> t.classList.add('show'));
        const undoBtn = t.querySelector('.action'); const backup = item;
        undoBtn.addEventListener('click', ()=>{ const items = readItems(); items.unshift(backup); writeItems(items); render(); t.classList.remove('show'); setTimeout(()=>wrap.removeChild(t),260); showToast('Restored'); });
        setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>{ try{ wrap.removeChild(t) }catch(e){} },260) }, 6000);
        render();
      });
      const claim = document.createElement('button'); claim.className='small-btn'; claim.textContent='Claim'; claim.addEventListener('click', ()=> claimItem(item));
      actions.appendChild(view); actions.appendChild(claim); actions.appendChild(del); el.appendChild(actions);
      listWrap.appendChild(el);
      // staggered entrance
      setTimeout(()=> el.classList.add('show'), 80 * idx);
    }

    function openModal(item){
      // improved modal with lightbox support
      const modal = document.getElementById('modal'); const body = document.getElementById('modalBody');
      body.innerHTML = '';
      const title = document.createElement('h3'); title.textContent = item.title; body.appendChild(title);
      const meta = document.createElement('p'); meta.className='small-muted'; meta.textContent = `${item.category} • ${item.location} • ${new Date(item.datetime).toLocaleString()}`; body.appendChild(meta);
      const desc = document.createElement('p'); desc.textContent = item.description; body.appendChild(desc);
      if(item.photos && item.photos.length){ const wrap = document.createElement('div'); wrap.style.display='flex';wrap.style.gap='8px'; item.photos.forEach(src=>{ const i = document.createElement('img'); i.src=src; i.style.width='140px'; i.style.height='120px'; i.style.objectFit='cover'; i.style.borderRadius='8px'; i.style.cursor='pointer'; i.addEventListener('click', ()=> openLightbox(src)); wrap.appendChild(i) }); body.appendChild(wrap); }
      modal.classList.remove('modal-hidden');
    }

    function openLightbox(src){
      const lb = document.createElement('div'); lb.className='lightbox';
      const img = document.createElement('img'); img.src = src; img.alt = 'preview'; lb.appendChild(img);
      const close = document.createElement('button'); close.className='close'; close.textContent='Close';
      // close handler with animate-out
      const doClose = ()=>{
        lb.classList.remove('show'); lb.classList.add('hide');
        lb.removeEventListener('click', onOverlayClick);
        document.removeEventListener('keydown', onKey);
        setTimeout(()=>{ try{ document.body.removeChild(lb); }catch(e){} }, 260);
      };
      close.addEventListener('click', doClose);
      lb.appendChild(close);

      // clicking outside the image closes the lightbox
      const onOverlayClick = (ev)=>{ if(ev.target === lb) doClose(); };
      lb.addEventListener('click', onOverlayClick);

      // close on Escape
      const onKey = (ev)=>{ if(ev.key === 'Escape') doClose(); };
      document.addEventListener('keydown', onKey);

      document.body.appendChild(lb);
      // trigger show animation
      requestAnimationFrame(()=> lb.classList.add('show'));
    }

    function escapeHtml(s){ return String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

    function claimItem(item){
      const contact = prompt('If you are the owner, enter your contact info (email or phone) so the reporter can reach you:');
      if(!contact) return; const items = readItems(); const found = items.find(i=>i.id===item.id); if(found){ found.returned = true; found.claimContact = contact; writeItems(items); showToast('Claim submitted — contact details stored'); render(); }
    }

    // wire filters
    [search, category, dateFrom, dateTo, sort].forEach(el=>{ if(el) el.addEventListener('input', render); });
    // chips container
    const chipsWrap = document.getElementById('filterChips');
    function renderChips(){
      if(!chipsWrap) return;
      chipsWrap.innerHTML = '';
      const qv = (search && search.value || '').trim();
      const catv = (category && category.value) || 'all';
      if(qv){ const c = makeChip('Search: ' + qv, ()=>{ search.value=''; render(); }); chipsWrap.appendChild(c); }
      if(catv && catv !== 'all'){ const c = makeChip(catv, ()=>{ category.value='all'; render(); }); chipsWrap.appendChild(c); }
    }
    function makeChip(text, onRemove){
      const el = document.createElement('div'); el.className='chip enter';
      const span = document.createElement('span'); span.textContent = text; span.style.fontWeight = '700'; el.appendChild(span);
      const rem = document.createElement('button'); rem.className='remove'; rem.innerHTML='×'; rem.setAttribute('aria-label','remove');
      rem.addEventListener('click', ()=>{
        // trigger leave animation then call onRemove after transition
        el.classList.add('leave');
        // give the browser a tick to apply class
        requestAnimationFrame(()=>{
          el.classList.add('removing');
        });
        el.addEventListener('transitionend', function te(ev){ if(ev.propertyName==='opacity'){ el.removeEventListener('transitionend', te); try{ el.remove(); }catch(e){}; onRemove(); } });
      });
      el.appendChild(rem);
      requestAnimationFrame(()=> el.classList.add('show'));
      return el;
    }
    document.getElementById('closeModal')?.addEventListener('click', ()=> document.getElementById('modal').classList.add('modal-hidden'));

    // initial render
    render();
  }

  /* ---------- Dashboard ---------- */
  function initDashboard(){
    const wrap = document.getElementById('dashboardList'); const user = getUser();
    if(!user){ wrap.innerHTML = '<p class="muted">No user selected — use "Report an Item" to create reports or continue as Guest from Home.</p>'; return; }
    const items = readItems().filter(i=> i.contact === user.contact || i.contact === user.name || i.reporterId === user.id);
    if(items.length===0){ wrap.innerHTML = '<p class="muted">No reports yet. Use "Report an Item" to create one.</p>'; return; }
    wrap.innerHTML = '';
    items.forEach(it=>{
      const row = document.createElement('div'); row.className='report-row card';
      const img = document.createElement('img'); img.src = it.photos && it.photos[0] || 'IMG_2542.jpg'; row.appendChild(img);
      const col = document.createElement('div'); col.style.flex='1';
      const title = document.createElement('div'); title.textContent = it.title || it.category + ' • ' + it.type; title.style.fontWeight='700'; col.appendChild(title);
      const meta = document.createElement('div'); meta.className='small-muted'; meta.textContent = it.location + ' • ' + new Date(it.datetime).toLocaleString(); col.appendChild(meta);
      row.appendChild(col);
      const actions = document.createElement('div'); actions.style.display='flex'; actions.style.gap='8px';
      const del = document.createElement('button'); del.className='small-btn'; del.textContent='Delete'; del.addEventListener('click', ()=>{ if(confirm('Delete this report?')){ const all=readItems().filter(x=>x.id!==it.id); writeItems(all); row.remove();
          // show undo toast
          const wrap = document.getElementById('toastWrap'); const t = document.createElement('div'); t.className='toast'; t.innerHTML = 'Deleted — <button class="action" aria-label="Undo delete">Undo</button>';
          wrap.appendChild(t); requestAnimationFrame(()=> t.classList.add('show'));
          const undoBtn = t.querySelector('.action'); const backup = it; undoBtn.addEventListener('click', ()=>{ const items = readItems(); items.unshift(backup); writeItems(items); render(); t.classList.remove('show'); setTimeout(()=>wrap.removeChild(t),260); showToast('Restored'); });
          setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>{ try{ wrap.removeChild(t) }catch(e){} },260) }, 6000);
        } });
      actions.appendChild(del);
      row.appendChild(actions);
      wrap.appendChild(row);
    });
  }

  /* ---------- Home hero typewriter ---------- */
  function initHeroTypewriter(){
    const el = document.getElementById('heroType'); if(!el) return;
    const phrases = ['Swift reporting', 'Smart matching', 'Easy returns'];
    let idx = 0, pos = 0, forward = true;
    const span = document.createElement('span'); span.className='typewriter'; el.appendChild(span);
    const cursor = document.createElement('span'); cursor.className='cursor'; span.appendChild(cursor);
    function step(){
      const txt = phrases[idx];
      span.textContent = txt.slice(0, pos);
      span.appendChild(cursor);
      if(forward){ pos++; if(pos > txt.length){ forward=false; setTimeout(step, 900); return; } }
      else { pos--; if(pos < 0){ forward=true; idx = (idx+1)%phrases.length; pos=0; } }
      setTimeout(step, forward ? 80 : 30);
    }
    step();
  }

  // Expose helpers to global for small pages
  window.mujLF = {readItems, writeItems, setUser, getUser, showToast};
})();