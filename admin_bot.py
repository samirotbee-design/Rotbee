from flask import Flask, request, jsonify, session, redirect
from werkzeug.utils import secure_filename
import sqlite3, os, json, hashlib, uuid
from datetime import datetime

app = Flask(__name__)
app.secret_key = 'rotbee-admin-2026'
UP = 'uploads'; os.makedirs(UP, exist_ok=True)
DB = 'admin_bot.db'

def db():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row; return c

c = db()
c.executescript('''
CREATE TABLE IF NOT EXISTS cfg(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS cats(id INTEGER PRIMARY KEY AUTOINCREMENT, n TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS tops(id INTEGER PRIMARY KEY AUTOINCREMENT, n TEXT, cat INTEGER);
CREATE TABLE IF NOT EXISTS flds(id INTEGER PRIMARY KEY AUTOINCREMENT, n TEXT, top INTEGER);
CREATE TABLE IF NOT EXISTS qs(id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, a TEXT, b TEXT, c TEXT, d TEXT, r TEXT, e TEXT, f INTEGER);
CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY AUTOINCREMENT, n TEXT, ty TEXT, p TEXT, f INTEGER, ts TEXT);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, did TEXT UNIQUE, n TEXT, m TEXT, ts TEXT);
CREATE TABLE IF NOT EXISTS th(id INTEGER PRIMARY KEY AUTOINCREMENT, did TEXT, s TEXT, sc INTEGER, tt INTEGER, dt TEXT);
''')
c.commit(); c.close()

# Migrate DB (last_seen + new tables)
_m = db()
try: _m.execute("ALTER TABLE users ADD COLUMN last_seen TEXT")
except: pass
_m.execute("CREATE TABLE IF NOT EXISTS user_plans(did TEXT PRIMARY KEY, data TEXT)")
_m.execute("CREATE TABLE IF NOT EXISTS user_spaced(did TEXT PRIMARY KEY, data TEXT)")
_m.execute("CREATE TABLE IF NOT EXISTS user_habits(did TEXT PRIMARY KEY, data TEXT)")
_m.commit()
_m.close()

ADMIN = 'یاسر'
def hp(p): return hashlib.sha256(p.encode()).hexdigest()
def gc(k):
    c=db(); r=c.execute("SELECT v FROM cfg WHERE k=?",(k,)).fetchone(); c.close(); return r['v'] if r else None
def sc(k,v):
    c=db(); c.execute("INSERT OR REPLACE INTO cfg(k,v) VALUES(?,?)",(k,v)); c.commit(); c.close()
def lg(): return session.get('a')==True

CSS = '''*{box-sizing:border-box;margin:0;padding:0;font-family:Vazirmatn,Tahoma,sans-serif}
body{background:radial-gradient(ellipse at 30% 0%,#1a316b 0%,transparent 55%),radial-gradient(ellipse at 80% 100%,#2a1a4a 0%,transparent 50%),linear-gradient(180deg,#060d1f,#0a1730);color:#f3f6ff;min-height:100vh}
.stars{position:fixed;inset:0;pointer-events:none;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#ffe082 50%,transparent 51%),radial-gradient(1px 1px at 60% 20%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 80% 60%,#ffe082 50%,transparent 51%),radial-gradient(1px 1px at 40% 80%,#fff 50%,transparent 51%);opacity:.5}
.gold{color:#f5c542}
.box{background:linear-gradient(160deg,rgba(19,38,79,.9),rgba(10,22,48,.95));border:1px solid rgba(245,197,66,.3);border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
input,textarea,select{width:100%;padding:11px;margin:5px 0;background:rgba(6,13,31,.8);border:1px solid rgba(245,197,66,.3);border-radius:10px;color:#fff;font-family:inherit;font-size:13px}
input:focus,textarea:focus,select:focus{outline:none;border-color:#f5c542}
.btn{padding:9px 16px;background:linear-gradient(135deg,#ffe082,#f5c542,#c9971c);color:#081226;border:none;border-radius:10px;font-family:inherit;font-size:13px;font-weight:bold;cursor:pointer;margin:4px}
.btn.d{background:rgba(248,113,113,.3);color:#f87171;border:1px solid #f87171}
.btn.s{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2)}
.row{display:flex;gap:8px;align-items:center;padding:10px;background:rgba(0,0,0,.2);border-radius:10px;margin-bottom:8px}
.err{background:rgba(248,113,113,.15);color:#fecaca;padding:10px;border-radius:8px;margin:8px 0;font-size:12px}
h2{color:#f5c542;font-size:16px;margin-bottom:12px}
.nav{position:fixed;bottom:0;left:0;right:0;background:rgba(7,15,36,.95);border-top:1px solid rgba(245,197,66,.3);display:flex;padding:6px;z-index:100}
.nav button{flex:1;background:none;border:none;color:#8ea2c9;font-family:inherit;font-size:10px;padding:8px 4px;cursor:pointer}
.nav button.on{color:#f5c542;font-weight:bold}
.wrap{max-width:900px;margin:0 auto;padding:20px 14px 100px;position:relative;z-index:2}
'''
STARS = '<div class="stars"></div>'

def lg_pg(err=''):
    e = f'<div class="err">{err}</div>' if err else ''
    return f'''<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود</title><style>{CSS}
.wrap{{max-width:400px;margin:80px auto;padding:20px}}</style></head><body>{STARS}<div class="wrap"><div class="box">
<h2 style="text-align:center">🔐 پنل ادمین رتبه</h2>
<p style="text-align:center;color:#9fb0d0;font-size:12px;margin-bottom:18px">نام کاربری: یاسر</p>
<form method="POST" action="/login">
<input name="u" placeholder="نام کاربری" required autocomplete="off">
<input name="p" type="password" placeholder="رمز عبور" required>
{e}
<button class="btn" style="width:100%;padding:13px" type="submit">ورود</button>
</form>
<p style="text-align:center;font-size:11px;color:#6a7ea8;margin-top:14px">بار اول: هر رمزی که وارد کنید ذخیره می‌شود</p>
</div></div></body></html>'''

def admin_pg():
    return f'''<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ادمین</title><style>{CSS}</style></head><body>{STARS}
<div class="wrap">
<div class="box"><h2>👨‍💼 پنل ادمین رتبه</h2>
<button class="btn s" onclick="logout()">🚪 خروج</button>
<button class="btn s" onclick="showSec('help')">❓ راهنما</button>
</div>
<div id="content">در حال بارگذاری...</div>
</div>
<div class="nav">
<button id="b-cat" onclick="showSec('cat')">📁 دسته</button>
<button id="b-top" onclick="showSec('top')">📂 مبحث</button>
<button id="b-fld" onclick="showSec('fld')">🎯 فیلد</button>
<button id="b-q" onclick="showSec('q')">❓ سوال</button>
<button id="b-files" onclick="showSec('files')">📎 فایل</button>
<button id="b-users" onclick="showSec('users')">👥 کاربر</button>
</div>
<script>
const API = {{
  get:u=>fetch('/api/'+u).then(r=>r.json()),
  post:(u,d)=>fetch('/api/'+u,{{method:'POST',headers:{{'Content-Type':'application/json'}},body:JSON.stringify(d)}}).then(r=>r.json()),
  del:u=>fetch('/api/'+u,{{method:'DELETE'}}).then(r=>r.json())
}};
const SEC = {{
cat:async()=>{{
  const cs = await API.get('cats');
  let h='<div class="box"><h2>📁 دسته‌بندی‌ها</h2>';
  h+='<input id="nc" placeholder="نام دسته جدید..."><button class="btn" onclick="addC()">+ افزودن</button>';
  cs.forEach(c=>h+=`<div class="row"><span style="flex:1">${{c.n}}</span><button class="btn d" onclick="delC(${{c.id}})">🗑</button></div>`);
  return h+'</div>';
}},
top:async()=>{{
  const ts=await API.get('tops'),cs=await API.get('cats');
  let h='<div class="box"><h2>📂 مبحث‌ها</h2>';
  h+='<select id="tc">'+cs.map(c=>`<option value="${{c.id}}">${{c.n}}</option>`).join('')+'</select>';
  h+='<input id="nt" placeholder="نام مبحث..."><button class="btn" onclick="addT()">+ افزودن</button>';
  ts.forEach(t=>h+=`<div class="row"><span style="flex:1">${{t.n}} <small style="color:#9fb0d0">[${{t.cat_name||'-'}}]</small></span><button class="btn d" onclick="delT(${{t.id}})">🗑</button></div>`);
  return h+'</div>';
}},
fld:async()=>{{
  const fs=await API.get('flds'),ts=await API.get('tops');
  let h='<div class="box"><h2>🎯 فیلدها</h2>';
  h+='<select id="ft">'+ts.map(t=>`<option value="${{t.id}}">${{t.n}}</option>`).join('')+'</select>';
  h+='<input id="nf" placeholder="نام فیلد..."><button class="btn" onclick="addF()">+ افزودن</button>';
  fs.forEach(f=>h+=`<div class="row"><span style="flex:1">${{f.n}} <small style="color:#9fb0d0">[${{f.top_name||'-'}}]</small></span><button class="btn d" onclick="delF(${{f.id}})">🗑</button></div>`);
  return h+'</div>';
}},
q:async()=>{{
  const qs=await API.get('qs'),fs=await API.get('flds');
  let h='<div class="box"><h2>➕ افزودن سوال</h2>';
  h+='<select id="qf">'+fs.map(f=>`<option value="${{f.id}}">${{f.n}}</option>`).join('')+'</select>';
  h+='<textarea id="qt" placeholder="متن سوال..." rows="2"></textarea>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">';
  h+='<input id="qa" placeholder="گزینه A"><input id="qb" placeholder="گزینه B">';
  h+='<input id="qc" placeholder="گزینه C"><input id="qd" placeholder="گزینه D"></div>';
  h+='<select id="qr"><option value="A">پاسخ A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option></select>';
  h+='<textarea id="qe" placeholder="توضیح..." rows="2"></textarea>';
  h+='<button class="btn" onclick="addQ()">+ افزودن</button></div>';
  h+='<div class="box"><h2>📋 سوالات ('+qs.length+')</h2>';
  qs.slice(0,50).forEach(q=>h+=`<div class="row"><span style="flex:1;font-size:11px">${{q.t.substring(0,70)}} <small style="color:#9fb0d0">[${{q.fld_name||'-'}}]</small></span><button class="btn d" onclick="delQ(${{q.id}})">🗑</button></div>`);
  h+='<button class="btn s" onclick="expQ()">📥 دانلود questions.json</button></div>';
  return h;
}},
files:async()=>{{
  const fs=await API.get('files'),flds=await API.get('flds');
  let h='<div class="box"><h2>📎 آپلود فایل</h2>';
  h+='<select id="ff">'+flds.map(f=>`<option value="${{f.id}}">${{f.n}}</option>`).join('')+'</select>';
  h+='<select id="fty"><option value="video">🎬 ویدیو</option><option value="pdf">📄 PDF</option><option value="note">📝 جزوه</option></select>';
  h+='<input id="ffile" type="file"><button class="btn" onclick="upF()">📤 آپلود</button></div>';
  h+='<div class="box"><h2>📁 فایل‌ها ('+fs.length+')</h2>';
  fs.forEach(f=>h+=`<div class="row"><span style="flex:1">${{f.n}} <small style="color:#9fb0d0">[${{f.ty}}]</small></span><button class="btn d" onclick="delFi(${{f.id}})">🗑</button></div>`);
  if(!fs.length) h+='<p style="text-align:center;color:#9fb0d0;font-size:12px">هیچ فایلی نیست</p>';
  return h+'</div>';
}},
users:async()=>{{
  const us=await API.get('users'),th=await API.get('th');
  let h='<div class="box"><h2>👥 کاربران ('+us.length+')</h2>';
  us.forEach(u=>h+=`<div class="row" style="flex-direction:column;align-items:flex-start"><b>${{u.n}} <small style="color:#9fb0d0;font-family:monospace">${{u.did}}</small></b><span style="font-size:11px;color:#9fb0d0">${{u.m}} - ${{u.ts}}</span></div>`);
  if(!us.length) h+='<p style="text-align:center;color:#9fb0d0;font-size:12px">هنوز کاربری نیست (کاربرا باید در اپ دکمه Sync رو بزنن)</p>';
  h+='</div><div class="box"><h2>📊 تست‌ها ('+th.length+')</h2>';
  th.slice(0,30).forEach(t=>h+=`<div class="row"><span style="flex:1">${{t.s}} - ${{t.sc}}/${{t.tt}}</span><small>${{t.dt}}</small></div>`);
  return h+'</div>';
}},
help:async()=>`<div class="box"><h2>❓ راهنمای پنل</h2><p style="line-height:2.2;font-size:13px">
<b class="gold">📁 دسته:</b> دسته اصلی (مثل حقوق مدنی).<br>
<b class="gold">📂 مبحث:</b> زیرشاخه‌های دسته (مثل بیع).<br>
<b class="gold">🎯 فیلد:</b> ریزتر (مثل شرایط صحت بیع).<br>
<b class="gold">❓ سوال:</b> متن + ۴ گزینه + پاسخ صحیح + توضیح. در پایان «دانلود questions.json» بزن.<br>
<b class="gold">📎 فایل:</b> ویدیو، PDF یا جزوه آپلود کن.<br>
<b class="gold">👥 کاربران:</b> هر کاربری که اپ رو با این سرور سینک کنه اینجا میاد.<br>
<b class="gold">📥 Export:</b> فایل questions.json را بگیر، در ریپو گیت‌هاب جایگزین کن، بعد push کن. اپ خودکار آپدیت می‌شه.<br>
</p></div>`
}};
function showSec(n){{
  document.querySelectorAll('.nav button').forEach(b=>b.classList.remove('on'));
  const b=document.getElementById('b-'+n); if(b) b.classList.add('on');
  SEC[n]().then(h=>document.getElementById('content').innerHTML=h);
}}
async function addC(){{const n=document.getElementById('nc').value.trim();if(!n)return;await API.post('cats',{{n}});showSec('cat');}}
async function delC(i){{if(!confirm('حذف؟'))return;await API.del('cats/'+i);showSec('cat');}}
async function addT(){{const n=document.getElementById('nt').value.trim(),cat=+document.getElementById('tc').value;if(!n)return;await API.post('tops',{{n,cat}});showSec('top');}}
async function delT(i){{if(!confirm('حذف؟'))return;await API.del('tops/'+i);showSec('top');}}
async function addF(){{const n=document.getElementById('nf').value.trim(),top=+document.getElementById('ft').value;if(!n)return;await API.post('flds',{{n,top}});showSec('fld');}}
async function delF(i){{if(!confirm('حذف؟'))return;await API.del('flds/'+i);showSec('fld');}}
async function addQ(){{const d={{t:document.getElementById('qt').value,a:document.getElementById('qa').value,b:document.getElementById('qb').value,c:document.getElementById('qc').value,d:document.getElementById('qd').value,r:document.getElementById('qr').value,e:document.getElementById('qe').value,f:+document.getElementById('qf').value}};if(!d.t||!d.a)return;await API.post('qs',d);showSec('q');}}
async function delQ(i){{if(!confirm('حذف؟'))return;await API.del('qs/'+i);showSec('q');}}
async function expQ(){{const r=await fetch('/api/export');const b=await r.blob();const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='questions.json';a.click();}}
async function upF(){{const f=document.getElementById('ffile').files[0];if(!f)return;const fd=new FormData();fd.append('file',f);fd.append('ty',document.getElementById('fty').value);fd.append('f',document.getElementById('ff').value);await fetch('/api/files',{{method:'POST',body:fd}});showSec('files');}}
async function delFi(i){{if(!confirm('حذف؟'))return;await API.del('files/'+i);showSec('files');}}
function logout(){{if(confirm('خروج؟'))location.href='/logout';}}
showSec('cat');
</script></body></html>'''

@app.route('/')
def root():
    if lg(): return redirect('/admin')
    return lg_pg()

@app.route('/login', methods=['POST'])
def login():
    u = request.form.get('u','').strip()
    p = request.form.get('p','')
    if u != ADMIN: return lg_pg('نام کاربری نامعتبر')
    if not p: return lg_pg('رمز الزامی')
    s = gc('pass')
    if not s:
        sc('pass', hp(p)); session['a']=True; return redirect('/admin')
    if s != hp(p): return lg_pg('رمز اشتباه')
    session['a']=True; return redirect('/admin')

@app.route('/logout')
def logout():
    session.clear(); return redirect('/')

@app.route('/admin')
def admin():
    if not lg(): return redirect('/')
    return admin_pg()

def R(): return jsonify({'e':'unauth'}),401

@app.route('/api/cats', methods=['GET','POST'])
def api_cats():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT * FROM cats ORDER BY n").fetchall(); c.close()
        return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    try: c.execute("INSERT INTO cats(n) VALUES(?)",(d.get('n',''),)); c.commit()
    except: pass
    c.close(); return jsonify({'ok':1})

@app.route('/api/cats/<int:i>', methods=['DELETE'])
def del_cat(i):
    if not lg(): return R()
    c=db(); c.execute("DELETE FROM cats WHERE id=?",(i,)); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/tops', methods=['GET','POST'])
def api_tops():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT t.*,c.n as cat_name FROM tops t LEFT JOIN cats c ON c.id=t.cat ORDER BY t.n").fetchall()
        c.close(); return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    c.execute("INSERT INTO tops(n,cat) VALUES(?,?)",(d.get('n',''),d.get('cat',0))); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/tops/<int:i>', methods=['DELETE'])
def del_top(i):
    if not lg(): return R()
    c=db(); c.execute("DELETE FROM tops WHERE id=?",(i,)); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/flds', methods=['GET','POST'])
def api_flds():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT f.*,t.n as top_name FROM flds f LEFT JOIN tops t ON t.id=f.top ORDER BY f.n").fetchall()
        c.close(); return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    c.execute("INSERT INTO flds(n,top) VALUES(?,?)",(d.get('n',''),d.get('top',0))); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/flds/<int:i>', methods=['DELETE'])
def del_fld(i):
    if not lg(): return R()
    c=db(); c.execute("DELETE FROM flds WHERE id=?",(i,)); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/qs', methods=['GET','POST'])
def api_qs():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT q.*,f.n as fld_name FROM qs q LEFT JOIN flds f ON f.id=q.f ORDER BY q.id DESC").fetchall()
        c.close(); return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    c.execute("INSERT INTO qs(t,a,b,c,d,r,e,f) VALUES(?,?,?,?,?,?,?,?)",
        (d.get('t',''),d.get('a',''),d.get('b',''),d.get('c',''),d.get('d',''),d.get('r','A'),d.get('e',''),d.get('f',0)))
    c.commit(); c.close(); return jsonify({'ok':1})

@app.route('/api/qs/<int:i>', methods=['DELETE'])
def del_q(i):
    if not lg(): return R()
    c=db(); c.execute("DELETE FROM qs WHERE id=?",(i,)); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/files', methods=['GET','POST'])
def api_files():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT * FROM files ORDER BY ts DESC").fetchall(); c.close()
        return jsonify([dict(x) for x in r])
    f=request.files.get('file')
    if not f: return jsonify({'e':'no file'}),400
    n=secure_filename(f.filename or 'file') or 'file'
    safe=str(uuid.uuid4())[:8]+'_'+n
    f.save(os.path.join(UP,safe))
    c.execute("INSERT INTO files(n,ty,p,f,ts) VALUES(?,?,?,?,?)",
        (n,request.form.get('ty','file'),safe,int(request.form.get('f',0) or 0),datetime.now().isoformat()))
    c.commit(); c.close(); return jsonify({'ok':1})

@app.route('/api/files/<int:i>', methods=['DELETE'])
def del_file(i):
    if not lg(): return R()
    c=db(); r=c.execute("SELECT p FROM files WHERE id=?",(i,)).fetchone()
    if r:
        try: os.remove(os.path.join(UP,r['p']))
        except: pass
    c.execute("DELETE FROM files WHERE id=?",(i,)); c.commit(); c.close()
    return jsonify({'ok':1})

@app.route('/api/users', methods=['GET','POST'])
def api_users():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        try:
            r=c.execute("SELECT * FROM users ORDER BY COALESCE(last_seen,ts) DESC").fetchall()
        except:
            r=c.execute("SELECT * FROM users ORDER BY ts DESC").fetchall()
        c.close()
        return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    try: c.execute("INSERT INTO users(did,n,m,ts) VALUES(?,?,?,?)",
        (d.get('did',''),d.get('n',''),d.get('m',''),datetime.now().isoformat()))
    except: pass
    c.commit(); c.close(); return jsonify({'ok':1})

@app.route('/api/th', methods=['GET','POST'])
def api_th():
    if not lg(): return R()
    c=db()
    if request.method=='GET':
        r=c.execute("SELECT * FROM th ORDER BY dt DESC LIMIT 200").fetchall(); c.close()
        return jsonify([dict(x) for x in r])
    d=request.get_json() or {}
    c.execute("INSERT INTO th(did,s,sc,tt,dt) VALUES(?,?,?,?,?)",
        (d.get('did',''),d.get('s',''),d.get('sc',0),d.get('tt',0),datetime.now().isoformat()))
    c.commit(); c.close(); return jsonify({'ok':1})

@app.route('/api/export')
def export():
    if not lg(): return 'unauth',401
    c=db()
    r=c.execute("SELECT q.t,q.a,q.b,q.c,q.d,q.r,q.e,f.n as fn,t.n as tn,ct.n as cn FROM qs q LEFT JOIN flds f ON f.id=q.f LEFT JOIN tops t ON t.id=f.top LEFT JOIN cats ct ON ct.id=t.cat").fetchall()
    c.close()
    qs=[]
    for x in r:
        qs.append({'questionText':x['t'],'optionA':x['a'],'optionB':x['b'],'optionC':x['c'],'optionD':x['d'],'correctOption':x['r'],'explanation':x['e'],'subject':x['fn'] or 'عمومی','category':x['cn'] or 'عمومی'})
    data={'questions':qs}
    return app.response_class(json.dumps(data,ensure_ascii=False,indent=2),mimetype='application/json',headers={'Content-Disposition':'attachment; filename=questions.json'})

@app.route('/api/sync', methods=['POST'])
def api_sync():
    d=request.get_json() or {}; did=d.get('deviceId','')
    if not did: return jsonify({'ok':0})
    c=db()
    now = datetime.now().isoformat()
    try:
        row = c.execute("SELECT id FROM users WHERE did=?", (did,)).fetchone()
        if row:
            c.execute("UPDATE users SET n=?, m=?, last_seen=? WHERE did=?",
                (d.get('name',''), d.get('mobile',''), now, did))
        else:
            c.execute("INSERT INTO users(did,n,m,ts,last_seen) VALUES(?,?,?,?,?)",
                (did, d.get('name',''), d.get('mobile',''), now, now))
    except:
        try: c.execute("INSERT OR IGNORE INTO users(did,n,m,ts) VALUES(?,?,?,?)",
            (did, d.get('name',''), d.get('mobile',''), now))
        except: pass
    for a in (d.get('attempts') or []):
        try: c.execute("INSERT INTO th(did,s,sc,tt,dt) VALUES(?,?,?,?,?)",
            (did, a.get('subject',''), a.get('score',0), a.get('total',0), now))
        except: pass
    if d.get('planner'):
        try: c.execute("INSERT OR REPLACE INTO user_plans(did,data) VALUES(?,?)",
            (did, json.dumps(d['planner'], ensure_ascii=False)))
        except: pass
    if d.get('spaced'):
        try: c.execute("INSERT OR REPLACE INTO user_spaced(did,data) VALUES(?,?)",
            (did, json.dumps(d['spaced'], ensure_ascii=False)))
        except: pass
    if d.get('habits'):
        try: c.execute("INSERT OR REPLACE INTO user_habits(did,data) VALUES(?,?)",
            (did, json.dumps(d['habits'], ensure_ascii=False)))
        except: pass
    c.commit(); c.close()
    return jsonify({'ok':1})



@app.after_request
def cors(r):
    r.headers['Access-Control-Allow-Origin'] = '*'
    r.headers['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS'
    r.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    return r

@app.route('/api/<path:p>', methods=['OPTIONS'])
def cors_opt(p):
    return '', 204

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
