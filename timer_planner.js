// ═══════════ Rotbee Timer + Planner Module ═══════════
(function() {
  function tFa(n) { return String(n).replace(/\d/g, function(d){ return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function tFmt(s) { return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }

  var TCfg = { pomodoro:25, break:5, longBreak:15, longBreakEvery:4, bgColor:'#c8e6c9', sound:'none' };
  var TSt = { phase:'work', remaining:25*60, running:false, cycle:0, timer:null, endAt:0, audioCtx:null, audioNodes:[], todayDone:0, todayGoal:15 };

  function tLoad() {
    try {
      var s = localStorage.getItem('rotbee_timer_cfg');
      if (s) { var p = JSON.parse(s); for (var k in p) TCfg[k] = p[k]; }
      var td = localStorage.getItem('rotbee_timer_today');
      if (td) { var d = JSON.parse(td); if (d.date === new Date().toISOString().slice(0,10)) TSt.todayDone = d.done || 0; }
    } catch(e) {}
    TSt.remaining = TCfg.pomodoro * 60;
  }
  function tSaveCfg() { try { localStorage.setItem('rotbee_timer_cfg', JSON.stringify(TCfg)); } catch(e) {} }
  function tSaveDay() { try { localStorage.setItem('rotbee_timer_today', JSON.stringify({date:new Date().toISOString().slice(0,10), done:TSt.todayDone})); } catch(e) {} }

  function tUI() {
    var t = document.getElementById('tBigTime');
    var r = document.getElementById('tBigRing');
    var p = document.getElementById('tBigPause');
    var st = document.getElementById('tStatus');
    var screen = document.querySelector('.timer-screen');
    var topCount = document.getElementById('tTopCount');
    if (t) t.textContent = tFmt(TSt.remaining);
    if (screen) screen.style.background = TCfg.bgColor;
    if (topCount) topCount.textContent = tFa(TSt.todayDone) + ' از ' + tFa(TSt.todayGoal);
    if (r) {
      var total = (TSt.phase==='work' ? TCfg.pomodoro : TSt.phase==='break' ? TCfg.break : TCfg.longBreak) * 60;
      var c = 2 * Math.PI * 135;
      r.style.strokeDasharray = c;
      r.style.strokeDashoffset = c * (1 - TSt.remaining / total);
    }
    if (p) p.textContent = TSt.running ? '⏸' : '▶';
    if (st) st.textContent = TSt.phase==='work' ? 'Stay focused for ' + TCfg.pomodoro + ' minutes' : 'Take a break';
  }

  function tBeep() {
    try {
      if (!TSt.audioCtx) { var AC = window.AudioContext || window.webkitAudioContext; TSt.audioCtx = new AC(); }
      var ctx = TSt.audioCtx;
      var osc = ctx.createOscillator(); var g = ctx.createGain();
      osc.frequency.value = 800; g.gain.value = 0.3;
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.stop(ctx.currentTime + 0.5);
    } catch(e) {}
  }

  function tTick() {
    if (!TSt.running) return;
    var left = Math.max(0, Math.ceil((TSt.endAt - Date.now()) / 1000));
    TSt.remaining = left;
    tUI();
    if (left <= 0) tComplete();
  }
  function tComplete() {
    tPause(); tBeep();
    if (TSt.phase === 'work') {
      TSt.todayDone++; tSaveDay(); TSt.cycle++;
      if (TSt.cycle >= TCfg.longBreakEvery) { TSt.phase='longBreak'; TSt.remaining=TCfg.longBreak*60; TSt.cycle=0; }
      else { TSt.phase='break'; TSt.remaining=TCfg.break*60; }
    } else { TSt.phase='work'; TSt.remaining=TCfg.pomodoro*60; }
    tUI();
    if (App && App.toast) App.toast('⏰ فاز عوض شد');
  }
  function tStart() { TSt.running=true; TSt.endAt=Date.now()+TSt.remaining*1000; TSt.timer=setInterval(tTick,1000); tUI(); }
  function tPause() { TSt.running=false; if (TSt.timer) { clearInterval(TSt.timer); TSt.timer=null; } tUI(); }
  function tToggle() { if (TSt.running) tPause(); else tStart(); }
  function tReset() { tPause(); TSt.phase='work'; TSt.remaining=TCfg.pomodoro*60; TSt.cycle=0; tUI(); }
  function tStop() { tReset(); tStopSound(); }

  function tPlaySound(type) {
    tStopSound(); if (type === 'none') return;
    try {
      if (!TSt.audioCtx) { var AC = window.AudioContext || window.webkitAudioContext; TSt.audioCtx = new AC(); }
      var ctx = TSt.audioCtx; if (ctx.state === 'suspended') ctx.resume();
      var master = ctx.createGain(); master.gain.value = 0.15; master.connect(ctx.destination);
      var bufSize = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < bufSize; i++) data[i] = Math.random()*2-1;
      var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      var filter = ctx.createBiquadFilter();
      if (type==='ocean') { filter.type='lowpass'; filter.frequency.value=500; }
      else if (type==='fire') { filter.type='bandpass'; filter.frequency.value=800; filter.Q.value=1.5; }
      else if (type==='rain') { filter.type='highpass'; filter.frequency.value=1000; }
      else if (type==='nature') { filter.type='bandpass'; filter.frequency.value=2000; filter.Q.value=3; }
      src.connect(filter); filter.connect(master); src.start();
      TSt.audioNodes = [src, filter, master];
      TCfg.sound = type; tSaveCfg();
    } catch(e) {}
  }
  function tStopSound() {
    TSt.audioNodes.forEach(function(n){ try{ if (n.stop) n.stop(); }catch(e){} try{ if (n.disconnect) n.disconnect(); }catch(e){} });
    TSt.audioNodes = [];
  }

  function tOpenSettings() {
    if (App && App.showSection) App.showSection('timerSettings');
    tLoadSettingsUI();
  }
  function tCloseSettings() {
    tApplySettings();
    if (App && App.showSection) App.showSection('timer');
    tUI();
  }
  function tLoadSettingsUI() {
    var map = { tPomodoro:TCfg.pomodoro, tBreak:TCfg.break, tLongBreak:TCfg.longBreak, tLongEvery:TCfg.longBreakEvery };
    for (var id in map) {
      var el = document.getElementById(id); if (el) el.value = map[id];
      var v = document.getElementById(id + 'Val'); if (v) v.textContent = tFa(map[id]);
    }
    tRenderBgPalette();
  }
  function tApplySettings() {
    function g(id) { var el = document.getElementById(id); return el ? parseInt(el.value,10) : null; }
    TCfg.pomodoro = g('tPomodoro') || 25;
    TCfg.break = g('tBreak') || 5;
    TCfg.longBreak = g('tLongBreak') || 15;
    TCfg.longBreakEvery = g('tLongEvery') || 4;
    tSaveCfg();
  }
  function tRenderBgPalette() {
    var colors = ['#c8e6c9','#e57373','#e8f5e9','#80cbc4','#7986cb','#4db6ac','#ffb74d','#f8bbd0','#4fc3f7','#aed581','#ba68c8','#4a148c','#006064','#1a237e','#ff8a65'];
    var grid = document.getElementById('tBgGrid'); if (!grid) return;
    grid.innerHTML = colors.map(function(c){
      var cls = c === TCfg.bgColor ? 't-bg-color on' : 't-bg-color';
      return '<button class="'+cls+'" style="background:'+c+'" onclick="RotbeeTimer.setBg(\''+c+'\')"></button>';
    }).join('');
  }
  function tSetBg(c) { TCfg.bgColor = c; tSaveCfg(); tRenderBgPalette(); tUI(); }

  // ═══ PLANNER ═══
  var PDays = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  var PData = {}; var PCurrent = 'شنبه';

  function pLoad() {
    try { PData = JSON.parse(localStorage.getItem('rotbee_planner') || '{}'); } catch(e) { PData = {}; }
    if (!PData[PCurrent]) PData[PCurrent] = [];
  }
  function pSave() { try { localStorage.setItem('rotbee_planner', JSON.stringify(PData)); } catch(e) {} }
  function pSwitch(day) { PCurrent = day; if (!PData[day]) PData[day] = []; pRender(); }
  function pAdd() {
    var subject = prompt('نام درس یا فعالیت:'); if (!subject) return;
    var start = prompt('ساعت شروع:', '08:00'); if (!start) return;
    var end = prompt('ساعت پایان:', '10:00'); if (!end) return;
    var desc = prompt('توضیح (اختیاری):', '') || '';
    var colors = ['#8b5cf6','#ec4899','#f59e0b','#10b981','#06b6d4','#6366f1'];
    var color = colors[Math.floor(Math.random()*colors.length)];
    PData[PCurrent].push({subject:subject, start:start, end:end, desc:desc, color:color, done:false});
    pSave(); pRender();
  }
  function pToggle(i) { if (!PData[PCurrent][i]) return; PData[PCurrent][i].done = !PData[PCurrent][i].done; pSave(); pRender(); }
  function pDel(i) { if (!PData[PCurrent][i]) return; PData[PCurrent].splice(i,1); pSave(); pRender(); }
  function pRender() { pRenderTabs(); pRenderBlocks(); pRenderSummary(); }
  function pRenderTabs() {
    var el = document.getElementById('plannerDayTabs'); if (!el) return;
    el.innerHTML = PDays.map(function(d){
      var cls = d === PCurrent ? 'planner-tab on' : 'planner-tab';
      return '<button class="'+cls+'" onclick="RotbeePlanner.switchDay(\''+d+'\')">'+d+'</button>';
    }).join('');
  }
  function pRenderBlocks() {
    var el = document.getElementById('plannerBlocks'); if (!el) return;
    var blocks = PData[PCurrent] || [];
    if (!blocks.length) { el.innerHTML = '<div style="text-align:center;padding:16px;color:#8b8ba7;font-size:12px;">برنامه‌ای نیست. دکمه «افزودن» را بزنید.</div>'; return; }
    el.innerHTML = blocks.map(function(b, i){
      var cls = b.done ? 'planner-block done' : 'planner-block';
      return '<div class="'+cls+'" style="border-right-color:'+b.color+'">'
        + '<div class="planner-block-time">'+b.start+' - '+b.end+'</div>'
        + '<div class="planner-block-body"><div class="planner-block-subject">'+b.subject+'</div>'
        + (b.desc ? '<div class="planner-block-desc">'+b.desc+'</div>' : '') + '</div>'
        + '<button class="planner-block-check'+(b.done?' on':'')+'" onclick="RotbeePlanner.toggle('+i+')">'+(b.done?'✓':'')+'</button>'
        + '<button class="planner-block-del" onclick="RotbeePlanner.del('+i+')">✕</button>'
        + '</div>';
    }).join('');
  }
  function pRenderSummary() {
    var subjects = {};
    for (var d in PData) { (PData[d]||[]).forEach(function(b){ subjects[b.subject] = 1; }); }
    var el = document.getElementById('plannerCardSubjects'); if (!el) return;
    var keys = Object.keys(subjects).slice(0,6);
    if (!keys.length) { el.innerHTML = '<div style="font-size:11px;color:#8b8ba7;">هنوز درسی اضافه نشده</div>'; return; }
    el.innerHTML = keys.map(function(s){ return '<div style="font-size:11px;padding:3px 0;color:#4a3a6b;">• '+s+'</div>'; }).join('');
  }

  // ═══ EXPORTS ═══
  window.RotbeeTimer = { toggle:tToggle, reset:tReset, stop:tStop, playSound:tPlaySound, openSettings:tOpenSettings, closeSettings:tCloseSettings, setBg:tSetBg };
  window.RotbeePlanner = { switchDay:pSwitch, addBlock:pAdd, toggle:pToggle, del:pDel };

  // ═══ INIT ═══
  window.addEventListener('load', function(){
    tLoad(); pLoad();
    setTimeout(function(){
      tUI(); pRender();

      // ۱) دکمه تایمر داشبورد → پومودورو کامل
      var pomoBtn = document.getElementById('pomoBtn');
      if (pomoBtn) pomoBtn.onclick = function(e){ e.preventDefault(); if (App && App.showSection) App.showSection('timer'); };

      // ۲) دکمه ۴م دایره‌ای (برنامه‌ریزی) → پلنر کامل
      var qc = document.querySelectorAll('.quick-circle');
      if (qc[3]) qc[3].onclick = function(){ if (App && App.goTo) App.goTo('plannerFull'); };

      // ۳) دروس جدید در آزمون
      if (window.App && App.loadExamCategories) {
        var origLoad = App.loadExamCategories.bind(App);
        App.loadExamCategories = function(){
          origLoad();
          var defaults = ['حقوق تجارت','حقوق اساسی','جزای عمومی','جزای اختصاصی'];
          var catChips = document.getElementById('catChips'); if (!catChips) return;
          defaults.forEach(function(cat){
            var exists = Array.from(catChips.children).some(function(c){ return c.textContent === cat; });
            if (!exists) {
              var chip = document.createElement('span'); chip.className='chip'; chip.textContent = cat;
              chip.onclick = function(){ this.selectCategory ? this.selectCategory(cat, chip) : App.selectCategory(cat, chip); }.bind(this);
              catChips.appendChild(chip);
            }
          }.bind(this));
        };
      }

      // ۴) فرکانس ۵۴۰ و ۷۰۰ در آرامش
      var calmGrid = document.querySelector('.calm-freq-grid');
      if (calmGrid && !calmGrid.querySelector('[data-hz="540"]')) {
        var b540 = document.createElement('button'); b540.className='calm-btn'; b540.setAttribute('data-hz','540');
        b540.innerHTML = '<span class="calm-ico">🎵</span><span>۵۴۰ هرتز</span>';
        b540.onclick = function(){ if (window.Features && Features.calm && Features.calm.play) Features.calm.play('hz540'); };
        calmGrid.appendChild(b540);
        var b700 = document.createElement('button'); b700.className='calm-btn'; b700.setAttribute('data-hz','700');
        b700.innerHTML = '<span class="calm-ico">🎶</span><span>۷۰۰ هرتز</span>';
        b700.onclick = function(){ if (window.Features && Features.calm && Features.calm.play) Features.calm.play('hz700'); };
        calmGrid.appendChild(b700);
      }
      if (window.Features && Features.calm) {
        var origPlay = Features.calm.play.bind(Features.calm);
        Features.calm.play = function(type){
          if (type === 'hz540' || type === 'hz700') {
            this.stop();
            var ctx = this._ensureCtx();
            var hz = type==='hz540' ? 540 : 700;
            var master = ctx.createGain(); master.gain.value = 0.15; master.connect(ctx.destination);
            [0,10].forEach(function(delta, i){
              var osc = ctx.createOscillator(); osc.type='sine'; osc.frequency.value = hz + delta;
              var g = ctx.createGain(); g.gain.value = 0.5; osc.connect(g);
              if (ctx.createStereoPanner) {
                var p = ctx.createStereoPanner(); p.pan.value = i===0 ? -0.5 : 0.5;
                g.disconnect(); g.connect(p); p.connect(master);
              } else { g.connect(master); }
              osc.start(); this._oscs.push(osc);
            }.bind(this));
            if (App && App.toast) App.toast('🎵 پخش ' + (type==='hz540'?'۵۴۰':'۷۰۰') + ' هرتز');
            return;
          }
          origPlay(type);
        };
      }
    }, 1500);
  });
})();
