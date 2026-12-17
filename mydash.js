(function(){
  function toFa(n){ return String(n).replace(/\d/g, function(d){ return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function faDate(ts){ try { return new Date(ts).toLocaleDateString('fa-IR'); } catch(e){ return '-'; } }

  window.MyDash = {
    async render() {
      const el = document.getElementById('mydashContent');
      if (!el) return;

      const profile = await Store.get('profile') || {};
      const user = JSON.parse(localStorage.getItem('rotbee_user') || 'null');
      const deviceId = localStorage.getItem('rotbee_device_id') || '---';

      const planNames = { N: 'عادی', V: 'VIP', S: 'ویژه رتبه' };
      const plan = user ? (planNames[user.plan] || '---') : 'غیرفعال';
      const daysLeft = user ? Math.max(0, Math.ceil((user.expiry - Date.now()) / 86400000)) : 0;
      const expiryDate = user ? faDate(user.expiry) : '---';

      let html = '';
      html += '<div class="glass-card gold-border" style="text-align:center;">';
      html += '<img src="' + (profile.avatar || 'icons/logo.png') + '" alt="آواتار" style="width:90px;height:90px;border-radius:50%;object-fit:cover;border:3px solid var(--gold);margin:0 auto 10px;display:block;box-shadow:0 0 24px rgba(245,197,66,.5);">';
      html += '<h2 class="gold-text">' + (profile.firstName || '') + ' ' + (profile.lastName || '') + '</h2>';
      html += '<p class="subtitle">' + (profile.lastDegree || 'دانشجو') + ' • ' + (profile.residence || 'ایران') + '</p>';
      html += '</div>';

      html += '<div class="glass-card">';
      html += '<h3 class="gold-text" style="margin-bottom:10px;">📋 اطلاعات شخصی</h3>';
      html += '<div class="info-row"><span>نام پدر</span><b>' + (profile.fatherName || '-') + '</b></div>';
      html += '<div class="info-row"><span>کد ملی</span><b class="ltr">' + (profile.nationalId || '-') + '</b></div>';
      html += '<div class="info-row"><span>موبایل</span><b class="ltr">' + (profile.mobile || '-') + '</b></div>';
      html += '<div class="info-row"><span>تاریخ تولد</span><b>' + (profile.birthDate || '-') + '</b></div>';
      html += '<div class="info-row"><span>سن</span><b>' + (profile.age || '-') + '</b></div>';
      html += '<div class="info-row"><span>محل تولد</span><b>' + (profile.birthPlace || '-') + '</b></div>';
      html += '<div class="info-row"><span>کد پستی</span><b class="ltr">' + (profile.postalCode || '-') + '</b></div>';
      html += '<div class="info-row"><span>آدرس</span><b style="font-size:11px;text-align:left;">' + (profile.address || '-') + '</b></div>';
      html += '</div>';

      html += '<div class="glass-card">';
      html += '<h3 class="gold-text" style="margin-bottom:10px;">🎓 اطلاعات تحصیلی</h3>';
      html += '<div class="info-row"><span>آخرین مدرک</span><b>' + (profile.lastDegree || '-') + '</b></div>';
      html += '<div class="info-row"><span>آخرین معدل</span><b>' + (profile.lastGpa || '-') + '</b></div>';
      html += '<div class="info-row"><span>هدف آزمون</span><b>' + (profile.targetPercent ? toFa(profile.targetPercent) + '٪' : '-') + '</b></div>';
      html += '<div class="info-row"><span>برنامه روزانه</span><b>' + (profile.studySessions ? toFa(profile.studySessions) + ' جلسه × ' + toFa(profile.hoursPerSession) + ' ساعت' : '-') + '</b></div>';
      html += '</div>';

      html += '<div class="glass-card gold-border">';
      html += '<h3 class="gold-text" style="margin-bottom:10px;">💎 وضعیت اشتراک</h3>';
      html += '<div class="info-row"><span>نوع اشتراک</span><b style="color:' + (user ? '#34d399' : '#f87171') + ';">' + plan + '</b></div>';
      html += '<div class="info-row"><span>روز باقیمانده</span><b style="color:' + (daysLeft > 0 ? '#34d399' : '#f87171') + ';">' + toFa(daysLeft) + ' روز</b></div>';
      html += '<div class="info-row"><span>تاریخ انقضا</span><b>' + expiryDate + '</b></div>';
      html += '<div class="info-row"><span>شناسه دستگاه</span><b class="ltr" style="font-family:monospace;color:#22d3ee;">' + deviceId + '</b></div>';
      html += '</div>';

      html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;">';
      html += '<button class="action-btn renew" onclick="MyDash.renew()"><span style="font-size:18px;">🔄</span>تمدید</button>';
      html += '<button class="action-btn upgrade" onclick="MyDash.upgrade()"><span style="font-size:18px;">⬆️</span>ارتقا</button>';
      html += '<button class="action-btn change" onclick="MyDash.changeCode()"><span style="font-size:18px;">🎫</span>تغییر کد</button>';
      html += '<button class="action-btn cancel" onclick="MyDash.cancelSub()"><span style="font-size:18px;">🗑</span>لغو اشتراک</button>';
      html += '</div>';

      html += '<button class="btn btn-gold" style="margin-top:16px;" onclick="App.goTo(\'help\')">❓ راهنمای کامل استفاده</button>';

      el.innerHTML = html;
    },

    renderHelp() {
      const el = document.getElementById('helpContent');
      if (!el) return;

      const items = [
        { i: '🏠', t: 'خانه (داشبورد اصلی)', x: 'صفحه اصلی اپلیکیشن شماست. در اینجا آمار کلی (روزهای متوالی، درصد پیشرفت، تعداد آزمون‌ها) دیده می‌شود. با ضربه روی هر بخش، وارد آن می‌شوید.' },
        { i: '⏱️', t: 'تایمر پومودورو', x: 'یک روش علمی برای مطالعه: ۲۵ دقیقه تمرکز، ۵ دقیقه استراحت. روی دایره ۲۵:۰۰ بزنید تا شمارش شروع شود، دوباره بزنید تا متوقف شود.' },
        { i: '📖', t: 'دفتر اشتباهات', x: 'هر سوالی که در آزمون‌ها اشتباه بزنید، به‌طور خودکار در اینجا ذخیره می‌شود. با مرور این بخش از اشتباهات خود درس بگیرید و دیگر تکرار نکنید.' },
        { i: '✏️', t: 'شروع تست زنی', x: 'با زدن این دکمه وارد بخش آزمون می‌شوید. اول دسته (مثل حقوق مدنی) و بعد موضوع (مثل بیع) را انتخاب کنید. سپس دکمه شروع آزمون را بزنید تا ۱۰ سوال تصادفی به شما داده شود.' },
        { i: '⚖️', t: 'قوانین هوشمند', x: 'در بین ۹۳۹ سوال جستجو کنید. دو نوع جستجو: ۱) موضوعی (مثلاً «خیار» یا «بیع» را بنویسید) ۲) شماره ماده (مثلاً «۱۰» یا «۲۲۰»). نتایج نمایش داده می‌شود تا مرور کنید.' },
        { i: '🎓', t: 'کلاس‌ها', x: 'فایل‌های آموزشی (PDF، ویدیو، صوت) که در بسته خریداری‌شده شما موجود است. اگر روی فایلی قفل 🔒 دیدید یعنی در بسته شما نیست و باید ارتقا دهید.' },
        { i: '🔥', t: 'انگیزشی', x: 'دو بخش: ۱) شکرگزاری روزانه - صبح و شب چند جمله از شکرگزاری‌های خود بنویسید. ۲) تعهد روزانه - قبل از مطالعه جمله‌ای بنویسید که به خودتان قول بدهید.' },
        { i: '🗓️', t: 'برنامه‌ریزی', x: 'لیست کارهای روزانه شماست. صبح کارها را وارد کنید و شب همه را تیک بزنید. این کار به شما کمک می‌کند منظم‌تر باشید.' },
        { i: '💎', t: 'دفتر گنجینه', x: 'هر نکته‌ای که از توضیحات سوالات درست یاد گرفتید، اینجا ذخیره کنید. این گنجینه شخصی شماست که در روزهای نزدیک به آزمون خیلی به کار می‌آید.' },
        { i: '📚', t: 'بانک تست', x: 'انواع تست: ۱) سنوات - تست‌های سال‌های گذشته ۲) موضوعی - بر اساس موضوع درسی ۳) تالیفی - تست‌های جدید. هر دسته را انتخاب کنید و وارد آزمون شوید.' },
        { i: '🤝', t: 'اتاق مطالعه مجازی', x: 'حس تنهایی هنگام مطالعه را از بین می‌برد. با پیوستن به این اتاق، تایمر ۲۵ دقیقه‌ای مشترک فعال می‌شود. همه با هم در حال مطالعه‌اید.' },
        { i: '🪷', t: 'آرامش', x: 'دو بخش: ۱) موزیک فرکانس آلفا، بتا و خواب برای تمرکز یا خواب بهتر. ۲) مدیتیشن ۴ دقیقه‌ای با جملات آرامش‌بخش مثبت مثل «من توانمندم».' },
        { i: '📈', t: 'پیشرفت', x: 'نمودار روند مطالعاتی شما را نشان می‌دهد. هر آزمونی که بدهید در این نمودار ثبت می‌شود. می‌بینید در طول زمان بهتر می‌شوید یا نه.' },
        { i: '🔔', t: 'الارم و یادآور', x: 'با زدن روی زنگوله بالای صفحه زنگ یادآور تنظیم کنید. مثلاً ساعت ۷ صبح که یادتان باشد مطالعه کنید.' },
        { i: '🔥', t: 'استریک (روزهای متوالی)', x: 'تعداد روزهایی که پشت سر هم وارد اپ شده‌اید. سعی کنید این زنجیره را پاره نکنید. هر روز که وارد شوید یک عدد اضافه می‌شود.' },
        { i: '👤', t: 'داشبورد من', x: 'همین صفحه‌ای که هستید. اطلاعات شخصی شما، وضعیت اشتراک، تاریخ انقضا، و دکمه‌های تمدید/ارتقا/لغو اشتراک اینجاست.' },
        { i: '🧠', t: 'تحلیل شخصیت درسی', x: 'پس از تکمیل ثبت‌نام، اپلیکیشن شما را تحلیل می‌کند و بر اساس اطلاعات وارد شده (هدف، ساعت مطالعه، معدل) یک نمودار پیش‌بینی‌شده و نقاط قوت/ضعف برایتان نمایش می‌دهد. این تحلیل بر اساس آخرین مدل‌های هوش مصنوعی انجام می‌شود.' },
        { i: '🎫', t: 'کد اشتراک', x: 'برای فعال شدن اپلیکیشن باید کد اشتراک داشته باشید. این کد را از پشتیبانی می‌گیرید. بعد از وارد کردن کد، اپلیکیشن برای مدتی که خریداری کرده‌اید فعال می‌شود.' },
        { i: 'ℹ️', t: 'درباره ما', x: 'اطلاعات شرکای تجاری، شماره‌های تماس پشتیبانی و توضیحات کوتاه درباره اپلیکیشن.' },
        { i: '🌐', t: 'اینترنت و آفلاین', x: 'فقط بار اول برای بارگذاری سوالات به اینترنت نیاز دارید. بعد از آن، اپلیکیشن کاملاً آفلاین کار می‌کند! حتی بدون اینترنت می‌توانید تست بزنید و از همه بخش‌ها استفاده کنید.' }
      ];

      let html = '<div class="glass-card gold-border" style="text-align:center;margin-bottom:14px;">';
      html += '<h2 class="gold-text">راهنمای کامل اپلیکیشن رتبه</h2>';
      html += '<p class="subtitle">همه چیز به زبان ساده</p>';
      html += '</div>';

      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        html += '<div class="help-item">';
        html += '<div class="help-item-head"><span class="help-item-icon">' + it.i + '</span><h3 class="help-item-title">' + it.t + '</h3></div>';
        html += '<p class="help-item-text">' + it.x + '</p>';
        html += '</div>';
      }

      html += '<button class="btn btn-gold" style="margin:20px 0 40px;" onclick="App.goTo(\'dashboard\')">متوجه شدم، برگرد به خانه</button>';

      el.innerHTML = html;
    },

    renew() {
      alert('🔄 تمدید اشتراک\n\nبرای تمدید اشتراک خود لطفاً با پشتیبانی تماس بگیرید:\n\n📱 دکتر حسینی: 09331359586\n📱 دکتر کریمی: 09123031600\n\nپس از هماهنگی، کد اشتراک جدید برای شما صادر و ارسال می‌شود.');
    },

    upgrade() {
      alert('⬆️ ارتقا به بسته بالاتر\n\nبرای ارتقا به VIP یا ویژه رتبه لطفاً با پشتیبانی تماس بگیرید:\n\n📱 دکتر حسینی: 09331359586\n📱 دکتر کریمی: 09123031600\n\nکد اشتراک جدید برای شما صادر می‌شود.');
    },

    changeCode() {
      if (!confirm('برای تغییر کد اشتراک باید از حساب فعلی خارج شوید و کد جدید وارد کنید. ادامه می‌دهید؟')) return;
      localStorage.removeItem('rotbee_user');
      alert('✅ از حساب خارج شدید. حالا می‌توانید کد اشتراک جدید خود را وارد کنید.');
      if (window.App && App.goTo) App.goTo('login');
    },

    cancelSub() {
      if (!confirm('⚠️ آیا مطمئن هستید که می‌خواهید اشتراک خود را لغو کنید؟\n\nبا این کار دسترسی شما به اپلیکیشن قطع می‌شود و باید دوباره کد اشتراک تهیه کنید.')) return;
      if (!confirm('تأیید نهایی: اشتراک شما لغو شود؟')) return;
      localStorage.removeItem('rotbee_user');
      alert('✅ اشتراک لغو شد.');
      if (window.App && App.goTo) App.goTo('login');
    }
  };

  // Hook showSection + avatar + "?" button (inside load event, after all scripts loaded)
  window.addEventListener('load', function() {
    setTimeout(function() {
      // ۱) Hook showSection (بعد از app.js)
      if (window.App && App.showSection && !window._mydash_hooked) {
        var _orig = App.showSection.bind(App);
        App.showSection = function(n) {
          _orig(n);
          if (n === 'myDashboard') setTimeout(function(){ if (window.MyDash) MyDash.render(); }, 100);
          if (n === 'help') setTimeout(function(){ if (window.MyDash) MyDash.renderHelp(); }, 100);
        };
        window._mydash_hooked = true;
      }
      // ۲) Avatar click
      var avatar = document.querySelector('.lux-avatar');
      if (avatar) {
        avatar.style.cursor = 'pointer';
        avatar.title = 'داشبورد من';
        avatar.onclick = function() { App.goTo('myDashboard'); };
      }
      // ۳) ? button in header
      var headerRight = document.querySelector('.lux-header-right');
      if (headerRight && !headerRight.querySelector('.help-header-btn')) {
        var b = document.createElement('button');
        b.className = 'lux-bell help-header-btn';
        b.innerHTML = '؟';
        b.title = 'راهنمای کامل';
        b.onclick = function() { App.goTo('help'); };
        headerRight.appendChild(b);
      }
    }, 1000);
  });
})();
