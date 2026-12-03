/* ---- PIN lock / encryption tests (async, real Web Crypto) ---- */
(async () => {
  let f2 = 0, n2 = 0; const ok = (c, m) => { n2++; if (!c) { f2++; console.log('SEC FAIL', m); } };
  const until = async (fn, ms = 20000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout'); await new Promise(r => setTimeout(r, 20)); } };
  const setv = (id, v) => { document.querySelector('#' + id).value = v; };
  const click = () => document.querySelector('#mok').onclick();
  localStorage.removeItem(TRYKEY); localStorage.removeItem(LOCKKEY); SEC.lock = null; SEC.dk = null; SEC.locked = false;
  loadDemo(); const before = JSON.stringify(DB);
  ok(securityCard().includes('Create a PIN'), 'card offers PIN');
  // create PIN
  pinSetup(); setv('f_p1', '482916'); setv('f_p2', '482917'); click(); ok(!SEC.lock, 'mismatch rejected');
  setv('f_p1', '12'); setv('f_p2', '12'); click(); ok(!SEC.lock, 'too short rejected');
  setv('f_p1', '482916'); setv('f_p2', '482916'); click();
  await until(() => document.querySelector('#mb').innerHTML.includes('rcode'));
  const code = document.querySelector('#mb').innerHTML.match(/class="rcode">([A-Z0-9-]+)</)[1];
  ok(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code) && !/[01IO]/.test(code), 'recovery code format ' + code);
  await flush(); const raw = localStorage.getItem(KEY);
  ok(raw.startsWith('ENC1:') && !raw.includes('Juma') && !raw.includes('Mrema'), 'data encrypted at rest');
  ok(!localStorage.getItem(LOCKKEY).includes('482916'), 'PIN not stored');
  ok(securityCard().includes('is ON'), 'card shows ON');
  // lock / wrong / right
  await lockNow(); ok(SEC.locked && DB.students.length === 0 && SEC.dk === null, 'locked clears memory');
  save(); ok(localStorage.getItem(KEY) === raw, 'no save while locked');
  await lkTry('111111'); ok(SEC.locked && tries().n === 1, 'wrong PIN stays locked');
  await lkTry('482916'); ok(!SEC.locked && JSON.stringify(DB) === before, 'right PIN restores identical data');
  ok(tries().n === 0, 'tries reset');
  // regression: an idle flush must not block later saves; rapid saves keep the newest
  await flush(); await flush(); DB.students[1].name = 'R1'; save(); DB.students[1].name = 'R2'; save(); DB.students[1].name = 'R3'; save();
  await flush(); await lockNow(); await lkTry('482916'); ok(DB.students[1].name === 'R3', 'newest of rapid saves kept');
  DB.students[1].name = 'Neema Joseph'; save(); await flush();
  // keypad auto-submits at PIN length
  await lockNow(); '48291'.split('').forEach(lkKey); ok(SEC.pin === '48291' && SEC.locked, 'keypad collects digits'); lkKey('del'); ok(SEC.pin === '4829', 'backspace');
  lkKey('1'); lkKey('6'); await until(() => !SEC.locked); ok(DB.students.length === 20, 'keypad unlock');
  // edits persist through lock + "restart"
  DB.students[0].name = 'Juma Hamisi Updated'; save(); await lockNow();
  SEC.lock = null; SEC.locked = false; SEC.lock = readLock(); showLock(); await lkTry('482916');
  ok(DB.students[0].name === 'Juma Hamisi Updated', 'edit survives restart');
  // recovery code (typed lowercase without dashes)
  await lockNow(); lkForgot(); setv('f_rc', code.toLowerCase().replace(/-/g, ' ')); click();
  await until(() => !SEC.locked); ok(DB.students.length === 20, 'recovery code unlocks');
  await until(() => document.querySelector('#mt').textContent === 'Choose a new PIN'); setv('f_p1', '7351'); setv('f_p2', '7351'); click();
  await until(() => SEC.lock.len === 4); await lockNow(); await lkTry('482916'); ok(SEC.locked, 'old PIN no longer works');
  await lkTry('7351'); ok(!SEC.locked, 'new PIN works');
  // wrong recovery code
  await lockNow(); okTry(); lkForgot(); setv('f_rc', 'ABCD-EFGH-JKLM'); click(); await until(() => tries().n === 1); ok(SEC.locked, 'wrong recovery code refused'); closeModal();
  // lockout after 5 wrong
  okTry(); for (let i = 0; i < 5; i++) await lkTry('0000');
  ok(waitLeft() > 25, 'waiting time after 5 wrong tries'); SEC.pin = ''; lkKey('7'); ok(SEC.pin === '', 'keypad blocked while waiting');
  localStorage.setItem(TRYKEY, JSON.stringify({ n: 5, until: 0 })); await lkTry('7351'); ok(!SEC.locked, 'unlock after wait');
  // crash case: PIN record exists but data still plain
  await lockNow(); localStorage.setItem(KEY, before); await lkTry('7351');
  ok(!SEC.locked && DB.students[0].name === 'Juma Hamisi', 'plain data under PIN opens'); await flush(); ok(localStorage.getItem(KEY).startsWith('ENC1:'), 'and is then encrypted');
  // new recovery code invalidates the old one
  document.querySelector('#mb').innerHTML = ''; pinNewCode(); setv('f_p0', '7351'); click(); await until(() => document.querySelector('#mb').innerHTML.includes('rcode'));
  const code2 = document.querySelector('#mb').innerHTML.match(/class="rcode">([A-Z0-9-]+)</)[1]; ok(code2 !== code, 'new code differs');
  let oldWorks = true; try { await unwrapWith(normCode(code), SEC.lock.wRec, SEC.lock.iter); } catch (e) { oldWorks = false; } ok(!oldWorks, 'old recovery code dead');
  // auto-lock
  SEC.lock.auto = 1; SEC.last = Date.now() - 61e3; idleCheck(); await until(() => SEC.locked); ok(SEC.locked, 'auto-lock after inactivity'); await lkTry('7351');
  SEC.lock.auto = 0; SEC.last = 0; idleCheck(); await new Promise(r => setTimeout(r, 50)); ok(!SEC.locked, 'auto=0 never auto-locks');
  // change PIN needs the current one
  pinCheck('Change PIN', () => pinNew()); setv('f_p0', '9999'); click(); await new Promise(r => setTimeout(r, 1500)); ok(document.querySelector('#mt').textContent === 'Change PIN' && SEC.lock.len === 4, 'wrong current PIN blocks change'); okTry();
  // remove PIN
  pinRemove(); setv('f_p0', '7351'); click(); await until(() => !SEC.lock);
  ok(localStorage.getItem(KEY).includes('Juma') && !localStorage.getItem(LOCKKEY), 'remove PIN -> plain data, no record');
  ok(loadPlain().students.length === 20, 'plain data loads');
  // clear all removes PIN too
  pinSetup(); setv('f_p1', '246813'); setv('f_p2', '246813'); click(); await until(() => SEC.dk && SEC.lock); await flush();
  clearAll(); ok(!SEC.lock && !localStorage.getItem(LOCKKEY) && DB.students.length === 0, 'clear all removes PIN');
  // erase from lock screen
  localStorage.setItem(LOCKKEY, '{}'); lkErase(); ok(!localStorage.getItem(KEY) && !localStorage.getItem(LOCKKEY) && globalThis.RELOADED, 'erase on lock screen');
  console.log(f2 ? f2 + ' SECURITY CHECKS FAILED' : 'ALL ' + n2 + ' SECURITY CHECKS PASSED');
  console.log("security done"); globalThis.__secDone = f2;
})().catch(e => { console.log('SEC ERROR', e); process.exit(1); });
