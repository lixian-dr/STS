/* ---- read-only mode (since Innovista Shule Phase 4): STS shows the data, keeps no change, sends nothing ---- */
(async () => {
  let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('READ-ONLY FAIL', m); } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  ok(READ_ONLY === true, 'the app is read-only as shipped');

  // data on the device from before
  READ_ONLY = false; globalThis.__store = new Map(); loadDemo(); READ_ONLY = true; roMark();
  const kept = localStorage.getItem(KEY), nStu = DB.students.length, nAss = DB.assessments.length;
  ok(nStu > 0 && kept, 'demo data on the device');

  // a change is put back, nothing is written, the reason is shown
  DB.students.push({ ...DB.students[0], id: 'ro-new', name: 'Mwanafunzi Mpya' }); save();
  ok(DB.students.length === nStu && !DB.students.some(s => s.id === 'ro-new'), 'a new student is not kept');
  ok(localStorage.getItem(KEY) === kept, 'nothing written on the device');
  ok(/kusoma tu/.test(document.querySelector('#toast').textContent), 'the teacher is told why');
  DB.assessments = []; save(); ok(DB.assessments.length === nAss, 'removing assessments is put back');
  // import / clear / demo are changes too
  await sleep(5);

  // every page shows the banner with the way to Madarasa yangu
  go('dash'); ok(/kusoma tu/.test(LAST.html) && /openOut\(MADARASA_URL\)/.test(LAST.html), 'banner with the Madarasa link on the dashboard');
  go('students'); ok(/Madarasa yangu/.test(LAST.html), 'banner on Students too');
  ok(MADARASA_URL === 'https://shule.innovistaprime.com/madarasa', 'link goes to Madarasa yangu');

  // online: only downloads; an unsent change from before is kept aside, never uploaded
  const S = makeMock(); globalThis.fetch = S.fetch;
  const usr = { id: 'u-ro-0000-4000-8000-000000000000', email: 'ro@example.com', password: 'x' }; S.users.set(usr.id, usr);
  const acc = 'acc-ro'; S.access.set(acc, usr.id);
  S.data.set(usr.id, { user_id: usr.id, data: JSON.parse(kept), rev: 3, device: 'other', updated_at: new Date().toISOString() });
  SESS = { access_token: acc, refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: usr.id, email: usr.email } };
  META = { uid: usr.id, rev: 2, dirty: true, seq: 5 };
  document.querySelector('#modal').classList.add('hid');
  S.calls.length = 0; await syncNow();
  const writes = S.calls.filter(c => /^(POST|PATCH|DELETE) \/rest\/v1\/(sts_data|sts_snapshots|school_students|school_exam_marks)/.test(c));
  ok(writes.length === 0, 'nothing sent online (' + writes.join(', ') + ')');
  ok(META.rev === 3 && !META.dirty, 'the online copy was downloaded');
  ok([...__store.keys()].some(k => k.startsWith(KEY + '_rescue_')), 'the unsent change was kept aside on the device');
  ok(/read-only/.test(statusText()), 'the account button says read-only');
  // the school list and school exams are not touched from STS
  ok((await regSync(DB.students[0], true)) === undefined && (await examSync({ id: 'a', exam: { id: 'x' } }, true)) === null, 'no school list or exam sync');
  ok(S.calls.filter(c => /^(POST|PATCH|DELETE)/.test(c) && !/auth/.test(c)).length === 0, 'still nothing sent');

  console.log(`READ-ONLY TESTS: ${n - f}/${n} passed`);
  if (f) process.exit(1);
})().catch(e => { console.log('READ-ONLY ERROR', e); process.exit(1); });
