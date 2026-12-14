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
  ok(/<b>2<\/b> new topic/.test(pv) && /<b>1<\/b> topic\(s\) updated/.test(pv) && /<b>1<\/b> lesson plan/.test(pv), 'preview: 2 new topics (whole year), 1 updated, 1 lesson');
  ok(DB.topics.length === 1 && DB.lessons.length === 0, 'nothing changes before OK');
  document.querySelector('#f_ts').checked = true; document.querySelector('#mok').onclick();
  const tp = byId(DB.topics, 't-old'), tm = DB.topics.find(t => t.title === 'Coordination in mammals');
  ok(tp.week === 1 && tp.subs.join() === 'Plant hormones,Tropisms', 'existing topic updated: planned week and new subtopic');
  const rpT = DB.topics.find(t => t.title === 'Research project');
  ok(tm && tm.form === 3 && tm.week === 9 && tm.term === 'I' && rpT && rpT.term === 'II', "the whole year's topics come, each with its term");
  ok(coverageOf('c3a').due == null || !DB.topics.filter(t => t.term === 'II').some(t => t.week && t.week < (currentWeek() || 0)), 'next term topics do not count as behind');
  const ls = DB.lessons[0];
  ok(DB.lessons.length === 1 && ls.classId === 'c3a' && ls.date === '2027-01-11' && ls.topicId === 't-old' && ls.planId === 'L1' && ls.sub === 'Investigate tropisms', 'lesson plan added to the Lesson log, linked to its topic and plan');
  ok(DB.settings.termStart === '2027-01-11', "term start set to the Planner's term opening");
  await pullFromPlanner(); ok(/<b>0<\/b> new topic/.test(document.querySelector('#mb').innerHTML) && /<b>0<\/b> lesson plan/.test(document.querySelector('#mb').innerHTML), 'pulling again adds nothing twice');
  document.querySelector('#mok').onclick(); ok(DB.lessons.length === 1 && DB.topics.length === 3, 'still one lesson and three topics');
  // 7. Upload marks from a file (every teacher): names matched to the class, preview, then saved
  DB.students = [{ id: 's1', name: 'Asha Juma', classId: 'c3a', gender: 'F' }, { id: 's2', name: 'Baraka Ali Hassan', classId: 'c3a', gender: 'M' },
                 { id: 's3', name: 'Chausiku Musa', adm: 'K123', classId: 'c3a', gender: 'F' }, { id: 's4', name: 'Daudi Omari', classId: 'c3a', gender: 'M' }];
  DB.assessments = [{ id: 'a1', title: 'Quiz 1', catId: DB.settings.categories[0].id, classIds: ['c3a'], date: '2027-01-20', topicIds: [], max: 50, questions: [], marks: { s4: 12 }, qm: {} }];
  UI.aid = 'a1'; UI.mc = 'c3a';
  const csv = 'Jina,Namba ya usajili,Alama\nASHA JUMA,,40\nHassan Baraka Ali,,35\nC. Musa,K123,45\nZawadi Nobody,,20\nDaudi Omari,,70\n';
  const fakeFile = text => ({ files: [{ name: 'quiz1.csv', arrayBuffer: async () => new TextEncoder().encode(text).buffer }], value: 'x' });
  await marksFile(fakeFile(csv)); const up = document.querySelector('#mb').innerHTML;
  ok(/<b>3<\/b> student\(s\) matched/.test(up) && up.includes('Zawadi Nobody') && up.includes('Daudi Omari: 70'), 'upload preview: 3 matched (name, words reordered, adm no), 1 not found, 1 out of range');
  ok(Object.keys(DB.assessments[0].marks).join() === 's4', 'nothing saved before Upload is pressed');
  document.querySelector('#mok').onclick();
  const mk = DB.assessments[0].marks;
  ok(mk.s1 === 40 && mk.s2 === 35 && mk.s3 === 45 && mk.s4 === 12, 'marks saved; the out-of-range mark left the old one alone');
  await marksFile(fakeFile('Student name;Mark\nAsha Juma;NS\n')); document.querySelector('#mok').onclick();
  ok(DB.assessments[0].marks.s1 === 'NS', 'NS from the file marks "not submitted" (semicolon file)');
  // question-by-question assessment
  DB.assessments.push({ id: 'a2', title: 'Test 1', catId: DB.settings.categories[0].id, classIds: ['c3a'], date: '2027-01-21', topicIds: [], max: 30, questions: [{ label: 'Q1', max: 10 }, { label: 'Q2', max: 20 }], marks: {}, qm: {} }); UI.aid = 'a2';
  await marksFile(fakeFile('Name,Q1 (/10),Q2 (/20)\nAsha Juma,7,15\nDaudi Omari,4,\n')); document.querySelector('#mok').onclick();
  const a2 = byId(DB.assessments, 'a2');
  ok(a2.marks.s1 === 22 && a2.qm.s1.join() === '7,15' && a2.marks.s4 === 4, 'question marks uploaded and totalled');
  // template
  let dl = null; const origDl = download; download = (n, t) => { dl = { n, t }; }; UI.aid = 'a1'; marksTemplate(); download = origDl;
  ok(dl && /Quiz 1 - Form 3A marks\.csv/.test(dl.n) && dl.t.includes('Name,Adm No,Mark (/50)') && dl.t.includes('Chausiku Musa,K123,'), 'template lists the class with a marks column');

  // 8. Pull from School Results (owner only): one exam's subject into an assessment for one class
  const STSM = [{ id: 'e1', title: 'FORM THREE TERMINAL', className: 'FORM THREE', term: 'I', year: '2027', created: 2,
    subjects: [{ id: 'BIO', name: 'BIOLOGY' }, { id: 'CHE', name: 'CHEMISTRY' }],
    students: [{ name: 'ASHA JUMA', m: { BIO: 77, CHE: 60 } }, { name: 'BARAKA ALI HASSAN', m: { BIO: 55 } }, { name: 'OTHER STREAM KID', m: { BIO: 30 } }] }];
  S.handle = (m, url, h, b) => url.includes('/rest/v1/srs_data') ? { status: 200, body: JSON.stringify([{ sts: STSM }]) } : origHandle(m, url, h, b);
  UI.view = 'assess'; UI.af = 'c3a'; const n0 = DB.assessments.length;
  await pullFromResults();
  ok(document.querySelector('#mb').innerHTML.includes('FORM THREE TERMINAL'), 'Pull from Results: exam listed');
  const setv = (id, v) => { document.querySelector('#' + id).value = v; };
  setv('f_pe', '0'); setv('f_ps', 'BIO'); setv('f_pc', 'c3a'); setv('f_pk', DB.settings.categories[0].id);
  document.querySelector('#mok').onclick(); const pp = document.querySelector('#f_pp').innerHTML;
  ok(/<b>2<\/b> of 4 students/.test(pp) && pp.includes('1 student(s) in the exam are not in this class') && pp.includes('Chausiku Musa'), 'preview: 2 of 4 matched, 1 from another stream, missing names listed');
  ok(DB.assessments.length === n0, 'nothing created before the second OK');
  document.querySelector('#mok').onclick();
  const pa = DB.assessments[DB.assessments.length - 1];
  ok(DB.assessments.length === n0 + 1 && pa.title === 'FORM THREE TERMINAL — BIOLOGY' && pa.max === 100 && pa.marks.s1 === 77 && pa.marks.s2 === 55 && pa.source.examId === 'e1', 'assessment created with the final marks');
  STSM[0].students[0].m.BIO = 80; await pullFromResults(); setv('f_pe', '0'); setv('f_ps', 'BIO'); setv('f_pc', 'c3a');
  document.querySelector('#mok').onclick(); document.querySelector('#mok').onclick();
  ok(DB.assessments.length === n0 + 1 && pa.marks.s1 === 80, 'pulling again updates the same assessment');

  // 9. Pull from the school list (Innovista Shule), and edits sent back only for the class teacher / admin
  const REGS = [{ id: 'g1', name: 'Asha Juma Musa', sex: 'F', adm_no: 'K101', parent_phone: '0713000000', dob: '2013-03-14' },
                { id: 'g2', name: 'Baraka Ali', sex: 'M', adm_no: 'K102', parent_phone: '', dob: null },
                { id: 'g3', name: 'Neema Joseph', sex: 'F', adm_no: '', parent_phone: '0755000000', dob: null }];
  let regRole = 'staff', regTeacher = SESS.user.id; const regCalls = [];
  S.handle = (m, url, h, b) => {
    if (url.includes('/rest/v1/members')) return { status: 200, body: JSON.stringify([{ school_id: 'sch', role: regRole }]) };
    if (url.includes('/rest/v1/school_streams')) return { status: 200, body: JSON.stringify([{ id: 'st1', form: 1, name: 'A', class_teacher: regTeacher }, { id: 'st2', form: 1, name: 'B', class_teacher: null }]) };
    if (url.includes('/rest/v1/school_students')) {
      regCalls.push([m, url, b && JSON.parse(b)]);
      if (m === 'GET') return { status: 200, body: JSON.stringify(url.includes('stream_id=eq.st1') ? REGS : []) };
      const allowed = regRole === 'admin' || regTeacher === SESS.user.id;
      if (m === 'POST') return allowed ? { status: 201, body: JSON.stringify([{ id: 'new-' + regCalls.length }]) } : { status: 403, body: JSON.stringify({ message: 'new row violates row-level security policy' }) };
      if (m === 'PATCH') return { status: 200, body: JSON.stringify(allowed ? [{ id: 'x' }] : []) };
    }
    return origHandle(m, url, h, b);
  };
  DB.classes = [{ id: 'k1', name: 'Form 1A', form: 1, days: [1] }];
  DB.students = [{ id: 'p1', name: 'ASHA JUMA', adm: 'K101', gender: 'F', classId: 'k1', parent: 'Bi. Juma', phone: '', notes: [] },
                 { id: 'p2', name: 'Musa Halfani', adm: '', gender: 'M', classId: 'k1', parent: '', phone: '', notes: [] }];
  DB.attendance = [{ date: '2027-01-11', classId: 'k1', marks: { p1: 'P' } }];
  REG.info = null; await regPullForm();
  ok(document.querySelector('#f_rc').value === 'k1', 'Form 1A is guessed for stream F1 A');
  document.querySelector('#mok').onclick();
  await until(() => document.querySelector('#f_rp').innerHTML.includes('school list'));
  const rp = document.querySelector('#f_rp').innerHTML;
  ok(/<b>2<\/b> new here/.test(rp) && /<b>1<\/b> already here/.test(rp) && rp.includes('Musa Halfani') && rp.includes('Add them to the school list'), 'preview: 2 new, Asha matched by adm no, Musa only in STS (%s)'.replace('%s', rp.slice(0, 80)));
  ok(DB.students.length === 2, 'nothing changes before the second press');
  document.querySelector('#f_rsend').checked = true; document.querySelector('#mok').onclick(); await until(() => regCalls.some(c => c[0] === 'POST'));
  const asha = byId(DB.students, 'p1');
  ok(DB.classes[0].regStream === 'st1' && DB.students.length === 4 && asha.regId === 'g1' && asha.name === 'Asha Juma Musa' && asha.phone === '0713000000' && asha.parent === 'Bi. Juma', 'pulled: Asha linked and updated (parent name kept), 2 added');
  ok(DB.attendance[0].marks.p1 === 'P', 'attendance stays with the student');
  const post = regCalls.find(c => c[0] === 'POST');
  ok(post && post[2].name === 'Musa Halfani' && post[2].stream_id === 'st1' && post[2].form === 1 && post[2].school_id === 'sch', 'class teacher: STS-only student sent to the school list');
  await until(() => byId(DB.students, 'p2').regId); ok(byId(DB.students, 'p2').regId, 'and linked');
  // editing in STS: the class teacher's change goes back
  const fill = (id, o) => { const st = byId(DB.students, id); stuForm(id); const v = { f_n: st.name, f_a: st.adm, f_g: st.gender, f_c: st.classId, f_p: st.parent, f_ph: st.phone, ...o }; Object.keys(v).forEach(k => { document.querySelector('#' + k).value = v[k]; }); };
  regCalls.length = 0; fill('p1', { f_ph: '0714111222' }); document.querySelector('#mok').onclick();
  await until(() => regCalls.length);
  ok(regCalls[0][0] === 'PATCH' && regCalls[0][1].includes('id=eq.g1') && regCalls[0][2].parent_phone === '0714111222' && regCalls[0][2].stream_id === 'st1', 'class teacher edit sent back');
  // a teacher who is not the class teacher: kept in STS only, told once
  regTeacher = 'someone-else'; REG.info = null; regCalls.length = 0; let tmsg = ''; const ot = toast; toast = t => { tmsg = t; };
  fill('p1', { f_n: 'Asha J. Musa' }); document.querySelector('#mok').onclick();
  await until(() => tmsg); toast = ot;
  ok(byId(DB.students, 'p1').name === 'Asha J. Musa' && /Saved in STS/.test(tmsg), 'not the class teacher: saved in STS only (%s)'.replace('%s', tmsg));
  // offline: retried later
  regTeacher = SESS.user.id; REG.info = null; const oh = S.handle; S.handle = () => { throw new Error('offline'); };
  fill('p1', { f_ph: '0714999999' }); document.querySelector('#mok').onclick();
  await until(() => byId(DB.students, 'p1').regDirty); S.handle = oh; regCalls.length = 0; regFlush(); await until(() => regCalls.length);
  ok(regCalls[0][2].parent_phone === '0714999999', 'offline edit sent when back online');
  // 10. attendance: labelled choices, saved or not, and a Save button
  UI.view = 'att'; UI.at = 'take'; UI.acid = 'k1'; UI.adate = '2027-02-01'; UI.aper = 3; DB.attendance = [];
  render(); let h = document.querySelector('#main').innerHTML;
  ok(h.includes('Not saved yet') && h.includes('Save attendance') && h.includes('<span>Present</span>') && h.includes('<span>Excused</span>'), 'register shows Present/Absent/Late/Excused and "Not saved yet"');
  attSaveNow(); const ses = DB.attendance.find(x => x.classId === 'k1' && x.date === '2027-02-01' && x.period === 3);
  h = document.querySelector('#attSave').innerHTML;
  ok(ses && Object.values(ses.marks).every(m => m === 'P') && h.includes('Saved on this device'), 'Save creates the register (everyone Present) and says it is saved');
  setStatus('offline'); h = document.querySelector('#attSave').innerHTML;
  ok(h.includes('No internet') && h.includes('savebar warn'), 'offline: tells the teacher it will be saved online later');
  setStatus('ok'); ok(document.querySelector('#attSave').innerHTML.includes('Saved online'), 'back online: saved online');
  setAtt('p1', 'L'); ok(ses.marks.p1 === 'L' && ses.at, 'Late recorded with the time');
  // 11. lesson log: choose a learning activity from the topic (or what was taught before), or type
  DB.topics = [{ id: 'tN', form: 2, title: 'Nutrition in animals', subs: ['Food'], acts: ['Defining nutrition', 'Testing for starch'], week: 2, order: 1 }];
  DB.lessons = [{ id: 'lo', date: '2027-01-05', classId: 'k1', period: 1, topicId: 'tN', sub: '', taught: 'Food tests demonstration', homework: '', notes: '' }];
  lessonForm(null, { topicId: 'tN' }); document.querySelector('#f_tp').value = 'tN'; document.querySelector('#f_tp').onchange();
  const laEl = document.querySelector('#f_la');
  ok(laEl.innerHTML.includes('Testing for starch') && laEl.innerHTML.includes('From the scheme of work') && laEl.innerHTML.includes('Food tests demonstration'), 'activities from the topic and from earlier lessons are offered');
  document.querySelector('#f_t').value = 'Intro discussion'; laEl.value = 'Testing for starch'; laEl.onchange();
  ok(document.querySelector('#f_t').value === 'Intro discussion\nTesting for starch', 'choosing an activity adds it to what was taught, and typing still works');
  closeModal();
  // the Planner's activities reach the STS topic
  const P2 = { topics: [{ form: 2, title: 'Nutrition in animals', subs: [], acts: ['Observing teeth'], week: 2, old: DB.topics[0] }], less: [], adds: [], ups: [] };
  applyPlan(P2); ok(DB.topics[0].acts.join('|') === 'Defining nutrition|Testing for starch|Observing teeth', 'activities pulled from the Planner are added to the topic');
  // 12. the teacher's Hub profile fills STS: settings, a class per stream, students from the school list
  {
    const RS = { f2a: [{ id: 'r1', name: 'Asha Juma Musa', sex: 'F', adm_no: 'K1', parent_phone: '0713000000', dob: '2012-01-01', status: 'active' },
                       { id: 'r2', name: 'Baraka Ali', sex: 'M', adm_no: '', parent_phone: '', dob: null, status: 'active' }],
                 f2b: [{ id: 'r3', name: 'Neema Paulo', sex: 'F', adm_no: '', parent_phone: '', dob: null, status: 'active' }], form3: [] };
    let subs = [{ subject_id: 'sBIO', form: 2, stream_id: 'f2a' }, { subject_id: 'sBIO', form: 2, stream_id: 'f2b' }, { subject_id: 'sBIO', form: 3, stream_id: null }];
    const calls = [];
    S.handle = (m, url, h, b) => {
      const J = o => ({ status: 200, body: JSON.stringify(o) });
      if (url.includes('/rest/v1/members')) return J([{ school_id: 'sch', role: 'staff', results_admin: false, schools: { name: 'Kinzudi Secondary School' } }]);
      if (url.includes('/rest/v1/teacher_profiles')) return J([{ full_name: 'Asha Juma Mwinyi', phone: '0712345678' }]);
      if (url.includes('/rest/v1/teacher_assignments')) return J(subs);
      if (url.includes('/rest/v1/school_subjects')) return J([{ id: 'sBIO', name: 'Biology', code: 'BIO' }, { id: 'sCHE', name: 'Chemistry', code: 'CHEM' }]);
      if (url.includes('/rest/v1/school_streams')) return J([{ id: 'f2a', form: 2, name: 'A' }, { id: 'f2b', form: 2, name: 'B' }]);
      if (url.includes('/rest/v1/school_students')) { calls.push(url); return J(url.includes('f2a') ? RS.f2a : url.includes('f2b') ? RS.f2b : RS.form3); }
      return origHandle(m, url, h, b);
    };
    DB.settings.teacher = ''; DB.settings.phone = ''; DB.settings.school = ''; DB.settings.subjectEn = 'Biology'; DB.settings.auto = {};
    DB.classes = [{ id: 'old2a', name: 'Form 2A', form: 2, days: [2] }];
    DB.students = [{ id: 'p1', name: 'ASHA JUMA', adm: 'K1', gender: 'F', classId: 'old2a', parent: 'Bi Juma', phone: '', notes: [] },
                   { id: 'p9', name: 'Mtoto Wa Zamani', adm: '', gender: 'M', classId: 'old2a', parent: '', phone: '', notes: [] }];
    DB.attendance = [{ date: '2027-01-11', classId: 'old2a', period: 1, marks: { p1: 'P', p9: 'A' } }];
    let tmsg = ''; const ot = toast; toast = t => { tmsg = t; };
    PROF.at = 0; await profileSync(true); toast = ot;
    const st = DB.settings, c2a = DB.classes.find(c => c.regStream === 'f2a'), c2b = DB.classes.find(c => c.regStream === 'f2b'), c3 = DB.classes.find(c => c.regForm === 3);
    ok(st.teacher === 'Asha Juma Mwinyi' && st.phone === '0712345678' && st.school === 'KINZUDI SECONDARY SCHOOL' && st.subjectId === 'sBIO' && st.subjectSw === 'Biolojia', 'settings filled from the profile');
    ok(c2a && c2a.id === 'old2a' && c2b && c2b.name === 'Form 2B' && c3 && c3.name === 'Form 3', 'existing Form 2A linked; 2B and Form 3 (no streams yet) created');
    const asha = byId(DB.students, 'p1');
    ok(asha.regId === 'r1' && asha.name === 'Asha Juma Musa' && asha.parent === 'Bi Juma' && asha.phone === '0713000000', 'Asha linked by admission number; parent name kept');
    ok(studentsOf('old2a').map(x => x.name).join('|') === 'Asha Juma Musa|Baraka Ali|Mtoto Wa Zamani' && byId(DB.students, 'p9').notOnList, 'Baraka added; a student only in STS stays, flagged');
    ok(studentsOf(c2b.id).length === 1 && DB.attendance[0].marks.p1 === 'P', '2B filled; attendance untouched');
    ok(/2 class\(es\) set up/.test(tmsg) && /2 student\(s\) added/.test(tmsg), 'teacher told what came from the school list (%s)'.replace('%s', tmsg));
    // a student leaves the stream on the school list; Asha's phone changes there
    RS.f2a = [{ ...RS.f2a[0], parent_phone: '0714999999' }, { ...RS.f2a[1], status: 'transferred' }];
    PROF.at = 0; toast = () => {}; await profileSync(true); toast = ot;
    const bar = DB.students.find(x => x.name === 'Baraka Ali');
    ok(bar.left && !studentsOf('old2a').includes(bar) && asha.phone === '0714999999', 'transferred student kept but out of the register; changes come through');
    // the teacher's second subject: STS asks which subject it is for
    subs = subs.concat([{ subject_id: 'sCHE', form: 2, stream_id: 'f2a' }]); DB.settings.subjectId = 'zzz'; UI.subAsked = false;
    PROF.at = 0; await profileSync(true);
    ok(/Which subject/.test(document.querySelector('#mt').textContent), 'two subjects: STS asks which one this STS is for');
    closeModal(); DB.settings.subjectId = 'sBIO';
    // manual uploads hidden for a teacher whose classes all come from the list
    DB.classes = DB.classes.filter(c => c.regStream || c.regForm); UI.view = 'students'; render();
    const hm = document.querySelector('#main').innerHTML;
    ok(!hm.includes('Upload file') && !hm.includes('Pull from school list'), 'ordinary teacher: no manual upload or pull buttons');
  }
  // 13. several subjects: one workspace each, switched from the menu; the profile fills them all
  {
    const subs = [{ subject_id: 'sBIO', form: 2, stream_id: 'f2a' }, { subject_id: 'sCHE', form: 2, stream_id: 'f2a' }, { subject_id: 'sCHE', form: 3, stream_id: null }];
    S.handle = (m, url, h, b) => {
      const J = o => ({ status: 200, body: JSON.stringify(o) });
      if (url.includes('/rest/v1/members')) return J([{ school_id: 'sch', role: 'staff', results_admin: false, schools: { name: 'Kinzudi Secondary School' } }]);
      if (url.includes('/rest/v1/teacher_profiles')) return J([{ full_name: 'Asha Juma Mwinyi', phone: '0712345678' }]);
      if (url.includes('/rest/v1/teacher_assignments')) return J(subs);
      if (url.includes('/rest/v1/school_subjects')) return J([{ id: 'sBIO', name: 'Biology' }, { id: 'sCHE', name: 'Chemistry' }]);
      if (url.includes('/rest/v1/school_streams')) return J([{ id: 'f2a', form: 2, name: 'A' }]);
      if (url.includes('/rest/v1/school_students')) return J(url.includes('f2a') ? [{ id: 'r1', name: 'Asha Juma Musa', sex: 'F', adm_no: 'K1', parent_phone: '', dob: null, status: 'active' }] : [{ id: 'r7', name: 'Form Three Kid', sex: 'M', adm_no: '', parent_phone: '', dob: null, status: 'active' }]);
      return origHandle(m, url, h, b);
    };
    DB = blankDB(); DB.settings.subjectEn = 'Biology';
    DB.classes = [{ id: 'k2a', name: 'Form 2A', form: 2, days: [1] }];
    DB.students = [{ id: 'p1', name: 'Asha Juma Musa', adm: 'K1', gender: 'F', classId: 'k2a', parent: '', phone: '', notes: [] }];
    DB.attendance = [{ id: 'at1', date: '2027-01-11', classId: 'k2a', period: 1, marks: { p1: 'A' } }];
    const ot = toast; toast = () => {}; PROF.at = 0; await profileSync(true); toast = ot;
    ok(DB.settings.subjectId === 'sBIO' && DB.attendance.length === 1 && DB.others && DB.others.sCHE, 'existing data kept as Biology; a Chemistry space created');
    const che = DB.others.sCHE;
    ok(che.settings.subjectEn === 'Chemistry' && che.settings.subjectSw === 'Kemia' && che.settings.teacher === 'Asha Juma Mwinyi' && che.settings.school === 'KINZUDI SECONDARY SCHOOL', 'Chemistry space gets the teacher, school and subject');
    ok(che.classes.map(c => c.name).sort().join('|') === 'Form 2A|Form 3' && che.students.length === 2 && !che.attendance.length, 'Chemistry: its own classes (2A, Form 3) and students; no Biology registers');
    render(); const nav = document.querySelector('#nav').innerHTML;
    ok(nav.includes('switchSubject') && nav.includes('Chemistry') && nav.includes('Biology'), 'menu has a subject switch');
    switchSubject('sCHE');
    ok(DB.settings.subjectEn === 'Chemistry' && DB.others.sBIO && DB.others.sBIO.attendance.length === 1 && !DB.others.sCHE, 'switched to Chemistry; Biology waits with its register');
    DB.attendance.push({ id: 'at2', date: '2027-01-12', classId: DB.classes[0].id, period: 2, marks: {} }); save();
    const saved = JSON.parse(JSON.stringify(DB));
    ok(saved.others.sBIO.attendance.length === 1 && saved.attendance.length === 1, 'one save carries both subjects');
    const hs = hubSummary();
    ok(hs && hs.subjects.join('|') === 'Chemistry|Biology' && hs.classes.some(c => c.subject === 'Biology') && hs.classes.some(c => c.subject === 'Chemistry'), 'Hub summary covers both subjects');
    switchSubject('sBIO');
    ok(DB.settings.subjectEn === 'Biology' && DB.attendance[0].marks.p1 === 'A' && DB.others.sCHE.attendance.length === 1, 'back to Biology: nothing mixed');
    toast = () => {}; PROF.at = 0; await profileSync(true); toast = ot;
    ok(DB.settings.subjectEn === 'Biology' && Object.keys(DB.others).join() === 'sCHE', 'syncing again keeps the subject in use and makes no duplicates');
    const back = migrate(JSON.parse(JSON.stringify(DB)));
    ok(back.others.sCHE.settings.categories && back.others.sCHE.classes.length === 2, 'loading the saved data restores every subject');
  }
  // 8. the school timetable drives today's lessons, opens attendance on the lesson that is on now, and lists missed lessons
  {
    const keepDB = DB, keepInfo = PROF.info, td = today(), dow = new Date(td + 'T12:00:00').getDay();
    const wd = n => { let d = td; for (let i = 0; i < 20; i++) { d = addDays(d, -1); if (new Date(d + 'T12:00:00').getDay() === n) return d; } };
    const lastMon = wd(1), lastTue = wd(2);
    const n = new Date(), hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), now = n.getHours() * 60 + n.getMinutes();
    const days = {}; [0, 1, 2, 3, 4, 5, 6].forEach(d => days[d] = [{ id: 'p1', start: '08:00', end: '08:40', kind: 'lesson' }, { id: 'p2', start: '08:40', end: '09:20', kind: 'lesson' }, { id: 'b1', start: '10:40', end: '11:10', kind: 'break' },
      { id: 'p5', start: hhmm(Math.max(0, now - 5)), end: hhmm(Math.min(1439, now + 35)), kind: 'lesson' }]);
    const cells = { 'z2a|1|p1': { s: 'sBIO', span: 2 }, 'z2a|2|p1': { s: 'sBIO' }, 'z2b|2|p2': { s: 'sBIO' }, 'z2b|1|p1': { s: 'sCHE' } };
    cells['z2a|' + dow + '|p5'] = { s: 'sBIO' };
    S.handle = (m, url, h, b) => url.includes('/rest/v1/school_timetables') ? { status: 200, body: JSON.stringify([{ id: 'tt1', name: 'RATIBA', structure: { days }, cells, created_at: addDays(td, -30) + 'T00:00:00Z', updated_at: 'x' }]) } : origHandle(m, url, h, b);
    DB = blankDB(); Object.assign(DB.settings, { subjectId: 'sBIO', subjectEn: 'Biology', termStart: addDays(td, -20) });
    DB.classes = [{ id: 'k2a', name: 'Form 2A', form: 2, days: [], regStream: 'z2a' }, { id: 'k2b', name: 'Form 2B', form: 2, days: [], regStream: 'z2b' }];
    DB.students = [{ id: 'g1', name: 'Amina', gender: 'F', classId: 'k2a', notes: [] }, { id: 'g2', name: 'Baraka', gender: 'M', classId: 'k2a', notes: [] }, { id: 'g3', name: 'Chausiku', gender: 'F', classId: 'k2a', notes: [] }];
    PROF.info = { sid: 'sch1', admin: false, school: 'K', streams: [] }; await until(() => !STT.busy); STT.at = 0; await ttSync(true);
    ok(STT.t && STT.t.id === 'tt1' && JSON.parse(localStorage.getItem('sts_tt_v1')).id === 'tt1', 'published timetable read and kept for offline use');
    const mon = ttLessonsOn(lastMon).filter(L => L.slot !== 'p5');
    ok(mon.length === 1 && mon[0].c.id === 'k2a' && mon[0].pers.join() === '1,2' && mon[0].start === '08:00' && mon[0].end === '09:20', 'a double lesson covers periods 1–2; other subjects are left out');
    ok(ttLessonsOn(lastTue).filter(L => L.slot !== 'p5').map(L => L.c.name).join() === 'Form 2A,Form 2B', 'each stream I teach on that day');
    const cur = currentLesson(); ok(cur && cur.c.id === 'k2a' && cur.per === 5, 'the lesson on now is found');
    UI.acid = 'k2b'; go('att'); ok(UI.acid === 'k2a' && UI.adate === td && +UI.aper === 5 && document.querySelector('#main').innerHTML.includes('Ratiba ya leo'), 'Attendance opens on the lesson that is on now');
    ok(/Waliopo 3<\/b> <small>\(Ke 2 · Me 1\)/.test(attCountText(attSession(false))), 'counter shows girls and boys');
    setAtt('g1', 'A'); ok(/Hawapo 1<\/b> <small>\(Ke 1 · Me 0\)/.test(attCountText(attSession(false))), 'counter updates by sex');
    go('dash'); let h = document.querySelector('#main').innerHTML;
    ok(h.includes("Today's lessons") && h.includes('Sasa (Now)') && h.includes('Ke 2 · Me 1') && !h.includes('Backup Now'), 'dashboard: real lessons of today, now marker, girls/boys, no backup button when online');
    const open1 = missedOpen().length; ok(open1 >= 3 && h.includes('Missed lessons'), 'lessons on the timetable with no record are listed as missed');
    DB.attendance.push({ id: 'r1', classId: 'k2a', date: lastMon, period: 2, marks: {} });
    ok(missedOpen().length === open1 - 1, 'a register in period 2 covers the double lesson');
    const tue = ttHistory().find(L => L.date === lastTue && L.c.id === 'k2b');
    globalThis.confirm = () => true; missedForm(tue.key); document.querySelector('#f_ms').value = 'nh'; document.querySelector('#f_mw').value = 'exam'; document.querySelector('#mok').onclick();
    ok(DB.missed[tue.key].st === 'nh' && missedOpen().length === open1 - 2, 'not held (exam) leaves the missed list');
    const a2 = ttHistory().find(L => L.date === lastTue && L.c.id === 'k2a');
    missedForm(a2.key); document.querySelector('#f_ms').value = 'mk'; document.querySelector('#f_md').value = td; document.querySelector('#f_mt').value = '15:00'; document.querySelector('#mok').onclick();
    ok(DB.missed[a2.key].mk === td && ttLessonsOn(td).some(L => L.makeup === a2.key && L.start === '15:00'), 'a make-up shows among today\'s lessons');
    const rp = repCoverage('', addDays(td, -20), td);
    ok(rp.includes('Lessons on the school timetable') || rp.includes('Vipindi kwa ratiba ya shule'), 'coverage report counts timetable lessons');
    ok(/Mtihani 1/.test(rp), 'coverage report gives the reasons');
    const ra = repAttendance('k2a', addDays(td, -20), td); ok(/Wasichana|Girls/.test(ra) && /Wavulana|Boys/.test(ra), 'attendance register has girls and boys');
    DB.offDays = { [lastMon]: { why: 'holiday' } }; ok(!ttLessonsOn(lastMon).length, 'a day without lessons has none');
    go('settings'); h = document.querySelector('#main').innerHTML; ok(h.includes('Data safety &amp; backups') && h.indexOf('Subject &amp; term') < h.indexOf('Data safety'), 'online: backups tucked away at the end of Settings');
    ok(!h.includes('Change password') && !h.includes('Sign out') && !h.includes('Create a PIN') && !h.includes('Made by') && h.includes('Online history') && h.includes('Start new term') && h.indexOf('Start new term') < h.indexOf('Data safety'), 'inside Innovista Shule: Settings without account, PIN and About boxes; new term with the term settings');
    DB = keepDB; PROF.info = keepInfo;
  }
  // 9. a school exam linked to an STS assessment: marks typed once, here or in Innovista Shule
  {
    const keepDB = DB, keepInfo = PROF.info, EX = { id: 'ex1', title: 'TERMINAL EXAMINATION', form: 2, term: 'I', year: 2027, max_mark: 100, subject_ids: ['sBIO'], status: 'open' };
    const M = new Map(), key = r => r.exam_id + '|' + r.student_id + '|' + r.subject_id, calls = [];
    S.handle = (m, url, h, b) => {
      const u = decodeURIComponent(url);
      if (u.includes('/rest/v1/school_exams')) return { status: 200, body: JSON.stringify(u.includes('id=eq.ex1') ? [EX] : [EX, { ...EX, id: 'ex2', subject_ids: ['sCHE'] }]) };
      if (u.includes('/rest/v1/school_exam_marks')) {
        calls.push(m);
        if (m === 'GET') return { status: 200, body: JSON.stringify([...M.values()].filter(r => u.includes('subject_id=eq.' + r.subject_id))) };
        if (m === 'POST') { if (EX.status !== 'open') return { status: 403, body: '{"message":"denied"}' }; JSON.parse(b).forEach(r => M.set(key(r), r)); return { status: 201, body: '' }; }
        if (m === 'DELETE') { const ids = (u.match(/student_id=in\.\(([^)]*)\)/) || [])[1].split(','); [...M.keys()].forEach(k => { if (ids.includes(k.split('|')[1])) M.delete(k); }); return { status: 204, body: '' }; }
      }
      return origHandle(m, url, h, b);
    };
    DB = blankDB(); Object.assign(DB.settings, { subjectId: 'sBIO', subjectEn: 'Biology' });
    DB.classes = [{ id: 'k2a', name: 'Form 2A', form: 2, days: [], regStream: 'z2a' }, { id: 'k2b', name: 'Form 2B', form: 2, days: [], regStream: 'z2b' }];
    DB.students = [{ id: 'a1', name: 'Amina', gender: 'F', classId: 'k2a', regId: 'R1', notes: [] }, { id: 'a2', name: 'Baraka', gender: 'M', classId: 'k2a', regId: 'R2', notes: [] },
      { id: 'a3', name: 'Chausiku', gender: 'F', classId: 'k2b', regId: 'R3', notes: [] }, { id: 'a4', name: 'Dotto', gender: 'M', classId: 'k2b', notes: [] }];
    DB.assessments = [{ id: 'q1', title: 'Quiz 1', catId: DB.settings.categories[0].id, classIds: ['k2a'], date: today(), topicIds: [], max: 50, questions: [], marks: { a1: 40, a2: 'NS' }, qm: {} }];
    PROF.info = { sid: 'sch1', admin: false, school: 'K', streams: [] }; EXS.list = null;
    M.set('ex1|R3|sBIO', { exam_id: 'ex1', student_id: 'R3', subject_id: 'sBIO', mark: 66, absent: false });
    const l = await examList(true); ok(l.length === 1 && l[0].id === 'ex1', 'only exams of my subject and forms are offered');
    go('assess'); await sleep(30); ok(document.querySelector('#exCard').innerHTML.includes('TERMINAL EXAMINATION'), 'Assessments page lists the school exam');
    const ot = toast; toast = () => {};
    examLinkForm('ex1'); document.querySelector('#f_xa').value = 'q1'; document.querySelector('#mok').onclick(); await until(() => !EXS.busy.size); await sleep(20);
    const a = byId(DB.assessments, 'q1');
    ok(a.exam && a.exam.id === 'ex1' && a.classIds.join() === 'k2a,k2b', 'linked to the existing quiz; the form\'s other stream added');
    ok(M.get('ex1|R1|sBIO').mark === 80 && M.get('ex1|R2|sBIO').mark === 0, 'marks sent, scaled from /50 to /100; NS goes as 0');
    ok(a.marks.a3 === 33, 'a mark entered at the school comes back (66/100 → 33/50)');
    ok(a.exam.unlinked === 1 && !M.has('ex1|undefined|sBIO'), 'a student not on the school list is not sent');
    M.set('ex1|R1|sBIO', { ...M.get('ex1|R1|sBIO'), mark: 90 }); a.marks.a2 = 20;
    await examSync(a, true); ok(a.marks.a1 === 45 && M.get('ex1|R2|sBIO').mark === 40, 'changed at the school → taken here; changed here → sent');
    delete a.marks.a3; await examSync(a, true); ok(!M.has('ex1|R3|sBIO'), 'a mark cleared here is removed at the school');
    M.set('ex1|R2|sBIO', { ...M.get('ex1|R2|sBIO'), mark: 10 }); a.marks.a2 = 30;
    await examSync(a, true); ok(a.marks.a2 === 30 && M.get('ex1|R2|sBIO').mark === 60, 'both changed while open: this device wins');
    EX.status = 'closed'; M.set('ex1|R2|sBIO', { ...M.get('ex1|R2|sBIO'), mark: 70 }); a.marks.a2 = 5; const posts = calls.filter(x => x === 'POST').length;
    await examSync(a, true); ok(a.marks.a2 === 35 && calls.filter(x => x === 'POST').length === posts, 'closed exam: the school\'s marks are kept, nothing sent');
    go('marks', { aid: 'q1' }); ok(document.querySelector('#main').innerHTML.includes('id="exBar"') && document.querySelector('#main').innerHTML.includes('TERMINAL EXAMINATION'), 'marks screen shows the school-exam bar');
    toast = ot; EX.status = 'open'; DB = keepDB; PROF.info = keepInfo; EXS.list = null;
  }
  S.handle = origHandle;
  // 5. sign out signs out of every app on the Hub and returns to the Hub
  localStorage.setItem('srs-session-v1', '{"x":1}'); META.dirty = false; saveMeta();
  globalThis.confirm = () => true; location.href = '/sts/'; await signOut();
  ok(!localStorage.getItem(HK) && !localStorage.getItem('srs-session-v1') && !localStorage.getItem(SESSKEY) && location.href === '/', 'sign-out clears every app and goes to the Hub');

  console.log(f4 ? f4 + ' OF ' + n4 + ' HUB CHECKS FAILED' : 'ALL ' + n4 + ' HUB CHECKS PASSED'); if (f4) process.exit(1);
})().catch(e => { console.log('HUB ERROR', e); process.exit(1); });
