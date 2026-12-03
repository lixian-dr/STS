/* ---- account + online sync tests (two devices, offline, conflicts, expiry, PIN, history, sign-out) ---- */
(async () => {
  let f3 = 0, n3 = 0; const ok = (c, m) => { n3++; if (!c) { f3++; console.log('CLOUD FAIL', m); } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms = 20000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout'); await sleep(15); } };
  const S = makeMock(); globalThis.fetch = S.fetch; globalThis.navigator.userAgent = 'Linux Android 14';
  const sync = async () => { clearTimeout(CLOUD.timer); await until(() => !CLOUD.syncing); await syncNow(); clearTimeout(CLOUD.timer); await until(() => !CLOUD.syncing); };
  const setv = (id, v) => { document.querySelector('#' + id).value = v; };
  const stores = {};
  const device = async name => {            // switch to another phone/laptop: its own storage, fresh memory, then open the app
    clearTimeout(CLOUD.timer); await until(() => !CLOUD.syncing);
    globalThis.__store = stores[name] = stores[name] || new Map();
    SEC.lock = null; SEC.dk = null; SEC.raw = null; SEC.locked = false; SEC.pending = null; DB = blankDB(); SESS = null; META = {}; CLOUD.status = 'idle';
    document.querySelector('#auth').classList.add('hid'); document.querySelector('#app').classList.remove('hid'); document.querySelector('#modal').classList.add('hid');
    await cloudBoot(); await until(() => !CLOUD.syncing); clearTimeout(CLOUD.timer);
  };
  const authShown = () => !document.querySelector('#auth').classList.contains('hid');
  const cloudRow = () => [...S.data.values()][0];

  // 1. first open: sign-in screen, nothing loaded
  await device('A'); ok(authShown() && DB.students.length === 0, 'no account -> sign-in screen');
  // 2. create account (password rules first)
  authView('up'); setv('a_em', 'Teacher@Example.com'); setv('a_pw', 'short'); setv('a_pw2', 'short'); await authGo('up');
  ok(/at least 8/.test(document.querySelector('#a_msg').textContent) && !SESS, 'short password refused');
  setv('a_pw', 'mwalimu2026'); setv('a_pw2', 'mwalimu2027'); await authGo('up'); ok(/not the same/.test(document.querySelector('#a_msg').textContent), 'mismatch refused');
  setv('a_pw2', 'mwalimu2026'); await authGo('up'); await until(() => !CLOUD.syncing);
  ok(SESS && SESS.user.email === 'teacher@example.com' && !authShown(), 'account created and app opened');
  ok(META.uid === SESS.user.id && META.rev === 0 && !META.dirty, 'empty account: nothing to upload');
  // 3. data goes online
  loadDemo(); ok(META.dirty, 'change marks dirty'); await sync();
  ok(cloudRow() && cloudRow().rev === 1 && cloudRow().data.students.length === 20 && !!cloudRow().device, 'demo uploaded rev 1');
  ok(!META.dirty && META.rev === 1 && CLOUD.status === 'ok', 'status Saved');
  ok(S.snaps.length === 1 && S.snaps[0].note === 'Daily copy', 'daily snapshot made'); await sync(); ok(S.snaps.length === 1, 'only one daily snapshot');
  DB.students[0].name = 'Juma A1'; save(); DB.students[0].name = 'Juma A2'; save(); await sync();
  ok(cloudRow().rev === 2 && cloudRow().data.students[0].name === 'Juma A2', 'quick edits sent once as rev 2');
  // 4. second device (laptop): wrong password, then right one -> gets the data
  await device('B'); ok(authShown(), 'laptop asks to sign in');
  authView('in'); setv('a_em', 'teacher@example.com'); setv('a_pw', 'wrongpass1'); await authGo('in'); ok(/Wrong email or password/.test(document.querySelector('#a_msg').textContent), 'wrong password message');
  setv('a_pw', 'mwalimu2026'); await authGo('in'); await until(() => DB.students.length === 20);
  ok(DB.students[0].name === 'Juma A2' && META.rev === 2, 'laptop downloaded the data');
  ok(S.snaps.filter(s => s.note === 'Daily copy').length === 1, 'still one daily copy with two devices');
  DB.students[1].name = 'Neema B'; save(); await sync(); ok(cloudRow().rev === 3, 'laptop edit uploaded rev 3');
  // 5. phone reopens -> gets laptop edit
  await device('A'); await until(() => META.rev === 3); ok(DB.students[1].name === 'Neema B' && !authShown(), 'phone stays signed in and receives laptop edit');
  // 6. conflict: phone edits offline, laptop edits online
  S.offline = true; DB.students[2].name = 'Baraka PHONE'; save(); await sync(); ok(CLOUD.status === 'offline' && META.dirty, 'offline: kept on phone');
  ok(localStorage.getItem(KEY).includes('Baraka PHONE'), 'offline edit saved on the phone');
  S.offline = false; await device('B'); await until(() => META.rev === 3); DB.students[3].name = 'Rehema LAPTOP'; save(); await sync(); ok(cloudRow().rev === 4, 'laptop rev 4');
  await device('A'); await until(() => !META.dirty && META.rev === 5);
  ok(cloudRow().rev === 5 && cloudRow().data.students[2].name === 'Baraka PHONE', 'phone version kept as rev 5');
  const rep = S.snaps.find(s => /Replaced version/.test(s.note)); ok(rep && rep.data.students[3].name === 'Rehema LAPTOP', 'laptop version saved in history');
  await device('B'); await until(() => META.rev === 5); ok(DB.students[2].name === 'Baraka PHONE', 'laptop now has the kept version');
  // 7. a stale upload can never overwrite newer data
  ok((await upload(2)) === false && cloudRow().rev === 5, 'stale upload refused');
  META.rev = 5; META.dirty = false; saveMeta();
  // 8. expired token -> refreshed silently; dead refresh token -> "Sign in again", data safe
  SESS.expires_at = 0; DB.students[4].name = 'E1'; save(); await sync(); ok(cloudRow().rev === 6 && SESS.expires_at > Date.now() / 1000, 'token refreshed');
  SESS.expires_at = 0; SESS.refresh_token = 'dead'; DB.students[4].name = 'E2'; save(); await sync();
  ok(CLOUD.status === 'login' && META.dirty && localStorage.getItem(KEY).includes('E2'), 'expired sign-in: status + data kept');
  reLogin(); setv('r_em', 'teacher@example.com'); setv('r_pw', 'mwalimu2026'); document.querySelector('#mok').onclick(); await until(() => CLOUD.status !== 'login'); await sync();
  ok(cloudRow().data.students[4].name === 'E2' && !META.dirty, 'signed in again and saved');
  // 9. PIN on top of the account
  pinSetup(); setv('f_p1', '482916'); setv('f_p2', '482916'); document.querySelector('#mok').onclick(); await until(() => SEC.dk && document.querySelector('#mb').innerHTML.includes('rcode'));
  await flush(); await lockNow(); const r0 = cloudRow().rev; await syncNow(); ok(SEC.locked && cloudRow().rev === r0, 'no syncing while locked');
  await lkTry('482916'); await until(() => !CLOUD.syncing); ok(!SEC.locked && DB.students.length === 20, 'unlock then sync');
  ok(localStorage.getItem(KEY).startsWith('ENC1:'), 'phone copy still encrypted with PIN');
  // reopen with PIN: lock first, account kept
  await device('A'); await device('B'); ok(SEC.locked && !authShown(), 'reopen -> PIN screen (already signed in)'); await lkTry('482916'); await until(() => !CLOUD.syncing); ok(DB.students[4].name === 'E2', 'data after reopen');
  // 10. online history: list + restore (current saved first)
  const daily = S.snaps.find(s => s.note === 'Daily copy');
  await historyView(); ok(document.querySelector('#mb').innerHTML.includes('Daily copy') && document.querySelector('#mb').innerHTML.includes('Replaced version'), 'history listed');
  await restoreSnap(daily.id, 'earlier'); ok(DB.students[0].name === 'Juma Hamisi' && S.snaps.some(s => /Before restoring/.test(s.note)), 'restore + safety copy');
  await sync(); ok(cloudRow().data.students[0].name === 'Juma Hamisi', 'restored version uploaded');
  // 11. big replacements keep a copy online first
  const nS = S.snaps.length; loadDemo(); await sleep(50); ok(S.snaps.length === nS + 1 && /demo/.test(S.snaps.at(-1).note), 'copy kept before demo data');
  await sync();
  // 12. change password
  pwChange(); setv('c_pw', 'newpass2026'); setv('c_pw2', 'newpass2026'); document.querySelector('#mok').onclick(); await until(() => [...S.users.values()][0].password === 'newpass2026'); ok([...S.users.values()][0].password === 'newpass2026', 'password changed');
  // 13. sign out blocked while offline with unsaved changes (if the teacher says no)
  S.offline = true; DB.students[5].name = 'UNSAVED'; save(); const msgs = []; globalThis.confirm = m => { msgs.push(m); return false; };
  await signOut(); ok(msgs.some(m => /NOT saved online/.test(m)) && localStorage.getItem(SESSKEY), 'warned before losing unsaved changes');
  S.offline = false; globalThis.confirm = () => true; await sync(); globalThis.RELOADED = false;
  await signOut(); ok(!localStorage.getItem(KEY) && !localStorage.getItem(SESSKEY) && !localStorage.getItem(LOCKKEY) && globalThis.RELOADED, 'sign out clears this device');
  ok(cloudRow().data.students[5].name === 'UNSAVED', 'data still in the account');
  // 14. existing email cannot sign up twice
  await device('C'); authView('up'); setv('a_em', 'teacher@example.com'); setv('a_pw', 'xxxxxxxx1'); setv('a_pw2', 'xxxxxxxx1'); await authGo('up');
  ok(/already has an account/.test(document.querySelector('#a_msg').textContent), 'duplicate email message');
  // 15. another teacher on the phone that held account 1's data: data set aside, own empty account
  await device('B'); ok(authShown(), 'laptop signed out');
  stores.F = new Map([[METAKEY, JSON.stringify({ uid: 'someone-else', rev: 9 })], [KEY, JSON.stringify(Object.assign(blankDB(), { students: [{ id: 'x', name: 'Old', classId: 'c' }] }))]]);
  await device('F'); ok(authShown(), 'device with leftover data and no sign-in asks to sign in');
  authView('up'); setv('a_em', 'second@example.com'); setv('a_pw', 'secondpass1'); setv('a_pw2', 'secondpass1'); await authGo('up'); await until(() => !CLOUD.syncing);
  ok(DB.students.length === 0 && [...__store.keys()].some(k => k.includes('_rescue_')) && META.uid === SESS.user.id, 'other account data set aside');
  ok(![...S.data.values()].some(r => r.data.students.some(s => s.name === 'Old')), 'other account data not uploaded');
  // 16. password reset link
  const second = SESS; await device('D'); location.hash = '#access_token=' + second.access_token + '&refresh_token=' + second.refresh_token + '&expires_in=3600&token_type=bearer&type=recovery';
  await device('D'); ok(authShown() && document.querySelector('#auBody').innerHTML.includes('Choose a new password') && location.hash === '', 'reset link -> new password form');
  setv('a_pw', 'resetpass99'); setv('a_pw2', 'resetpass99'); await authGo('newpw'); ok([...S.users.values()].find(u => u.email === 'second@example.com').password === 'resetpass99' && !authShown(), 'new password saved, app opens');
  location.hash = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'; await device('E');
  ok(authShown() && /expired/.test(document.querySelector('#auBody').innerHTML), 'expired link message');
  // 17. no internet at first sign-in
  S.offline = true; authView('in'); setv('a_em', 'teacher@example.com'); setv('a_pw', 'newpass2026'); await authGo('in'); ok(/No internet/.test(document.querySelector('#a_msg').textContent), 'offline sign-in message'); S.offline = false;
  // 17b. data typed in the earlier local-only version (no account yet) is moved into the new account
  stores.G = new Map([[KEY, JSON.stringify(Object.assign(blankDB(), { students: [{ id: 'y', name: 'From v2', classId: 'c' }] }))]]);
  await device('G'); authView('up'); setv('a_em', 'third@example.com'); setv('a_pw', 'thirdpass1'); setv('a_pw2', 'thirdpass1'); await authGo('up'); await until(() => !CLOUD.syncing && !META.dirty);
  ok([...S.data.values()].some(r => r.data.students.some(s => s.name === 'From v2')), 'local-only data moved into the new account');
  // 18. the server keeps each account's row separate
  ok(S.data.size === 2 && new Set([...S.data.values()].map(r => r.user_id)).size === 2 && ![...S.data.keys()].some(k => S.users.get(k).email === 'second@example.com'), 'one private row per account with data; none for the empty account');
  console.log(f3 ? f3 + ' CLOUD CHECKS FAILED' : 'ALL ' + n3 + ' CLOUD CHECKS PASSED'); process.exit(f3 ? 1 : 0);
})().catch(e => { console.log('CLOUD ERROR', e.stack); process.exit(1); });
