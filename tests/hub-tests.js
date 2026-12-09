/* ---- Innovista Shule tests: STS served at /sts/ on the Hub shares the Hub's one sign-in ---- */
(async () => {
  let f4 = 0, n4 = 0; const ok = (c, m) => { n4++; if (!c) { f4++; console.log('HUB FAIL', m); } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms = 20000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout'); await sleep(15); } };
  const S = makeMock(); globalThis.fetch = S.fetch; globalThis.navigator.userAgent = 'Linux Android 14';
  const HK = 'sb-fdfezzqqzdqoxbkweffo-auth-token';
  const usr = { id: 'u9-0000-4000-8000-000000000000', email: 'mwalimu@kinzudi.test', password: 'mwalimu2026' }; S.users.set(usr.id, usr);
  const hubSignIn = () => { const r = S.handle('POST', 'https://x/auth/v1/token?grant_type=password', { apikey: 'k' }, JSON.stringify({ email: usr.email, password: usr.password })); const s = JSON.parse(r.body); s.user.user_metadata = { full_name: 'Reuben Maige Lyebu' }; localStorage.setItem(HK, JSON.stringify(s)); return s; };
  const open = async () => { clearTimeout(CLOUD.timer); await until(() => !CLOUD.syncing); SESS = null; META = {}; DB = blankDB(); SEC.locked = false; SEC.lock = null; document.querySelector('#auth').classList.add('hid'); document.querySelector('#app').classList.remove('hid'); await cloudBoot(); await until(() => !CLOUD.syncing); clearTimeout(CLOUD.timer); };
  const authShown = () => !document.querySelector('#auth').classList.contains('hid');
  const hub = () => JSON.parse(localStorage.getItem(HK) || 'null');

  ok(ONHUB === true, 'served at /sts/ counts as the Hub');
  { const h = document.getElementById('shule-home'); ok(h && h.href === '/', 'inside Innovista Shule: a button back to its home'); }
  // 1. signed in on the Hub only: STS opens without its own sign-in
  const h1 = hubSignIn(); await open();
  ok(!authShown() && SESS && SESS.user.id === usr.id && SESS.access_token === h1.access_token, 'Hub sign-in reused, no second sign-in');
  ok(JSON.parse(localStorage.getItem(SESSKEY)).access_token === h1.access_token, 'STS keeps its own copy too');
  // 2. STS refreshes: the Hub copy gets the new tokens, and keeps the Hub's user details
  SESS.expires_at = Math.floor(Date.now() / 1000) - 5; saveSess(); const oldRefresh = SESS.refresh_token;
  await ensureToken();
  ok(SESS.refresh_token !== oldRefresh && hub().refresh_token === SESS.refresh_token && hub().access_token === SESS.access_token, 'refresh written back to the Hub copy');
  ok(hub().user.user_metadata && hub().user.user_metadata.full_name === 'Reuben Maige Lyebu', 'Hub user details kept');
  // 3. another app on the Hub refreshed first: STS takes those tokens instead of refreshing an old one
  const fresh = JSON.parse(S.handle('POST', 'https://x/auth/v1/token?grant_type=refresh_token', { apikey: 'k' }, JSON.stringify({ refresh_token: hub().refresh_token })).body);
  localStorage.setItem(HK, JSON.stringify(Object.assign(hub(), { access_token: fresh.access_token, refresh_token: fresh.refresh_token, expires_at: fresh.expires_at })));
  SESS.expires_at = Math.floor(Date.now() / 1000) - 5; const calls = S.calls.length;
  await ensureToken();
  ok(SESS.access_token === fresh.access_token && !S.calls.slice(calls).some(c => /token/.test(c)), 'newer Hub tokens adopted, no extra refresh');
  await api('/rest/v1/sts_data?select=rev'); ok(true, 'adopted token works online');
  // 4. sign-in done inside STS on the Hub also signs the Hub in
  localStorage.removeItem(HK); localStorage.removeItem(SESSKEY); await open(); ok(authShown(), 'no session anywhere: sign-in screen');
  document.querySelector('#a_em').value = usr.email; document.querySelector('#a_pw').value = usr.password; await authGo('in'); await until(() => !CLOUD.syncing);
  ok(!authShown() && hub() && hub().access_token === SESS.access_token, 'STS sign-in shared with the Hub');
  // 4b. every online save carries the Hub's home-screen summary, worked out with STS's own rules; it is not kept in STS's data
  loadDemo(); await (async () => { clearTimeout(CLOUD.timer); await until(() => !CLOUD.syncing); await syncNow(); await until(() => !CLOUD.syncing); })();
  const hs = [...S.data.values()][0].data.hub;
  ok(hs && hs.classes.length === DB.classes.length && hs.students === DB.students.length, 'summary lists every class and the student count');
  ok(hs.classes.every(c => Array.isArray(c.days)) && ['lowAtt', 'fail', 'weak'].every(k => Number.isInteger(hs[k])), 'summary has teaching days and alert counts');
  ok(hs.lowAtt === DB.students.filter(s => { const a = attSummary(s.id); return a.pct != null && a.pct < 75; }).length, 'low-attendance count matches STS');
  applyCloud(JSON.parse(JSON.stringify([...S.data.values()][0].data)), META.rev); ok(DB.hub === undefined, 'summary not kept in STS data after download');
  // 6. Pull from Planner (owner only): topics with planned weeks and dated lesson plans, after a preview
  const origHandle = S.handle; let ownerFlag = false;
  const EXPORT = { v: 1, terms: { I: { open: '2027-01-11' }, II: { open: '2027-07-12' } }, subjects: { Biology: {
    III: [{ term: 'I', topic: 'Coordination in plants', subs: ['Plant hormones', 'Tropisms'], week: 1, ids: ['BioIII-0', 'BioIII-1'] },
          { term: 'I', topic: 'Coordination in mammals', subs: ['Neurones'], week: 9, ids: ['BioIII-11'] },
          { term: 'II', topic: 'Research project', subs: [], week: 1, ids: ['BioIII-24'] }] } } };
  const PLANS = [{ id: 'L1', subject: 'Biology', form: 'III', date: '2027-01-11', rowId: 'BioIII-1', act: 'Investigate tropisms' },
                 { id: 'L2', subject: 'Chemistry', form: 'III', date: '2027-01-12', rowId: 'CheIII-0', act: 'x' },
                 { id: 'L3', subject: 'Biology', form: 'III', date: '', rowId: 'BioIII-0', act: 'undated' }];
  S.handle = (m, url, h, b) => {
    if (url.includes('/rest/v1/rpc/planner_my_access')) return { status: 200, body: JSON.stringify({ allowed: true, owner: ownerFlag }) };
    if (url.includes('/rest/v1/tp_data')) return { status: 200, body: JSON.stringify([{ export: EXPORT, lessons: PLANS }]) };
    return origHandle(m, url, h, b);
  };
  DB.settings.subjectEn = 'Biology'; DB.settings.term = 'I'; DB.settings.termStart = '2027-01-04';
  DB.classes = [{ id: 'c3a', name: 'Form 3A', form: 3, days: [1, 3] }]; DB.lessons = [];
  DB.topics = [{ id: 't-old', form: 3, title: 'Coordination in plants', subs: ['Plant hormones'], week: 4, order: 1 }];
  UI.isOwner = null; await checkPlannerOwner(); ok(UI.isOwner === false, 'not the owner: no Pull from Planner button');
  ownerFlag = true; UI.isOwner = null; await checkPlannerOwner(); ok(UI.isOwner === true, 'owner: Pull from Planner offered');
  UI.tt = 'syl'; UI.tf = 3; ok(topSyl().includes('pullFromPlanner()'), 'button shown on the scheme of work tab');
  await pullFromPlanner(); const pv = document.querySelector('#mb').innerHTML;
  ok(/<b>1<\/b> new topic/.test(pv) && /<b>1<\/b> topic\(s\) updated/.test(pv) && /<b>1<\/b> lesson plan/.test(pv), 'preview: 1 new topic, 1 updated, 1 lesson');
  ok(DB.topics.length === 1 && DB.lessons.length === 0, 'nothing changes before OK');
  document.querySelector('#f_ts').checked = true; document.querySelector('#mok').onclick();
  const tp = byId(DB.topics, 't-old'), tm = DB.topics.find(t => t.title === 'Coordination in mammals');
  ok(tp.week === 1 && tp.subs.join() === 'Plant hormones,Tropisms', 'existing topic updated: planned week and new subtopic');
  ok(tm && tm.form === 3 && tm.week === 9 && !DB.topics.some(t => t.title === 'Research project'), 'new topic added for this term only');
  const ls = DB.lessons[0];
  ok(DB.lessons.length === 1 && ls.classId === 'c3a' && ls.date === '2027-01-11' && ls.topicId === 't-old' && ls.planId === 'L1' && ls.sub === 'Investigate tropisms', 'lesson plan added to the Lesson log, linked to its topic and plan');
  ok(DB.settings.termStart === '2027-01-11', "term start set to the Planner's term opening");
  await pullFromPlanner(); ok(/<b>0<\/b> new topic/.test(document.querySelector('#mb').innerHTML) && /<b>0<\/b> lesson plan/.test(document.querySelector('#mb').innerHTML), 'pulling again adds nothing twice');
  document.querySelector('#mok').onclick(); ok(DB.lessons.length === 1 && DB.topics.length === 2, 'still one lesson and two topics');
  S.handle = origHandle;
  // 5. sign out signs out of every app on the Hub and returns to the Hub
  localStorage.setItem('srs-session-v1', '{"x":1}'); META.dirty = false; saveMeta();
  globalThis.confirm = () => true; location.href = '/sts/'; await signOut();
  ok(!localStorage.getItem(HK) && !localStorage.getItem('srs-session-v1') && !localStorage.getItem(SESSKEY) && location.href === '/', 'sign-out clears every app and goes to the Hub');

  console.log(f4 ? f4 + ' OF ' + n4 + ' HUB CHECKS FAILED' : 'ALL ' + n4 + ' HUB CHECKS PASSED'); if (f4) process.exit(1);
})().catch(e => { console.log('HUB ERROR', e); process.exit(1); });
