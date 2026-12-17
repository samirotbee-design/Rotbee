function today(){return new Date().toISOString().slice(0,10);}
function toFa(n){return String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);}

window.Features = {
  gallery: {
    async add() {
      const i = document.getElementById('galleryInput');
      const t = i.value.trim(); if(!t) return;
      const l = await Store.get('gallery') || [];
      l.unshift({text:t,ts:Date.now()});
      await Store.set('gallery', l);
      i.value=''; this.render();
    },
    async remove(k) {
      const l = await Store.get('gallery') || [];
      l.splice(k,1); await Store.set('gallery', l); this.render();
    },
    async render() {
      const el = document.getElementById('galleryList'); if(!el) return;
      const l = await Store.get('gallery') || [];
      if (!l.length) { el.innerHTML='<div class="card" style="text-align:center;color:#9fb0d0;">هنوز نکته‌ای نداری</div>'; return; }
      el.innerHTML = l.map((x,k)=>`<div class="result-card" style="border-right-color:var(--gold);"><div style="display:flex;justify-content:space-between;gap:8px;"><p style="font-size:13px;line-height:1.8;">💎 ${x.text}</p><button onclick="Features.gallery.remove(${k})" style="background:none;border:none;color:#f87171;font-size:16px;cursor:pointer;">✕</button></div><p style="font-size:10px;color:#6a7ea8;margin-top:6px;">${new Date(x.ts).toLocaleDateString('fa-IR')}</p></div>`).join('');
    }
  },
  planner: {
    async add() {
      const i = document.getElementById('todoInput');
      const t = i.value.trim(); if(!t) return;
      const l = await Store.get('todo_' + today()) || [];
      l.push({text:t,done:false});
      await Store.set('todo_' + today(), l);
      i.value=''; this.render();
    },
    async toggle(k) {
      const l = await Store.get('todo_' + today()) || [];
      if(l[k]){ l[k].done = !l[k].done; await Store.set('todo_' + today(), l); this.render(); }
    },
    async render() {
      const el = document.getElementById('todoList'); if(!el) return;
      const l = await Store.get('todo_' + today()) || [];
      if (!l.length) { el.innerHTML='<div class="card" style="text-align:center;color:#9fb0d0;">لیست خالی</div>'; }
      else { el.innerHTML = l.map((x,k)=>`<div class="card" style="display:flex;gap:10px;align-items:center;${x.done?'opacity:.5;':''}"><button onclick="Features.planner.toggle(${k})" style="width:26px;height:26px;border-radius:50%;border:2px solid ${x.done?'#34d399':'var(--gold)'};background:${x.done?'#34d399':'transparent'};color:#081226;font-weight:900;cursor:pointer;flex-shrink:0;">${x.done?'✓':''}</button><p style="flex:1;font-size:13px;${x.done?'text-decoration:line-through;':''}">${x.text}</p></div>`).join(''); }
      const info = document.getElementById('plannerInfo');
      if(info){ const d = l.filter(t=>t.done).length; info.textContent = `امروز: ${toFa(d)} از ${toFa(l.length)} انجام شد`; }
    }
  },
  motivation: {
    async addGratitude() {
      const i = document.getElementById('gratitudeInput');
      const t = i.value.trim(); if(!t) return;
      const l = await Store.get('grat_' + today()) || [];
      l.push({text:t});
      await Store.set('grat_' + today(), l);
      i.value=''; this.renderGratitude();
    },
    async renderGratitude() {
      const el = document.getElementById('gratitudeList'); if(!el) return;
      const l = await Store.get('grat_' + today()) || [];
      el.innerHTML = l.length ? l.map(g=>`<p style="font-size:12px;color:#d7e3ff;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);">🙏 ${g.text}</p>`).join('') : '<p style="font-size:11px;color:#6a7ea8;text-align:center;">هنوز چیزی ننوشتی</p>';
    },
    async saveCommitment() {
      const t = document.getElementById('commitmentInput').value.trim();
      if(!t) return;
      await Store.set('commit_' + today(), {text:t});
      const s = document.getElementById('commitmentSaved');
      if(s){ s.style.display='block'; setTimeout(()=>s.style.display='none',2000); }
    },
    async loadCommitment() {
      const c = await Store.get('commit_' + today());
      const i = document.getElementById('commitmentInput');
      if(i && c && c.text) i.value = c.text;
    }
  },
  bank: {
    render() {
      const el = document.getElementById('bankCats'); if(!el) return;
      if(!window.App || !App.questions || !App.questions.length) { el.innerHTML='<p style="color:#9fb0d0;text-align:center;">سوالات در حال بارگذاری...</p>'; return; }
      const types = [{k:'سنوات',i:'📅',d:'تست‌های سال‌های گذشته'},{k:'موضوعی',i:'📂',d:'بر اساس موضوع درسی'},{k:'تالیفی',i:'✍️',d:'تست‌های تالیفی'}];
      el.innerHTML = types.map(t=>`<button class="bank-cat-btn" onclick="App.goTo('exam')"><span class="bank-cat-ico">${t.i}</span><div style="flex:1;text-align:right;"><b style="color:var(--gold);font-size:14px;">${t.k}</b><p style="font-size:11px;color:#9fb0d0;margin-top:2px;">${t.d}</p></div><span style="color:var(--gold);font-size:20px;">‹</span></button>`).join('');
    }
  },
  calm: {
    _ctx:null, _oscs:[], _med:false, _medT:null, _medS:0,
    _ensureCtx() {
      if(!this._ctx){ const AC = window.AudioContext || window.webkitAudioContext; this._ctx = new AC(); }
      if(this._ctx.state === 'suspended') this._ctx.resume();
      return this._ctx;
    },
    play(type) {
      this.stop();
      const ctx = this._ensureCtx();
      const cfgs = {alpha:{c:200,d:10,g:.15},beta:{c:200,d:20,g:.15},sleep:{c:150,d:4,g:.12}};
      const c = cfgs[type] || cfgs.alpha;
      const master = ctx.createGain(); master.gain.value = c.g; master.connect(ctx.destination);
      [0, c.d].forEach((f,i)=>{
        const osc = ctx.createOscillator(); osc.type='sine'; osc.frequency.value = c.c + f;
        const g = ctx.createGain(); g.gain.value=.5; osc.connect(g);
        if(ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = i===0?-.5:.5; g.disconnect(); g.connect(p); p.connect(master); }
        else { g.connect(master); }
        osc.start(); this._oscs.push(osc);
      });
      if(App.toast) App.toast('🎵 در حال پخش');
    },
    stop() { this._oscs.forEach(o=>{try{o.stop();}catch(e){}}); this._oscs=[]; },
    toggleMed() {
      const btn = document.getElementById('meditationBtn');
      const txt = document.getElementById('meditationText');
      if(!btn) return;
      if(this._med){ this._med=false; clearInterval(this._medT); btn.textContent='شروع مدیتیشن'; if(txt) txt.textContent='من توانمندم...'; return; }
      this._med=true; this._medS=0; btn.textContent='توقف';
      const lines = ['من توانمندم...','من به توانایی‌های خود ایمان دارم...','من مسیر موفقیت را می‌پیمایم...','من در آرامش و تمرکز کامل هستم...','من شایستهٔ بهترین‌ها هستم...','من امروز قدمی به سوی هدفم برمی‌دارم...','من از سختی‌ها قوی‌تر می‌شوم...','من به خودم اعتماد دارم...'];
      this._medT = setInterval(()=>{
        this._medS++;
        if(this._medS >= 40){ this.toggleMed(); if(App.toast) App.toast('🧘 مدیتیشن تمام شد'); return; }
        if(txt) txt.textContent = lines[this._medS % lines.length];
      }, 6000);
      if(txt) txt.textContent = lines[0];
    }
  },
  room: {
    _active:false, _t:null, _sec:1500,
    toggle() {
      const btn = document.getElementById('roomBtn'); if(!btn) return;
      if(this._active){ this._active=false; clearInterval(this._t); btn.textContent='پیوستن به اتاق'; return; }
      this._active=true; this._sec=1500; btn.textContent='خروج از اتاق';
      const cnt = document.getElementById('studyRoomCount'); if(cnt) cnt.textContent = '🟢 ' + toFa(120 + Math.floor(Math.random()*50)) + ' نفر در حال مطالعه';
      const users = document.getElementById('roomUsers');
      if(users) users.innerHTML = ['علی','مریم','حسین','زهرا','سارا'].map(n=>`<div style="display:flex;gap:8px;padding:5px 0;"><span style="width:8px;height:8px;border-radius:50%;background:#34d399;"></span><span style="font-size:12px;color:#d7e3ff;">${n} در حال مطالعه 📖</span></div>`).join('');
      this._t = setInterval(()=>{
        if(this._sec > 0) this._sec--;
        const tm = document.getElementById('roomTimer');
        if(tm){ const m = String(Math.floor(this._sec/60)).padStart(2,'0'); const s = String(this._sec%60).padStart(2,'0'); tm.textContent = toFa(m + ':' + s); }
        if(this._sec === 0){ clearInterval(this._t); this._active=false; if(btn) btn.textContent='پیوستن به اتاق'; if(App.toast) App.toast('⏰ زمان تمام شد'); }
      }, 1000);
    }
  },
  progress: {
    render() {
      const el = document.getElementById('progressChart'); if(!el) return;
      const attempts = JSON.parse(localStorage.getItem('rotbee_attempts') || '[]');
      if(!attempts.length){ el.innerHTML='<p style="color:#9fb0d0;text-align:center;font-size:12.5px;">هنوز آزمونی ندادی</p>'; const h = document.getElementById('progressHistory'); if(h) h.innerHTML=''; return; }
      const last = attempts.slice(-10);
      const max = Math.max(...last.map(a=>a.total),1);
      const bars = last.map((a,i)=>{ const h = Math.round((a.score/max)*60); return `<rect x="${15+i*22}" y="${70-h}" width="16" height="${h}" rx="3" fill="#f5c542" opacity="${0.5+i*0.05}"/>`; }).join('');
      el.innerHTML = `<svg viewBox="0 0 240 90" width="100%" height="90"><line x1="5" y1="70" x2="235" y2="70" stroke="rgba(255,255,255,.2)" stroke-width="1"/>${bars}</svg>`;
      const hist = document.getElementById('progressHistory');
      if(hist) hist.innerHTML = last.slice().reverse().map(a=>`<div class="result-card" style="border-right-color:${a.score/a.total>=0.6?'var(--success)':'var(--danger)'};"><div style="display:flex;justify-content:space-between;align-items:center;"><b style="font-size:13px;color:#fff;">${a.subject||'آزمون'}</b><span style="font-size:14px;font-weight:900;color:var(--gold);">${toFa(a.score)}/${toFa(a.total)}</span></div><p style="font-size:10.5px;color:#6a7ea8;margin-top:4px;">${new Date(a.date).toLocaleDateString('fa-IR')}</p></div>`).join('');
    }
  },
  alarm: {
    open() { document.getElementById('alarmModal').classList.remove('hidden'); },
    close() { document.getElementById('alarmModal').classList.add('hidden'); },
    async save() {
      const h = parseInt(document.getElementById('alarmHour').value);
      const m = parseInt(document.getElementById('alarmMinute').value);
      const l = document.getElementById('alarmLabel').value.trim() || 'زمان مطالعه';
      if(isNaN(h)||h<0||h>23||isNaN(m)||m<0||m>59){ if(App.toast) App.toast('⚠️ زمان نامعتبر'); return; }
      if('Notification' in window && Notification.permission === 'default'){ try { await Notification.requestPermission(); } catch(e){} }
      const list = await Store.get('alarms') || [];
      list.push({h, m, label:l, id:Date.now()});
      await Store.set('alarms', list);
      this.close();
      if(App.toast) App.toast('⏰ الارم تنظیم شد برای ' + String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0'));
    },
    start() {
      if(this._tick) return;
      this._tick = setInterval(async ()=>{
        const n = new Date();
        const list = await Store.get('alarms') || [];
        for(const a of list){
          if(a.h === n.getHours() && a.m === n.getMinutes() && a.lastFired !== today()){
            a.lastFired = today();
            await Store.set('alarms', list);
            if('Notification' in window && Notification.permission === 'granted'){ try { new Notification('رتبه ⏰', {body:a.label}); } catch(e){} }
            if(App.toast) App.toast('⏰ ' + a.label);
          }
        }
      }, 30000);
    }
  },
  help(k) {
    const m = {gallery:'هر نکته‌ای که از تست‌های درست یاد گرفتی اینجا ذخیره کن.',planner:'صبح لیست کارها، شب تیک بزن.',motivation:'صبح و شب شکرگزاری کن. قبل مطالعه تعهدت رو بنویس.',classes:'کلاس‌ها بر اساس بستهٔ خریداری شده باز می‌شن.',bank:'شامل سنوات، موضوعی، تالیفی.',calm:'موزیک فرکانس‌های آلفا/بتا/خواب + مدیتیشن ۴ دقیقه‌ای.',studyRoom:'تایمر مشترک گروهی.',progress:'نمودار روند مطالعه.'};
    if(App.toast) App.toast(m[k] || '');
  },
  classesRender() {
    const el = document.getElementById('classesList'); if(!el) return;
    const u = App.getUser ? App.getUser() : null;
    const plan = u ? u.plan : 'N';
    const classes = [
      {t:'حقوق مدنی - جلد ۱', ty:'PDF', p:'N', s:'12 MB'},
      {t:'حقوق مدنی - جلسه ۱', ty:'ویدیو', p:'V', s:'450 MB'},
      {t:'حقوق جزا - جلسه ۱', ty:'صوت', p:'S', s:'45 MB'},
      {t:'آیین دادرسی مدنی', ty:'PDF', p:'N', s:'8 MB'},
      {t:'حقوق تجارت - جلسه ۱', ty:'ویدیو', p:'V', s:'380 MB'}
    ];
    const ord = {N:0, V:1, S:2};
    el.innerHTML = classes.map(c=>{
      const locked = ord[plan] < ord[c.p];
      return `<div class="card" style="display:flex;align-items:center;gap:10px;${locked?'opacity:.55;':''}"><span style="font-size:24px;">${c.ty==='PDF'?'📄':c.ty==='ویدیو'?'🎬':'🎧'}</span><div style="flex:1;"><b style="font-size:13px;color:#fff;">${c.t}</b><p style="font-size:11px;color:#9fb0d0;margin-top:2px;">${c.ty} • ${c.s}</p></div>${locked?'<span style="font-size:18px;">🔒</span>':'<span style="color:var(--gold);font-size:16px;">▶</span>'}</div>`;
    }).join('');
  },
  init() {
    setTimeout(()=>{
      const qc = document.querySelectorAll('.quick-circle');
      if(qc[0]) qc[0].onclick = ()=>App.goTo('laws');
      if(qc[1]) qc[1].onclick = ()=>App.goTo('classes');
      if(qc[2]) qc[2].onclick = ()=>App.goTo('motivation');
      if(qc[3]) qc[3].onclick = ()=>App.goTo('planner');
      const nv = document.querySelectorAll('.nav-item');
      if(nv[0]) nv[0].onclick = ()=>App.goTo('dashboard');
      if(nv[1]) nv[1].onclick = ()=>App.goTo('myDashboard');
      if(nv[2]) nv[2].onclick = ()=>App.goTo('classes');
      if(nv[3]) nv[3].onclick = ()=>App.goTo('wrong');
      if(nv[4]) nv[4].onclick = ()=>App.goTo('studyRoom');
      if(nv[5]) nv[5].onclick = ()=>App.goTo('calm');
      const bell = document.querySelector('.lux-bell');
      if(bell) bell.onclick = ()=>Features.alarm.open();
    }, 800);
    this.alarm.start();
  }
};

const _origShow = App.showSection.bind(App);
App.showSection = function(n){
  _origShow(n);
  setTimeout(()=>{
    if(n==='gallery') Features.gallery.render();
    if(n==='planner') Features.planner.render();
    if(n==='motivation'){ Features.motivation.renderGratitude(); Features.motivation.loadCommitment(); }
    if(n==='bank') Features.bank.render();
    if(n==='progress') Features.progress.render();
    if(n==='classes') Features.classesRender();
  }, 100);
};

window.addEventListener('load', ()=>Features.init());
