'use strict';
/* واجهة نظام المفقودات — HTML/JS صرف (بدون build) تتصل بالـ Laravel API */
const API = window.API_URL;
const $app = document.getElementById('app');
const S = {
  token: localStorage.getItem('lf_token'),
  user: JSON.parse(localStorage.getItem('lf_user') || 'null'),
  meta: { categories: {}, types: {} },
};

/* ---------- أدوات ---------- */
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const go = (h) => { location.hash = h; };
const isAdmin = () => S.user && S.user.role === 'admin';
const dt = (s) => (s ? new Date(s).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const opts = (map, sel) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
const badge = (cls, txt) => `<span class="badge ${esc(cls)}">${esc(txt)}</span>`;
const flash = (m) => (m ? `<div class="flash" role="status">${esc(m)}</div>` : '');
let pendingFlash = '';

function saveSession(token, user) {
  S.token = token; S.user = user;
  localStorage.setItem('lf_token', token);
  localStorage.setItem('lf_user', JSON.stringify(user));
}
function clearSession() {
  S.token = null; S.user = null;
  localStorage.removeItem('lf_token'); localStorage.removeItem('lf_user');
}

async function api(path, { method = 'GET', body, form } = {}) {
  const headers = { Accept: 'application/json' };
  if (S.token) headers.Authorization = 'Bearer ' + S.token;
  let payload;
  if (form) payload = form;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(API + path, { method, headers, body: payload }); }
  catch (e) { throw { status: 0, message: 'تعذّر الاتصال بالسيرفر. تأكد أن الـ Backend شغّال على ' + API, errors: {} }; }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && S.token) { clearSession(); go('#/login'); }
  if (!res.ok) throw { status: res.status, message: data.message || 'حدث خطأ غير متوقع', errors: data.errors || {} };
  return data;
}

/* عرض أخطاء الحقول تحت كل حقل (عنصر p.err[data-for]) */
function showErrors(root, e) {
  root.querySelectorAll('.err').forEach((p) => { p.textContent = ''; });
  const map = e.errors || {};
  let shown = false;
  Object.keys(map).forEach((k) => {
    const p = root.querySelector(`.err[data-for="${k}"]`);
    if (p) { p.textContent = map[k][0]; shown = true; }
  });
  const g = root.querySelector('.err[data-for="_"]');
  if (g && !shown) g.textContent = e.message || '';
}
const fe = (name) => `<p class="err" data-for="${name}"></p>`;

function pager(meta, base) {
  if (!meta || meta.last_page <= 1) return '';
  const link = (p, t, off) => (off ? `<span class="off">${t}</span>` : `<a href="${base(p)}">${t}</a>`);
  let h = link(meta.current_page - 1, 'السابق', meta.current_page <= 1);
  for (let p = 1; p <= meta.last_page; p++) h += p === meta.current_page ? `<span class="cur">${p}</span>` : `<a href="${base(p)}">${p}</a>`;
  return `<nav class="pager">${h + link(meta.current_page + 1, 'التالي', meta.current_page >= meta.last_page)}</nav>`;
}

function navHtml(active) {
  const l = (h, t, k) => `<a href="${h}" class="${active === k ? 'active' : ''}">${t}</a>`;
  return `<nav class="nav">${l('#/items', 'قائمة المفقودات', 'items')}${l('#/items/new', 'إضافة مفقود', 'new')}${l('#/my', 'إعلاناتي وطلباتي', 'my')}${isAdmin() ? l('#/admin', 'لوحة المدير', 'admin') : ''}</nav>`;
}
function setPage(html, { wide = '', active = '' } = {}) {
  $app.className = 'wrap ' + wide;
  $app.innerHTML = (S.user ? navHtml(active) : '') + flash(pendingFlash) + html;
  pendingFlash = '';
  window.scrollTo(0, 0);
}
const loading = () => { $app.innerHTML = '<p class="loading">جاري التحميل...</p>'; };
function fail(e) { setPage(`<div class="panel"><p class="err" style="display:block">${esc(e.message)}</p></div>`); }

/* ---------- الصفحات ---------- */
function pageLogin() {
  setPage(`<div class="panel"><h1>تسجيل الدخول</h1>
    <p class="sub">ادخل لتبحث عن غرضك المفقود أو تعلن عن غرض وجدته.</p>
    <form id="f" novalidate>
      <label for="email">البريد الإلكتروني</label><input type="email" id="email" name="email" dir="ltr" required autofocus>${fe('email')}
      <label for="password">كلمة المرور</label><input type="password" id="password" name="password" dir="ltr" required>${fe('password')}
      <button type="submit" class="btn">دخول</button>
    </form>
    <p class="foot">ليس لديك حساب؟ <a href="#/register">إنشاء حساب جديد</a></p></div>`);
  const f = document.getElementById('f');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const r = await api('/login', { method: 'POST', body: { email: f.email.value.trim(), password: f.password.value } });
      saveSession(r.token, r.user);
      go(r.user.role === 'admin' ? '#/admin' : '#/items');
    } catch (e) { showErrors(f, e); }
  };
}

function pageRegister() {
  setPage(`<div class="panel"><h1>إنشاء حساب</h1>
    <p class="sub">سجّل كطالب لتبدأ.</p>
    <form id="f" novalidate>
      <label for="name">الاسم</label><input type="text" id="name" name="name" required autofocus>${fe('name')}
      <label for="email">البريد الإلكتروني</label><input type="email" id="email" name="email" dir="ltr" required>${fe('email')}
      <label for="password">كلمة المرور (8 أحرف على الأقل)</label><input type="password" id="password" name="password" dir="ltr" required>${fe('password')}
      <label for="pc">تأكيد كلمة المرور</label><input type="password" id="pc" name="password_confirmation" dir="ltr" required>
      <button type="submit" class="btn">إنشاء الحساب</button>
    </form>
    <p class="foot">لديك حساب؟ <a href="#/login">تسجيل الدخول</a></p></div>`);
  const f = document.getElementById('f');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const r = await api('/register', { method: 'POST', body: { name: f.name.value.trim(), email: f.email.value.trim(), password: f.password.value, password_confirmation: f.password_confirmation.value } });
      saveSession(r.token, r.user);
      pendingFlash = 'أهلاً بك! تم إنشاء حسابك.';
      go('#/items');
    } catch (e) { showErrors(f, e); }
  };
}

async function pageItems(q) {
  loading();
  try {
    const qs = new URLSearchParams(q);
    const r = await api('/items?' + qs.toString());
    const cards = r.data.map((i) => `<article class="card">
      <div class="thumb">${i.image_url ? `<img src="${esc(i.image_url)}" alt="${esc(i.title)}">` : 'بدون صورة'}</div>
      <div class="body"><div>${badge(i.type, i.type_label)}</div><h3>${esc(i.title)}</h3>
      <div class="meta">${esc(i.category_label)} · ${esc(i.location)}</div><div class="meta">${esc(i.event_date)}</div>
      <a class="more" href="#/items/${i.id}">عرض التفاصيل</a></div></article>`).join('');
    setPage(`<div class="panel"><div class="head-row"><h1>قائمة المفقودات</h1><a class="btn inline" href="#/items/new">+ إضافة مفقود</a></div>
      <form id="f" class="filters">
        <div><label for="q">بحث</label><input type="text" id="q" name="q" value="${esc(q.q)}" placeholder="اسم الغرض أو المكان"></div>
        <div><label for="category">الفئة</label><select id="category" name="category"><option value="">كل الفئات</option>${opts(S.meta.categories, q.category)}</select></div>
        <div><label for="type">النوع</label><select id="type" name="type"><option value="">الكل</option>${opts(S.meta.types, q.type)}</select></div>
        <div><label for="from">من تاريخ</label><input type="date" id="from" name="from" value="${esc(q.from)}"></div>
        <div><label for="to">إلى تاريخ</label><input type="date" id="to" name="to" value="${esc(q.to)}"></div>
        <div><button type="submit" class="btn">بحث</button></div></form>
      ${r.data.length ? `<div class="grid">${cards}</div>` : '<p class="empty">لا توجد نتائج مطابقة.</p>'}
      ${pager(r.meta, (p) => '#/items?' + new URLSearchParams({ ...q, page: p }))}</div>`, { wide: 'wide xl', active: 'items' });
    document.getElementById('f').onsubmit = (ev) => {
      ev.preventDefault();
      const p = new URLSearchParams();
      new FormData(ev.target).forEach((v, k) => { if (v) p.set(k, v); });
      go('#/items' + (p.toString() ? '?' + p : ''));
    };
  } catch (e) { fail(e); }
}

function pageNew() {
  setPage(`<div class="panel"><h1>إضافة إعلان</h1><p class="sub">أضف تفاصيل غرض فقدته أو وجدته.</p>
    <form id="f" novalidate>
      <label for="type">نوع الإعلان</label><select id="type" name="type"><option value="">— اختر —</option>${opts(S.meta.types)}</select>${fe('type')}
      <label for="title">اسم الغرض</label><input type="text" id="title" name="title" maxlength="120">${fe('title')}
      <label for="category">الفئة</label><select id="category" name="category"><option value="">— اختر —</option>${opts(S.meta.categories)}</select>${fe('category')}
      <label for="description">الوصف</label><textarea id="description" name="description"></textarea>${fe('description')}
      <label for="location">المكان</label><input type="text" id="location" name="location" maxlength="150">${fe('location')}
      <label for="event_date">تاريخ الفقدان / العثور</label><input type="date" id="event_date" name="event_date" max="${new Date().toISOString().slice(0, 10)}">${fe('event_date')}
      <label for="image">صورة (اختياري)</label><input type="file" id="image" name="image" accept="image/png,image/jpeg,image/webp">${fe('image')}
      ${fe('_')}<button type="submit" class="btn">نشر الإعلان</button>
    </form></div>`, { wide: 'wide', active: 'new' });
  const f = document.getElementById('f');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const fd = new FormData(f);
    if (!fd.get('image') || !fd.get('image').size) fd.delete('image');
    try {
      const r = await api('/items', { method: 'POST', form: fd });
      pendingFlash = 'تم نشر الإعلان بنجاح.';
      go('#/items/' + r.item.id);
    } catch (e) { showErrors(f, e); }
  };
}

async function pageShow(id) {
  loading();
  try {
    const r = await api('/items/' + id);
    const i = r.item, c = r.my_claim;
    let box = '';
    if (r.can_claim) {
      box = `<div class="box"><h2 style="margin-top:0">${i.type === 'found' ? 'هذا غرضي — طلب استلام' : 'لقد وجدت هذا الغرض'}</h2>
        <p class="meta">${i.type === 'found' ? 'اكتب أوصافاً تثبت ملكيتك. سيراجعها المدير قبل التسليم.' : 'اكتب أين وجدته وكيف يمكن التأكد منه.'}</p>
        <form id="cf" novalidate><label for="proof">الإثبات / التفاصيل</label><textarea id="proof" name="proof"></textarea>${fe('proof')}
        <button type="submit" class="btn">إرسال الطلب</button></form></div>`;
    } else if (c) {
      box = `<div class="box"><p>حالة طلبك: ${badge(c.status, c.status_label)}</p>${c.admin_note ? `<p class="meta">ملاحظة المدير: ${esc(c.admin_note)}</p>` : ''}</div>`;
    } else if (r.is_owner) {
      box = '<div class="box"><p class="meta">هذا إعلانك. تصلك حالة أي طلب عليه في "إعلاناتي وطلباتي".</p></div>';
    }
    const del = r.can_delete ? `<div class="box"><button type="button" class="btn inline danger" id="del">${r.is_owner ? 'حذف الإعلان' : 'حذف (إشراف)'}</button></div>` : '';
    setPage(`<div class="panel"><div class="head-row"><h1>${esc(i.title)}</h1><div>${badge(i.type, i.type_label)} ${i.status !== 'open' ? badge('returned', 'تم التسليم') : ''}</div></div>
      <div class="detail"><div class="photo">${i.image_url ? `<img src="${esc(i.image_url)}" alt="${esc(i.title)}">` : '<div class="card thumb">بدون صورة</div>'}</div>
      <dl><div class="kv"><dt>الفئة</dt><dd>${esc(i.category_label)}</dd></div><div class="kv"><dt>المكان</dt><dd>${esc(i.location)}</dd></div>
      <div class="kv"><dt>التاريخ</dt><dd>${esc(i.event_date)}</dd></div><div class="kv"><dt>نشره</dt><dd>${esc(i.owner && i.owner.name)}</dd></div>
      <div class="kv"><dt>الوصف</dt><dd style="font-weight:400;white-space:pre-line">${esc(i.description)}</dd></div></dl></div>
      ${box}${del}<p style="margin-top:1.2rem"><a href="#/items">← رجوع للقائمة</a></p></div>`, { wide: 'wide', active: 'items' });
    const cf = document.getElementById('cf');
    if (cf) cf.onsubmit = async (ev) => {
      ev.preventDefault();
      try { const x = await api(`/items/${id}/claims`, { method: 'POST', body: { proof: cf.proof.value } }); pendingFlash = x.message; pageShow(id); }
      catch (e) { showErrors(cf, e); }
    };
    const d = document.getElementById('del');
    if (d) d.onclick = async () => {
      if (!confirm('حذف هذا الإعلان نهائياً؟')) return;
      try { await api('/items/' + id, { method: 'DELETE' }); pendingFlash = 'تم حذف الإعلان.'; go(isAdmin() ? '#/admin/items' : '#/my'); }
      catch (e) { alert(e.message); }
    };
  } catch (e) { fail(e); }
}

async function pageMy() {
  loading();
  try {
    const r = await api('/my');
    const items = r.items.map((i) => `<tr><td>${esc(i.title)}</td><td>${badge(i.type, i.type_label)}</td><td>${esc(i.event_date)}</td><td>${badge(i.status, i.status === 'open' ? 'معروض' : 'تم التسليم')}</td><td>${i.pending_claims_count ?? 0}</td><td><a href="#/items/${i.id}">عرض</a></td></tr>`).join('');
    const claims = r.claims.map((c) => `<tr><td><a href="#/items/${c.item.id}">${esc(c.item.title)}</a></td><td>${dt(c.created_at)}</td><td>${badge(c.status, c.status_label)}</td><td>${esc(c.admin_note || '—')}</td></tr>`).join('');
    setPage(`<div class="panel"><h1>إعلاناتي</h1>
      ${items ? `<div class="table-wrap"><table class="table"><thead><tr><th>الغرض</th><th>النوع</th><th>التاريخ</th><th>الحالة</th><th>طلبات معلّقة</th><th></th></tr></thead><tbody>${items}</tbody></table></div>` : '<p class="empty">لم تنشر أي إعلان بعد.</p>'}
      <h2>طلباتي</h2>
      ${claims ? `<div class="table-wrap"><table class="table"><thead><tr><th>الغرض</th><th>تاريخ الطلب</th><th>الحالة</th><th>ملاحظة المدير</th></tr></thead><tbody>${claims}</tbody></table></div>` : '<p class="empty">لم تقدّم أي طلب بعد.</p>'}</div>`, { wide: 'wide xl', active: 'my' });
  } catch (e) { fail(e); }
}

/* ---------- المدير ---------- */
const adminTabs = (cur) => `<div class="actions">${[['#/admin', 'الرئيسية', 'home'], ['#/admin/claims', 'كل الطلبات', 'claims'], ['#/admin/items', 'إدارة الإعلانات', 'items']].map(([h, t, k]) => `<a class="btn inline ${cur === k ? '' : 'ghost'}" href="${h}">${t}</a>`).join('')}</div>`;

async function pageAdminHome() {
  loading();
  try {
    const r = await api('/admin/stats'), s = r.stats;
    const rows = r.pending_claims.map((c) => `<tr><td>${esc(c.item.title)}</td><td>${esc(c.user.name)}</td><td>${dt(c.created_at)}</td><td><a href="#/admin/claims/${c.id}">مراجعة</a></td></tr>`).join('');
    setPage(`<div class="panel"><div class="head-row"><h1>لوحة المدير</h1>${adminTabs('home')}</div>
      <div class="stats"><div class="stat"><b>${s.pending}</b><span>طلبات قيد المراجعة</span></div><div class="stat"><b>${s.open}</b><span>إعلانات معروضة</span></div>
      <div class="stat"><b>${s.returned}</b><span>أغراض تم تسليمها</span></div><div class="stat"><b>${s.students}</b><span>طلاب مسجلون</span></div></div>
      <h2>أقدم الطلبات المعلّقة</h2>
      ${rows ? `<div class="table-wrap"><table class="table"><thead><tr><th>الغرض</th><th>مقدّم الطلب</th><th>التاريخ</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">لا توجد طلبات معلّقة.</p>'}</div>`, { wide: 'wide xl', active: 'admin' });
  } catch (e) { fail(e); }
}

async function pageAdminClaims(q) {
  loading();
  try {
    const status = q.status || 'pending';
    const r = await api('/admin/claims?' + new URLSearchParams({ status, page: q.page || 1 }));
    const rows = r.data.map((c) => `<tr><td>${esc(c.item.title)}</td><td>${esc(c.user.name)}</td><td dir="ltr" style="text-align:right">${esc(c.user.email)}</td><td>${dt(c.created_at)}</td><td>${badge(c.status, c.status_label)}</td><td><a href="#/admin/claims/${c.id}">${c.status === 'pending' ? 'مراجعة' : 'عرض'}</a></td></tr>`).join('');
    const tabs = [['pending', 'قيد المراجعة'], ['approved', 'مقبولة'], ['rejected', 'مرفوضة'], ['all', 'الكل']].map(([k, t]) => `<a class="btn inline ${status === k ? '' : 'ghost'}" href="#/admin/claims?status=${k}">${t}</a>`).join('');
    setPage(`<div class="panel"><div class="head-row"><h1>طلبات الاستلام</h1><div class="actions">${tabs}</div></div>
      ${rows ? `<div class="table-wrap"><table class="table"><thead><tr><th>الغرض</th><th>مقدّم الطلب</th><th>البريد</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">لا توجد طلبات في هذه الحالة.</p>'}
      ${pager(r.meta, (p) => `#/admin/claims?status=${status}&page=${p}`)}<p><a href="#/admin">← لوحة المدير</a></p></div>`, { wide: 'wide xl', active: 'admin' });
  } catch (e) { fail(e); }
}

async function pageAdminClaim(id) {
  loading();
  try {
    const { claim: c } = await api('/admin/claims/' + id), i = c.item;
    const form = c.status === 'pending' && i.status === 'open'
      ? `<div class="box"><label for="note">ملاحظة المدير (إلزامية عند الرفض)</label><textarea id="note"></textarea>${fe('admin_note')}
         <div class="actions" style="margin-top:1rem"><button type="button" class="btn inline ok" id="ok">قبول وتأكيد الملكية</button><button type="button" class="btn inline danger" id="no">رفض</button></div></div>`
      : `<div class="box"><p>الحالة: ${badge(c.status, c.status_label)}${c.reviewer ? ' — بواسطة ' + esc(c.reviewer.name) : ''} ${c.reviewed_at ? '(' + dt(c.reviewed_at) + ')' : ''}</p>${c.admin_note ? `<p class="meta">الملاحظة: ${esc(c.admin_note)}</p>` : ''}</div>`;
    setPage(`<div class="panel"><div class="head-row"><h1>مراجعة طلب #${c.id}</h1>${badge(c.status, c.status_label)}</div>
      <div class="detail"><div><h2 style="margin-top:0">الغرض</h2>${i.image_url ? `<img src="${esc(i.image_url)}" alt="" style="width:100%;border-radius:8px;border:1px solid var(--line);margin-bottom:.8rem">` : ''}
      <dl><div class="kv"><dt>الاسم</dt><dd><a href="#/items/${i.id}">${esc(i.title)}</a></dd></div><div class="kv"><dt>النوع / الفئة</dt><dd>${esc(i.type_label)} — ${esc(i.category_label)}</dd></div>
      <div class="kv"><dt>المكان / التاريخ</dt><dd>${esc(i.location)} — ${esc(i.event_date)}</dd></div>
      <div class="kv"><dt>الوصف الأصلي</dt><dd style="font-weight:400;white-space:pre-line">${esc(i.description)}</dd></div>
      <div class="kv"><dt>ناشر الإعلان</dt><dd>${esc(i.owner && i.owner.name)}</dd></div></dl></div>
      <div><h2 style="margin-top:0">مقدّم الطلب</h2><dl><div class="kv"><dt>الاسم</dt><dd>${esc(c.user.name)}</dd></div>
      <div class="kv"><dt>البريد</dt><dd dir="ltr" style="text-align:right">${esc(c.user.email)}</dd></div><div class="kv"><dt>تاريخ الطلب</dt><dd>${dt(c.created_at)}</dd></div>
      <div class="kv"><dt>الإثبات المقدّم</dt><dd style="font-weight:400;white-space:pre-line">${esc(c.proof)}</dd></div></dl></div></div>
      ${form}<p style="margin-top:1.2rem"><a href="#/admin/claims">← رجوع للطلبات</a></p></div>`, { wide: 'wide', active: 'admin' });
    const act = (kind) => async () => {
      const note = document.getElementById('note').value;
      if (kind === 'approve' && !confirm('تأكيد الملكية وتسجيل الغرض كمُسلَّم؟')) return;
      try { const r = await api(`/admin/claims/${id}/${kind}`, { method: 'POST', body: { admin_note: note } }); pendingFlash = r.message; go('#/admin'); }
      catch (e) { showErrors($app, e); if (!Object.keys(e.errors || {}).length) alert(e.message); }
    };
    if (document.getElementById('ok')) { document.getElementById('ok').onclick = act('approve'); document.getElementById('no').onclick = act('reject'); }
  } catch (e) { fail(e); }
}

async function pageAdminItems(q) {
  loading();
  try {
    const status = q.status || 'all';
    const r = await api('/admin/items?' + new URLSearchParams({ status, page: q.page || 1 }));
    const rows = r.data.map((i) => `<tr><td><a href="#/items/${i.id}">${esc(i.title)}</a></td><td>${badge(i.type, i.type_label)}</td><td>${esc(i.category_label)}</td><td>${esc(i.owner && i.owner.name)}</td><td>${esc(i.event_date)}</td><td>${badge(i.status, i.status === 'open' ? 'معروض' : 'تم التسليم')}</td><td><button type="button" class="btn small" style="color:var(--danger);border-color:var(--danger)" data-del="${i.id}">حذف</button></td></tr>`).join('');
    const tabs = [['all', 'الكل'], ['open', 'معروضة'], ['returned', 'مُسلَّمة']].map(([k, t]) => `<a class="btn inline ${status === k ? '' : 'ghost'}" href="#/admin/items?status=${k}">${t}</a>`).join('');
    setPage(`<div class="panel"><div class="head-row"><h1>إدارة الإعلانات</h1><div class="actions">${tabs}</div></div>
      ${rows ? `<div class="table-wrap"><table class="table"><thead><tr><th>الغرض</th><th>النوع</th><th>الفئة</th><th>الناشر</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">لا توجد إعلانات.</p>'}
      ${pager(r.meta, (p) => `#/admin/items?status=${status}&page=${p}`)}<p><a href="#/admin">← لوحة المدير</a></p></div>`, { wide: 'wide xl', active: 'admin' });
    $app.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => {
      if (!confirm('حذف هذا الإعلان نهائياً؟')) return;
      try { await api('/items/' + b.dataset.del, { method: 'DELETE' }); pendingFlash = 'تم حذف الإعلان.'; pageAdminItems(q); } catch (e) { alert(e.message); }
    }; });
  } catch (e) { fail(e); }
}

/* ---------- الموجّه (Router) ---------- */
const routes = [
  [/^\/login$/, () => pageLogin(), 'guest'],
  [/^\/register$/, () => pageRegister(), 'guest'],
  [/^\/items$/, (m, q) => pageItems(q), 'user'],
  [/^\/items\/new$/, () => pageNew(), 'user'],
  [/^\/items\/(\d+)$/, (m) => pageShow(m[1]), 'user'],
  [/^\/my$/, () => pageMy(), 'user'],
  [/^\/admin$/, () => pageAdminHome(), 'admin'],
  [/^\/admin\/claims$/, (m, q) => pageAdminClaims(q), 'admin'],
  [/^\/admin\/claims\/(\d+)$/, (m) => pageAdminClaim(m[1]), 'admin'],
  [/^\/admin\/items$/, (m, q) => pageAdminItems(q), 'admin'],
];

function renderChrome() {
  document.getElementById('who').classList.toggle('hidden', !S.user);
  document.getElementById('who-name').textContent = S.user ? S.user.name : '';
}

function router() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  renderChrome();
  if (path === '/') return go(S.user ? (isAdmin() ? '#/admin' : '#/items') : '#/login');
  const hit = routes.find(([re]) => re.test(path));
  if (!hit) return go(S.user ? '#/items' : '#/login');
  const [re, fn, need] = hit;
  if (need === 'guest' && S.user) return go('#/items');
  if (need !== 'guest' && !S.user) return go('#/login');
  if (need === 'admin' && !isAdmin()) return go('#/items');
  fn(path.match(re), q);
}

document.getElementById('logout').onclick = async () => {
  try { await api('/logout', { method: 'POST' }); } catch (e) { /* تجاهل */ }
  clearSession(); go('#/login'); renderChrome();
};
window.addEventListener('hashchange', router);

(async function boot() {
  try { S.meta = await api('/meta'); } catch (e) { return fail(e); }
  if (S.token) { try { const r = await api('/me'); S.user = r.user; localStorage.setItem('lf_user', JSON.stringify(r.user)); } catch (e) { if (e.status === 401) clearSession(); } }
  router();
})();
