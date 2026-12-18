// ═══════════ Rotbee Planner Plus — همه فیچرها ═══════════
(function() {
  function tFa(n) { return String(n).replace(/\d/g, function(d){ return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function today() { return new Date().toISOString().slice(0,10); }
  function dayKey(d) { d = d || new Date(); return d.toISOString().slice(0,10); }
  function dayName(d) {
    var days = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
    return days[(d||new Date()).getDay()];
  }
  var ALL_DAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
  var SUBJECTS = ['حقوق مدنی','آیین دادرسی مدنی','حقوق تجارت','حقوق اساسی','جزای عمومی','جزای اختصاصی','حقوق جزا','اصول فقه','متون فقه','حقوق بین‌الملل'];
  var SUBJECT_COLORS = {'حقوق مدنی':'#f5c542','آیین دادرسی مدنی':'#22d3ee','حقوق تجارت':'#34d399','حقوق اساسی':'#a78bfa','جزای عمومی':'#f87171','جزای اختصاصی':'#fb923c','حقوق جزا':'#ec4899','اصول فقه':'#84cc16','متون فقه':'#06b6d4','حقوق بین‌الملل':'#8b5cf6'};

  // ═══ Profile Photo (دوربین + گالری) ═══
  window.RotbeeProfile = {
    async pickPhoto(source) {
      var inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/*';
      if (source === 'camera') inp.setAttribute('capture', 'user');
      inp.onchange = function(e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        RotbeeProfile._process(file);
      };
      inp.click();
    },
    _process(file) {
      var reader = new FileReader();
      reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
          var canvas = document.createElement('canvas');
          var size = 400;
          canvas.width = size; canvas.height = size;
          var ctx = canvas.getContext('2d');
          var min = Math.min(img.width, img.height);
          var sx = (img.width - min) / 2;
          var sy = (img.height - min) / 2;
          ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          RotbeeProfile.save(dataUrl);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },
    async save(dataUrl) {
      try {
        localStorage.setItem('rotbee_avatar', dataUrl);
        var p = JSON.parse(localStorage.getItem('rotbee_v2_profile') || '{}');
        p.avatar = dataUrl;
        localStorage.setItem('rotbee_v2_profile', JSON.stringify(p));
        await Store.set('profile', p);
        if (App && App.toast) App.toast('✅ عکس پروفایل ذخیره شد');
        RotbeeProfile.refresh();
      } catch(e) { alert('⚠️ ذخیره نشد: ' + e.message); }
    },
    refresh() {
      var av = localStorage.getItem('rotbee_avatar') || '';
      document.querySelectorAll('.lux-avatar img, #regAvatarPreview, #arAvatar').forEach(function(img){
        if (av) img.src = av;
      });
    },
    remove() {
      if (!confirm('عکس پروفایل حذف شود؟')) return;
      localStorage.removeItem('rotbee_avatar');
      var p = JSON.parse(localStorage.getItem('rotbee_v2_profile') || '{}');
      p.avatar = '';
      localStorage.setItem('rotbee_v2_profile', JSON.stringify(p));
      Store.set('profile', p);
      document.querySelectorAll('.lux-avatar img, #regAvatarPreview, #arAvatar').forEach(function(img){ img.src = 'icons/logo.png'; });
      if (App && App.toast) App.toast('🗑 عکس حذف شد');
    }
  };

  // ═══ Planner (عکس کامل) ═══
  window.RotbeePlannerPlus = {
    _currentDay: ALL_DAYS[0],
    _currentWeekOffset: 0,
    data: {},

    init() {
      try { this.data = JSON.parse(localStorage.getItem('rotbee_planner_plus') || '{}'); } catch(e) { this.data = {}; }
      this._currentDay = dayName();
      if (ALL_DAYS.indexOf(this._currentDay) < 0) this._currentDay = ALL_DAYS[0];
      this.render();
    },
    save() { try { localStorage.setItem('rotbee_planner_plus', JSON.stringify(this.data)); } catch(e) {} },
    getKey(day, week) { return (week||0) + '|' + (day||this._currentDay); },
    getBlocks(day, week) {
      var k = this.getKey(day, week);
      if (!this.data[k]) this.data[k] = [];
      return this.data[k];
    },

    render() {
      this.renderWeek();
      this.renderTabs();
      this.renderBlocks();
      this.renderCards();
    },

    renderWeek() {
      var el = document.getElementById('plannerDateDisplay'); if (!el) return;
      var d = new Date();
      var dayOfWeek = d.getDay(); // 0=Sun
      var sat = d.getDate() - ((dayOfWeek + 1) % 7);
      var start = new Date(d); start.setDate(sat + this._currentWeekOffset * 7);
      var end = new Date(start); end.setDate(start.getDate() + 6);
      var fmt = function(x){ return tFa(x.getDate()); };
      var months = ['ژانویه','فوریه','مارس','آپریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'];
      el.textContent = 'شنبه ' + fmt(start) + ' ' + months[start.getMonth()] + ' تا جمعه ' + fmt(end) + ' ' + months[end.getMonth()];
    },

    renderTabs() {
      var el = document.getElementById('plannerDayTabs'); if (!el) return;
      el.innerHTML = ALL_DAYS.map(function(d){
        var cls = d === RotbeePlannerPlus._currentDay ? 'planner-tab on' : 'planner-tab';
        return '<button class="' + cls + '" onclick="RotbeePlannerPlus.switchDay(\'' + d + '\')">' + d + '</button>';
      }).join('');
    },

    renderBlocks() {
      var el = document.getElementById('plannerBlocks'); if (!el) return;
      var blocks = this.getBlocks();
      if (!blocks.length) {
        el.innerHTML = '<div style="text-align:center;padding:24px;color:#9fb0d0;font-size:12px;">' +
          '<p style="margin-bottom:12px;">هنوز برنامه‌ای برای امروز نداری</p>' +
          '<button class="btn btn-gold" onclick="RotbeePlannerPlus.add()" style="width:auto;padding:8px 20px;">+ افزودن اولین برنامه</button></div>';
        return;
      }
      blocks.sort(function(a,b){ return (a.start||'').localeCompare(b.start||''); });
      el.innerHTML = blocks.map(function(b, i){
        var color = SUBJECT_COLORS[b.subject] || b.color || '#f5c542';
        var cls = b.done ? 'planner-block done' : 'planner-block';
        var statusText = b.done ? 'انجام شد ✓' : b.rescheduled ? 'منتقل به فردا ↷' : 'انجام نشد';
        return '<div class="' + cls + '" style="border-right:4px solid ' + color + '">' +
          '<div class="planner-block-time">' + b.start + ' - ' + b.end + '</div>' +
          '<div class="planner-block-body">' +
            '<div class="planner-block-subject">' + b.subject + '</div>' +
            (b.desc ? '<div class="planner-block-desc">' + b.desc + '</div>' : '') +
            '<div class="planner-block-desc" style="margin-top:3px;color:' + (b.done?'#34d399':b.rescheduled?'#fbbf24':'#9fb0d0') + ';font-size:10px;">' + statusText + '</div>' +
          '</div>' +
          '<button class="planner-block-check' + (b.done ? ' on' : '') + '" onclick="RotbeePlannerPlus.toggle(' + i + ')">' + (b.done ? '✓' : '') + '</button>' +
          '<button class="planner-block-del" onclick="RotbeePlannerPlus.del(' + i + ')">✕</button>' +
          '<button class="planner-block-del" style="background:rgba(251,191,36,.2);color:#fbbf24;margin-right:2px;" title="انتقال به فردا" onclick="RotbeePlannerPlus.reschedule(' + i + ')">↷</button>' +
        '</div>';
      }).join('');
    },

    renderCards() {
      // ۱) دروس این هفته
      var subjects = {};
      for (var k in this.data) {
        (this.data[k]||[]).forEach(function(b){ subjects[b.subject] = (subjects[b.subject]||0)+1; });
      }
      var sEl = document.getElementById('plannerCardSubjects');
      if (sEl) {
        var keys = Object.keys(subjects).slice(0, 5);
        sEl.innerHTML = keys.length
          ? keys.map(function(s){
              var c = SUBJECT_COLORS[s] || '#f5c542';
              return '<div style="display:flex;align-items:center;gap:6px;font-size:11px;padding:3px 0;"><span style="width:7px;height:7px;border-radius:50%;background:'+c+'"></span><span>' + s + '</span></div>';
            }).join('')
          : '<div style="font-size:11px;color:#9fb0d0;">هنوز درسی نیست</div>';
      }
      // ۲) مرور و آزمون (spaced repetition)
      var rEl = document.getElementById('plannerCardReview');
      if (rEl) {
        var reps = JSON.parse(localStorage.getItem('rotbee_spaced') || '{}');
        var due = [];
        var now = Date.now();
        for (var id in reps) {
          if (reps[id].dueAt <= now) due.push(reps[id]);
        }
        rEl.innerHTML = '<div style="font-size:11px;color:#9fb0d0;margin-bottom:6px;">' +
          (due.length ? '<b style="color:#34d399;">' + tFa(due.length) + ' مبحث آماده مرور</b>' : 'چیزی برای مرور نیست') +
          '</div><div style="display:flex;flex-direction:column;gap:4px;">' +
          '<div style="font-size:11px;color:#e7eeff;">• حل تست</div>' +
          '<div style="font-size:11px;color:#e7eeff;">• مرور جزوه</div>' +
          '<div style="font-size:11px;color:#e7eeff;">• آزمون آزمایشی</div></div>';
      }
      // ۳) اهداف هفته
      var gEl = document.getElementById('plannerCardGoals');
      if (gEl) {
        var goals = JSON.parse(localStorage.getItem('rotbee_goals') || '{}');
        var target = goals.weeklyHours || 45;
        var testsTarget = goals.weeklyTests || 500;
        var actualHours = 0;
        var actualTests = 0;
        for (var k in this.data) {
          (this.data[k]||[]).forEach(function(b){
            if (b.done) {
              var s = b.start.split(':'), e = b.end.split(':');
              if (s.length === 2 && e.length === 2) {
                actualHours += (parseInt(e[0])*60+parseInt(e[1]) - parseInt(s[0])*60-parseInt(s[1]))/60;
              }
            }
          });
        }
        gEl.innerHTML = '<div style="font-size:11px;color:#e7eeff;line-height:1.9;">' +
          '📚 مطالعه: <b style="color:#34d399;">' + tFa(Math.round(actualHours)) + '/' + tFa(target) + ' ساعت</b><br>' +
          '📝 تست: <b style="color:#34d399;">' + tFa(actualTests) + '/' + tFa(testsTarget) + '</b>' +
        '</div>';
      }
      // ۴) یادداشت‌ها + Brain Dump
      var nEl = document.getElementById('plannerCardNotes');
      if (nEl) {
        var notes = JSON.parse(localStorage.getItem('rotbee_notes') || '{}');
        var tn = notes[today()] || '';
        if (!nEl.querySelector('textarea')) {
          nEl.innerHTML = '<textarea id="plannerNoteText" placeholder="امروز چه حسی داری؟ چه چیزی سخت بود؟" style="width:100%;min-height:60px;border:1px solid rgba(245,197,66,.3);border-radius:8px;padding:8px;font-family:inherit;font-size:11px;background:rgba(6,13,31,.7);color:#fff" oninput="RotbeePlannerPlus.saveNote(this.value)">' + tn.replace(/</g,'&lt;') + '</textarea>';
        }
      }
    },

    switchDay(day) {
      this._currentDay = day;
      this.render();
    },

    add() {
      var subject = prompt('نام درس یا فعالیت:\n\n' + SUBJECTS.slice(0,5).join('\n'), SUBJECTS[0]);
      if (!subject) return;
      var start = prompt('ساعت شروع (مثلاً 08:00):', '08:00'); if (!start) return;
      var end = prompt('ساعت پایان (مثلاً 10:00):', '10:00'); if (!end) return;
      var desc = prompt('توضیح (اختیاری):', '') || '';
      var blocks = this.getBlocks();
      blocks.push({
        subject: subject,
        start: start,
        end: end,
        desc: desc,
        color: SUBJECT_COLORS[subject] || '#f5c542',
        done: false,
        rescheduled: false
      });
      this.save();
      this.render();
      this._scheduleSpaced(subject);
    },

    toggle(i) {
      var blocks = this.getBlocks();
      if (!blocks[i]) return;
      blocks[i].done = !blocks[i].done;
      if (blocks[i].done) {
        blocks[i].rescheduled = false;
        // Spaced repetition: مرور ۱ روز / ۳ روز / ۷ روز / ۳۰ روز
        var key = blocks[i].subject + '|' + today();
        if (!this._getSpaced(key)) {
          this._setSpaced(key, { subject: blocks[i].subject, step: 0, dueAt: Date.now() + 86400000 });
        }
      }
      this.save();
      this.render();
      if (App && App.toast && blocks[i].done) App.toast('✅ مرور بعدی: فردا');
    },

    reschedule(i) {
      var blocks = this.getBlocks();
      if (!blocks[i]) return;
      var b = blocks[i];
      // انتقال به فردا
      var tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
      var tomorrowName = dayName(tomorrow);
      var nextKey = this.getKey(tomorrowName);
      if (!this.data[nextKey]) this.data[nextKey] = [];
      this.data[nextKey].push({ subject: b.subject, start: b.start, end: b.end, desc: b.desc, color: b.color, done: false, rescheduled: true });
      blocks[i].rescheduled = true;
      this.save();
      this.render();
      if (App && App.toast) App.toast('↷ منتقل به ' + tomorrowName);
    },

    del(i) {
      var blocks = this.getBlocks();
      if (!blocks[i]) return;
      if (!confirm('این بلاک حذف شود؟')) return;
      blocks.splice(i, 1);
      this.save();
      this.render();
    },

    saveNote(text) {
      var notes = JSON.parse(localStorage.getItem('rotbee_notes') || '{}');
      notes[today()] = text;
      localStorage.setItem('rotbee_notes', JSON.stringify(notes));
    },

    // ═══ Spaced Repetition ═══
    _getSpaced(key) {
      var s = JSON.parse(localStorage.getItem('rotbee_spaced') || '{}');
      return s[key];
    },
    _setSpaced(key, val) {
      var s = JSON.parse(localStorage.getItem('rotbee_spaced') || '{}');
      s[key] = val;
      localStorage.setItem('rotbee_spaced', JSON.stringify(s));
    },
    _scheduleSpaced(subject) {
      var key = 'init|' + subject + '|' + today();
      if (!this._getSpaced(key)) {
        this._setSpaced(key, { subject: subject, step: 0, dueAt: Date.now() + 86400000 });
      }
    },
    markSpacedDone(key) {
      var s = JSON.parse(localStorage.getItem('rotbee_spaced') || '{}');
      if (!s[key]) return;
      var steps = [1, 3, 7, 30];
      s[key].step++;
      if (s[key].step >= steps.length) {
        delete s[key];
      } else {
        s[key].dueAt = Date.now() + steps[s[key].step] * 86400000;
      }
      localStorage.setItem('rotbee_spaced', JSON.stringify(s));
      this.render();
      if (App && App.toast) App.toast('✅ مرور ثبت شد');
    },

    // ═══ Habit Tracker ═══
    toggleHabit(name) {
      var habits = JSON.parse(localStorage.getItem('rotbee_habits') || '{}');
      var t = today();
      if (!habits[t]) habits[t] = {};
      habits[t][name] = !habits[t][name];
      localStorage.setItem('rotbee_habits', JSON.stringify(habits));
      this.renderHabits();
    },
    renderHabits() {
      var el = document.getElementById('plannerHabits'); if (!el) return;
      var defs = ['💤 خواب منظم ۷+ ساعت','🏃 ورزش / پیاده‌روی','💧 مصرف ۸ لیوان آب','📵 دور از شبکه‌های اجتماعی','🧘 مدیتیشن ۵ دقیقه'];
      var habits = JSON.parse(localStorage.getItem('rotbee_habits') || '{}')[today()] || {};
      el.innerHTML = defs.map(function(h){
        var on = habits[h] ? 'checked' : '';
        return '<label style="display:flex;align-items:center;gap:8px;padding:6px 0;font-size:12px;cursor:pointer;">' +
          '<input type="checkbox" ' + on + ' onchange="RotbeePlannerPlus.toggleHabit(\'' + h + '\')" style="width:18px;height:18px;accent-color:#f5c542;">' +
          '<span>' + h + '</span></label>';
      }).join('');
    },

    // ═══ Brain Dump ═══
    addBrainDump() {
      var t = prompt('ایده‌ات چیست؟'); if (!t) return;
      var dumps = JSON.parse(localStorage.getItem('rotbee_braindump') || '[]');
      dumps.unshift({ text: t, ts: Date.now() });
      localStorage.setItem('rotbee_braindump', JSON.stringify(dumps));
      this.renderBrainDump();
    },
    renderBrainDump() {
      var el = document.getElementById('plannerBrainDump'); if (!el) return;
      var dumps = JSON.parse(localStorage.getItem('rotbee_braindump') || '[]');
      el.innerHTML = dumps.length
        ? dumps.slice(0, 8).map(function(d, i){
            return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:11px;"><span>💡 ' + d.text + '</span><button onclick="RotbeePlannerPlus.delBrainDump(' + i + ')" style="background:none;border:none;color:#f87171;cursor:pointer;">✕</button></div>';
          }).join('')
        : '<div style="font-size:11px;color:#9fb0d0;">هنوز ایده‌ای ثبت نشده</div>';
    },
    delBrainDump(i) {
      var dumps = JSON.parse(localStorage.getItem('rotbee_braindump') || '[]');
      dumps.splice(i, 1);
      localStorage.setItem('rotbee_braindump', JSON.stringify(dumps));
      this.renderBrainDump();
    },

    // ═══ Analytics ═══
    renderAnalytics() {
      var el = document.getElementById('plannerAnalytics'); if (!el) return;
      // ساعات مطالعه ۷ روز اخیر
      var last7 = [];
      for (var d = 6; d >= 0; d--) {
        var dt = new Date(); dt.setDate(dt.getDate() - d);
        var dayN = dayName(dt);
        var key = this.getKey(dayN, 0);
        var blocks = this.data[key] || [];
        var hrs = 0;
        blocks.forEach(function(b){
          if (b.done) {
            var s = (b.start||'0:0').split(':'), e = (b.end||'0:0').split(':');
            if (s.length === 2 && e.length === 2) {
              hrs += (parseInt(e[0])*60+parseInt(e[1]) - parseInt(s[0])*60-parseInt(s[1]))/60;
            }
          }
        });
        last7.push({ day: dayN, hours: Math.max(0, hrs) });
      }
      var max = Math.max.apply(null, last7.map(function(x){ return x.hours; }).concat([1]));
      var bars = last7.map(function(x){
        var pct = Math.round((x.hours / max) * 100);
        return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">' +
          '<div style="height:' + Math.max(4, pct) + 'px;width:100%;background:linear-gradient(180deg,#f5c542,#b8860b);border-radius:4px 4px 0 0;"></div>' +
          '<div style="font-size:9px;color:#9fb0d0;">' + x.day.substring(0,4) + '</div>' +
          '<div style="font-size:9px;color:#f5c542;font-weight:700;">' + tFa(Math.round(x.hours)) + 'س</div>' +
        '</div>';
      }).join('');
      // Completion rate
      var totalBlocks = 0, doneBlocks = 0;
      for (var k in this.data) {
        (this.data[k]||[]).forEach(function(b){ totalBlocks++; if (b.done) doneBlocks++; });
      }
      var rate = totalBlocks ? Math.round(doneBlocks/totalBlocks*100) : 0;
      el.innerHTML = '<div style="margin-bottom:14px;"><div style="display:flex;align-items:flex-end;gap:6px;height:80px;padding:8px;background:rgba(6,13,31,.5);border-radius:10px;">' + bars + '</div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<div style="padding:10px;background:rgba(52,211,153,.1);border:1px solid rgba(52,211,153,.3);border-radius:10px;text-align:center;"><div style="font-size:10px;color:#9fb0d0;">پایبندی به برنامه</div><div style="font-size:20px;font-weight:900;color:#34d399;">' + tFa(rate) + '٪</div></div>' +
          '<div style="padding:10px;background:rgba(245,197,66,.1);border:1px solid rgba(245,197,66,.3);border-radius:10px;text-align:center;"><div style="font-size:10px;color:#9fb0d0;">انجام‌شده</div><div style="font-size:20px;font-weight:900;color:#f5c542;">' + tFa(doneBlocks) + '/' + tFa(totalBlocks) + '</div></div>' +
        '</div>';
    }
  };

  // ═══ INIT ═══
  window.addEventListener('load', function(){
    setTimeout(function(){
      RotbeeProfile.refresh();
      if (document.getElementById('plannerFullSection')) {
        RotbeePlannerPlus.init();
        RotbeePlannerPlus.renderHabits();
        RotbeePlannerPlus.renderBrainDump();
        RotbeePlannerPlus.renderAnalytics();
      }
      // دکمه‌های عکس پروفایل
      var avBtn = document.getElementById('profilePhotoBtn');
      if (avBtn) avBtn.onclick = function(){ RotbeeProfile.pickPhoto('gallery'); };
      var camBtn = document.getElementById('profileCameraBtn');
      if (camBtn) camBtn.onclick = function(){ RotbeeProfile.pickPhoto('camera'); };
      var remBtn = document.getElementById('profileRemoveBtn');
      if (remBtn) remBtn.onclick = function(){ RotbeeProfile.remove(); };

      // Hook showSection
      if (window.App && App.showSection && !window._planner_plus_hooked) {
        var orig = App.showSection.bind(App);
        App.showSection = function(n) {
          orig(n);
          if (n === 'plannerFull') {
            setTimeout(function(){
              RotbeePlannerPlus.init();
              RotbeePlannerPlus.renderHabits();
              RotbeePlannerPlus.renderBrainDump();
              RotbeePlannerPlus.renderAnalytics();
            }, 100);
          }
          if (n === 'myDashboard' || n === 'dashboard') {
            setTimeout(function(){ RotbeeProfile.refresh(); }, 100);
          }
        };
        window._planner_plus_hooked = true;
      }
    }, 1200);
  });
})();
