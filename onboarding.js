// ═══════════ Rotbee Onboarding v4 — باگ ثبت‌نام رفع شد ═══════════
(function () {
  const FIELDS = [
    'firstName','lastName','fatherName','nationalId','mobile','birthCertNo',
    'birthDate','age','birthPlace','residence','postalCode','address',
    'lastDegree','lastGpa','usedSimilar','prevJamExam','prevJamCount',
    'targetPercent','studySessions','hoursPerSession','alarmTime','testMinutes'
  ];

  function toEnDigits(s) {
    if (!s) return '';
    return String(s)
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[^0-9]/g, '');
  }

  function toFa(n) {
    return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  function normalizeDate(val) {
    let s = String(val || '')
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[-\.]/g, '/')
      .replace(/\s+/g, '');
    if (/^\d{8}$/.test(s)) {
      s = s.slice(0,4) + '/' + s.slice(4,6) + '/' + s.slice(6,8);
    }
    const parts = s.split('/').filter(Boolean);
    if (parts.length === 3) {
      let y = parseInt(parts[0], 10);
      let m = parseInt(parts[1], 10);
      let d = parseInt(parts[2], 10);
      if (y < 100) y += 1300;
      m = String(m).padStart(2, '0');
      d = String(d).padStart(2, '0');
      s = y + '/' + m + '/' + d;
    }
    return s;
  }

  function showRegister() {
    const el = document.getElementById('registerSection');
    if (!el) return;
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
    const splash = document.getElementById('splash');
    if (splash) splash.style.display = 'none';
  }

  window.Onboarding = {
    async check() {
      // Auto-reset بر اساس reset_before
      try {
        const vRes = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
        if (vRes.ok) {
          const vData = await vRes.json();
          if (vData.reset_before) {
            const p = await Store.get('profile');
            if (p && p.createdAt && p.createdAt < vData.reset_before) {
              const keys = [];
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf('rotbee_') === 0) keys.push(k);
              }
              keys.forEach(k => localStorage.removeItem(k));
              await new Promise((resolve) => {
                try {
                  const req = indexedDB.deleteDatabase('rotbee_v2');
                  req.onsuccess = resolve;
                  req.onerror = resolve;
                  req.onblocked = resolve;
                  setTimeout(resolve, 1500);
                } catch(e) { resolve(); }
              });
              location.reload();
              return false;
            }
          }
        }
      } catch(e) {}

      const p = await Store.get('profile');
      if (!p || !p.completed) { showRegister(); return false; }
      return true;
    },

    async handlePhoto(input) {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const size = 300;
          canvas.width = size; canvas.height = size;
          const ctx = canvas.getContext('2d');
          const min = Math.min(img.width, img.height);
          const sx = (img.width - min) / 2;
          const sy = (img.height - min) / 2;
          ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          window._pendingAvatar = dataUrl;
          const prev = document.getElementById('regAvatarPreview');
          if (prev) prev.src = dataUrl;
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },

    async submit() {
      const errEl = document.getElementById('regError');
      if (errEl) errEl.style.display = 'none';

      const data = {};
      for (const f of FIELDS) {
        const el = document.getElementById('reg_' + f);
        data[f] = el ? el.value.trim() : '';
      }

      data.nationalId = toEnDigits(data.nationalId);
      data.mobile = toEnDigits(data.mobile);
      data.postalCode = toEnDigits(data.postalCode);
      data.birthCertNo = toEnDigits(data.birthCertNo);
      data.age = toEnDigits(data.age);
      data.prevJamCount = toEnDigits(data.prevJamCount);
      data.targetPercent = toEnDigits(data.targetPercent);
      data.studySessions = toEnDigits(data.studySessions);
      data.hoursPerSession = toEnDigits(data.hoursPerSession);
      data.testMinutes = toEnDigits(data.testMinutes);
      data.birthDate = normalizeDate(data.birthDate);

      const setVal = (k, v) => { const el = document.getElementById('reg_' + k); if (el) el.value = v; };
      setVal('nationalId', data.nationalId);
      setVal('mobile', data.mobile);
      setVal('postalCode', data.postalCode);
      setVal('birthDate', data.birthDate);
      setVal('birthCertNo', data.birthCertNo);

      const required = ['firstName','lastName','nationalId','mobile','birthDate','targetPercent','studySessions','hoursPerSession'];
      const labels = {
        firstName:'نام', lastName:'نام خانوادگی', nationalId:'کد ملی', mobile:'شماره موبایل',
        birthDate:'تاریخ تولد', targetPercent:'درصد هدف', studySessions:'تعداد جلسات مطالعه', hoursPerSession:'ساعت هر جلسه'
      };
      for (const r of required) {
        if (!data[r]) return this._err('لطفاً «' + labels[r] + '» را کامل کنید.');
      }

      if (!/^\d{10}$/.test(data.nationalId)) return this._err('کد ملی باید دقیقاً ۱۰ رقم انگلیسی باشد.');
      if (!/^09\d{9}$/.test(data.mobile)) return this._err('شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد.');
      if (data.postalCode && !/^\d{10}$/.test(data.postalCode)) return this._err('کد پستی باید ۱۰ رقم باشد.');

      if (!/^\d{4}\/\d{2}\/\d{2}$/.test(data.birthDate)) {
        return this._err('تاریخ تولد باید به فرمت ۱۳۷۶/۱۱/۱۲ باشد.');
      }
      const [by, bm, bd] = data.birthDate.split('/').map(n => parseInt(n, 10));
      if (by < 1300 || by > 1420 || bm < 1 || bm > 12 || bd < 1 || bd > 31) {
        return this._err('تاریخ تولد نامعتبر است. سال ۱۳۰۰ تا ۱۴۲۰.');
      }

      const target = parseFloat(data.targetPercent);
      if (isNaN(target) || target < 0 || target > 100) return this._err('درصد هدف باید بین ۰ تا ۱۰۰ باشد.');

      const sessions = parseInt(data.studySessions, 10);
      const hours = parseFloat(data.hoursPerSession);
      const testMin = parseInt(data.testMinutes, 10) || 20;

      const profile = {
        ...data,
        targetPercent: target,
        studySessions: sessions,
        hoursPerSession: hours,
        testMinutes: testMin,
        avatar: window._pendingAvatar || '',
        completed: true,
        createdAt: Date.now(),
        userName: data.firstName
      };

      // ═══ ۱) ذخیره پروفایل ═══
      try {
        await Store.set('profile', profile);
      } catch(e) {
        console.error('❌ Store.set profile failed:', e);
        return this._err('خطا در ذخیره پروفایل: ' + e.message);
      }

      try { localStorage.removeItem('rotbee_user'); } catch(e) {}

      // ═══ ۲) Pre-load questions ═══
      try {
        if (window.App && (!App.questions || App.questions.length === 0)) {
          if (App.loadFromIndexedDB) {
            App.questions = await App.loadFromIndexedDB('questions') || [];
          }
          if (App.questions.length === 0 && App.fetchQuestionsFromCDN) {
            App.questions = await App.fetchQuestionsFromCDN() || [];
            if (App.questions.length > 0 && App.saveToIndexedDB) {
              await App.saveToIndexedDB('questions', App.questions);
            }
          }
          if (App.buildSearchIndex) App.buildSearchIndex();
        }
      } catch(e) { console.warn('Pre-load failed:', e); }

      // ═══ ۳) ذخیره در لیست مشترکین (باگ fix) ═══
      try {
        // deviceId با ۳ لایه fallback
        let deviceId = (window.App && window.App.deviceId) || localStorage.getItem('rotbee_device_id');
        if (!deviceId && window.App && typeof window.App.getOrCreateDeviceId === 'function') {
          deviceId = window.App.getOrCreateDeviceId();
        }
        if (!deviceId) {
          let id = '';
          const chars = '0123456789ABCDEF';
          for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * 16)];
          deviceId = id;
          try { localStorage.setItem('rotbee_device_id', id); } catch(e) {}
          if (window.App) window.App.deviceId = id;
        }

        const subs = JSON.parse(localStorage.getItem('rotbee_subscribers') || '[]');
        const idx = subs.findIndex(s => s.deviceId === deviceId);
        const sub = {
          deviceId,
          firstName: data.firstName,
          lastName: data.lastName,
          fatherName: data.fatherName,
          nationalId: data.nationalId,
          mobile: data.mobile,
          birthDate: data.birthDate,
          age: data.age,
          birthPlace: data.birthPlace,
          residence: data.residence,
          postalCode: data.postalCode,
          address: data.address,
          lastDegree: data.lastDegree,
          lastGpa: data.lastGpa,
          targetPercent: target,
          usedSimilar: data.usedSimilar,
          prevJamExam: data.prevJamExam,
          prevJamCount: data.prevJamCount,
          registeredAt: Date.now(),
          lastSeen: Date.now(),
          status: 'pending'
        };
        if (idx >= 0) {
          subs[idx] = Object.assign({}, subs[idx], sub, { registeredAt: subs[idx].registeredAt || Date.now() });
        } else {
          subs.push(sub);
        }
        localStorage.setItem('rotbee_subscribers', JSON.stringify(subs));
        console.log('✅ Subscriber saved. Total:', subs.length, 'DeviceID:', deviceId, 'Name:', data.firstName, data.lastName);
      } catch(e) {
        console.error('❌ Save subscriber failed:', e);
        alert('⚠️ خطا در ذخیره‌سازی پروفایل در لیست مشترکین:\n' + e.message + '\n\nلطفاً از حالت Private خارج شوید یا مرورگر دیگری امتحان کنید.');
      }

      // ═══ ۴) شروع تحلیل ═══
      this.runAnalysis(profile);
    },

    _err(msg) {
      const errEl = document.getElementById('regError');
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
        errEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },

    runAnalysis(profile) {
      const overlay = document.getElementById('analysisOverlay');
      if (!overlay) return;
      overlay.classList.remove('hidden');

      const total = 60;
      let left = total;
      const timeEl = document.getElementById('analysisTimer');
      const barEl = document.getElementById('analysisBar');
      const msgEl = document.getElementById('analysisMessage');

      const steps = [
        'در حال بررسی اطلاعات هویتی و تحصیلی شما...',
        'در حال تحلیل نقاط قوت و ضعف درسی...',
        'در حال محاسبه ریتم مطالعه و ساعات مفید...',
        'در حال ساخت برنامه پیشنهادی تا آزمون...',
        'در حال تخمین درصد قبولی و رتبه احتمالی...',
        'در حال نهایی‌سازی شناسنامه علمی شما...'
      ];

      const tick = () => {
        const elapsed = total - left;
        if (timeEl) timeEl.textContent = toFa(left) + ' ثانیه';
        if (barEl) barEl.style.width = Math.round((elapsed / total) * 100) + '%';
        if (msgEl) msgEl.textContent = steps[Math.min(steps.length - 1, Math.floor(elapsed / 10))];
        if (left <= 0) { clearInterval(iv); this.showAnalysisResult(profile); return; }
        left--;
      };
      tick();
      const iv = setInterval(tick, 1000);
    },

    showAnalysisResult(profile) {
      const overlay = document.getElementById('analysisOverlay');
      if (overlay) overlay.classList.add('hidden');

      const result = this.calcResult(profile);
      const box = document.getElementById('analysisResult');
      if (!box) return;

      box.classList.remove('hidden');
      box.classList.add('active');

      document.getElementById('arAvatar').src = profile.avatar || 'icons/logo.png';
      document.getElementById('arName').textContent = profile.firstName + ' ' + profile.lastName;
      document.getElementById('arTarget').textContent = toFa(profile.targetPercent) + '٪';
      document.getElementById('arPredict').textContent = toFa(result.predict) + '٪';
      document.getElementById('arStudy').textContent = toFa(profile.studySessions) + ' جلسه × ' + toFa(profile.hoursPerSession) + ' ساعت';
      document.getElementById('arRank').textContent = toFa(result.rankEstimate);
      document.getElementById('arStrengths').textContent = result.strengths.join(' • ');
      document.getElementById('arWeaknesses').textContent = result.weaknesses.join(' • ');

      const chart = document.getElementById('arChart');
      if (chart) {
        const pct = Math.max(10, Math.min(100, result.predict));
        const h = Math.round((pct / 100) * 70);
        chart.innerHTML =
          '<svg viewBox="0 0 220 90" width="100%" height="90">' +
          '<line x1="10" y1="80" x2="210" y2="80" stroke="rgba(255,255,255,.2)" stroke-width="2"/>' +
          '<rect x="30" y="' + (80 - Math.round(h * 0.4)) + '" width="26" height="' + Math.round(h * 0.4) + '" rx="4" fill="#f5c542" opacity=".55"/>' +
          '<rect x="75" y="' + (80 - Math.round(h * 0.65)) + '" width="26" height="' + Math.round(h * 0.65) + '" rx="4" fill="#f5c542" opacity=".75"/>' +
          '<rect x="120" y="' + (80 - Math.round(h * 0.85)) + '" width="26" height="' + Math.round(h * 0.85) + '" rx="4" fill="#ffe082"/>' +
          '<rect x="165" y="' + (80 - h) + '" width="26" height="' + h + '" rx="4" fill="#34d399"/>' +
          '</svg>';
      }

      const enterBtn = document.getElementById('arEnterBtn');
      if (enterBtn) {
        enterBtn.onclick = () => {
          box.classList.add('hidden');
          box.classList.remove('active');
          const saved = localStorage.getItem('rotbee_user');
          if (saved) {
            try {
              const u = JSON.parse(saved);
              if (u && u.expiry > Date.now()) {
                if (window.App && App.showSection) {
                  App.deviceId = App.getOrCreateDeviceId();
                  App.showSection('dashboard');
                  return;
                }
              }
            } catch (e) {}
          }
          if (window.App && App.showSection) {
            App.deviceId = App.getOrCreateDeviceId();
            const devEl = document.getElementById('deviceIdDisplay');
            if (devEl) devEl.textContent = App.deviceId;
            App.showSection('login');
          }
        };
      }
    },

    calcResult(profile) {
      const base = Math.min(100, Math.max(15, profile.targetPercent * 0.72 + (profile.hoursPerSession * profile.studySessions) * 2.2));
      const predict = Math.round(Math.min(98, Math.max(10, base)));
      const strengths = [];
      const weaknesses = [];
      if (profile.hoursPerSession >= 3) strengths.push('استقامت مطالعاتی بالا'); else weaknesses.push('افزایش ساعت مطالعه');
      if (profile.targetPercent >= 60) strengths.push('هدف‌گذاری واقع‌بینانه'); else weaknesses.push('تعیین هدف بالاتر');
      if (profile.usedSimilar === 'بله') strengths.push('تجربه قبلی آزمون'); else strengths.push('شروع تازه و پرانگیزه');
      if (profile.lastGpa && parseFloat(profile.lastGpa) >= 16) strengths.push('پایه تحصیلی قوی'); else weaknesses.push('مرور پایه‌های درسی');
      if (strengths.length === 0) strengths.push('انگیزه و پشتکار');
      if (weaknesses.length === 0) weaknesses.push('مدیریت زمان تست');
      const rankEstimate = predict >= 80 ? 'زیر ۱۰۰' : predict >= 60 ? 'زیر ۵۰۰' : predict >= 40 ? 'زیر ۱۵۰۰' : 'نیازمند تقویت';
      return { predict, strengths, weaknesses, rankEstimate };
    }
  };

  window.addEventListener('load', async () => {
    setTimeout(async () => {
      const ok = await Onboarding.check();
      if (!ok) console.log('📝 ثبت‌نام هنوز کامل نشده');
    }, 800);
  });
})();
