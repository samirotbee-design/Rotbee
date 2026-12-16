(function() {
  window.Laws = {
    mode: 'topic',

    setMode(mode, btn) {
      this.mode = mode;
      document.querySelectorAll('.law-tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      const input = document.getElementById('lawsInput');
      if (mode === 'article') {
        input.placeholder = 'شماره ماده (مثلاً ۱۰ یا ۲۲۰)';
      } else {
        input.placeholder = 'موضوع یا کلمه کلیدی (مثلاً خیار)';
      }
    },

    search() {
      const q = document.getElementById('lawsInput').value.trim();
      const el = document.getElementById('lawsResults');
      if (!q) { el.innerHTML = ''; return; }

      const questions = (window.App && App.questions) || [];
      if (questions.length === 0) {
        el.innerHTML = '<div class="card" style="text-align:center;color:#9fb0d0;">سوالات هنوز بارگذاری نشده...</div>';
        return;
      }

      let results = [];
      if (this.mode === 'article') {
        const num = q.replace(/[^0-9۰-۹]/g, '').replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
        if (!num) {
          el.innerHTML = '<div class="card" style="text-align:center;color:#9fb0d0;">شماره ماده را وارد کنید</div>';
          return;
        }
        const pat = new RegExp('ماده\\s*' + num);
        results = questions.filter(x =>
          (x.questionText && pat.test(x.questionText)) ||
          (x.explanation && pat.test(x.explanation)) ||
          (x.subject && pat.test(x.subject))
        );
      } else {
        const words = q.split(/\s+/).filter(w => w.length > 1);
        results = questions.filter(x => {
          const text = (x.questionText || '') + ' ' + (x.explanation || '') + ' ' + (x.subject || '') + ' ' + (x.category || '');
          return words.every(w => text.includes(w));
        });
      }

      if (results.length === 0) {
        el.innerHTML = '<div class="card" style="text-align:center;color:#9fb0d0;">نتیجه‌ای یافت نشد. کلمه دیگری امتحان کنید.</div>';
        return;
      }

      const count = results.length;
      const shown = results.slice(0, 30);
      el.innerHTML =
        '<div class="card" style="text-align:center;color:var(--gold);font-weight:700;font-size:14px;">🔍 ' + toFaNum(count) + ' نتیجه پیدا شد</div>' +
        shown.map(r => `
          <div class="result-card">
            <p style="font-size:13.5px;font-weight:bold;margin-bottom:6px;line-height:1.7;">${r.questionText}</p>
            <p style="font-size:11px;color:#9fb0d0;">📚 ${r.category || '---'} • ${r.subject || '---'}</p>
            <div class="result-explanation">💡 ${r.explanation || 'بدون توضیح'}</div>
          </div>
        `).join('');
    }
  };

  function toFaNum(n) {
    return String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      document.querySelectorAll('.quick-circle').forEach(btn => {
        if (btn.textContent.includes('قوانین')) {
          btn.onclick = (e) => { e.preventDefault(); App.goTo('laws'); };
        }
      });
    }, 500);
  });
})();
