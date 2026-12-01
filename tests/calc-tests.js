
/* ---- test harness: fake DOM so all screens/reports can be smoke-tested in node ---- */
let fails = 0, n = 0;
function eq(a, b, msg) { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fails++; console.log('FAIL', msg, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } }

// grade boundaries
eq([74, 75, 44, 45, 29, 30, 64, 65, 0, 100].map(x => gradeOf(x).g), ['B', 'A', 'D', 'C', 'F', 'D', 'C', 'B', 'F', 'A'], 'grade boundaries');
eq(gradeOf(null), null, 'grade null');
// phones
eq(normPhone('0712345678'), '255712345678', 'phone 07'); eq(normPhone('0655 123 456'), '255655123456', 'phone 06 spaces');
eq(normPhone('+255 712 345 678'), '255712345678', 'phone +255'); eq(normPhone('712345678'), '255712345678', 'phone 9 digits');
eq(normPhone('12345'), '', 'bad phone'); eq(normPhone(''), '', 'empty phone');
const msg = 'Ndugu Bi. Hamisi, mwanafunzi hakuhudhuria & alama 50% #1?';
eq(waLink('0712345678', msg), 'https://wa.me/255712345678?text=' + encodeURIComponent(msg), 'wa link');
eq(smsLink('0712345678', msg), 'sms:+255712345678?body=' + encodeURIComponent(msg), 'sms link');
eq(decodeURIComponent(waLink('0712345678', msg).split('text=')[1]), msg, 'round trip');
eq(/[ &#?%](?![0-9A-F]{2})/.test(waLink('0712345678', msg).split('text=')[1]), false, 'no raw unsafe chars');

// term mark
DB = blankDB();
DB.classes = [{ id: 'c', name: 'Form 2A', form: 2, days: [] }];
['a', 'b', 'c', 'd', 'e'].forEach(x => DB.students.push({ id: x, name: 'S' + x, gender: x < 'c' ? 'M' : 'F', classId: 'c' }));
const A = (id, cat, max, marks) => DB.assessments.push({ id, catId: cat, classIds: ['c'], max, marks, topicIds: [], questions: [], title: id, date: '2026-01-01' });
A('h1', 'hw', 20, { a: 15, b: 10, c: 'NS' });           // a 75%, b 50, c 0 (NS), d ABS
A('h2', 'hw', 50, { a: 40, b: 25, c: 25, d: 25 });       // a 80, b 50, c 50, d 50
A('q1', 'quiz', 30, { a: 15, b: 15, c: 15, d: 15 });     // 50
A('p1', 'proj', 10, { a: 9, b: 5, c: 5 });               // a 90, d missing category
A('m1', 'mid', 100, { a: 60, b: 50, c: 50, d: 50 });
A('t1', 'term', 100, { a: 70, b: 50, c: 50, d: 50 });
eq(markOf(DB.assessments[0], 'a').pct, 75, '15/20 = 75%'); eq(markOf(DB.assessments[1], 'a').pct, 80, '40/50 = 80%');
eq(markOf(DB.assessments[0], 'd').st, 'ABS', 'blank = ABS'); eq(markOf(DB.assessments[0], 'c'), { st: 'NS', raw: 0, pct: 0 }, 'NS = 0');
// a: hw (75+80)/2=77.5*.1=7.75 ; quiz 50*.2=10 ; proj 90*.1=9 ; mid 60*.2=12 ; term 70*.4=28 => 66.75 -> 67
eq(termMark('a').mark, 67, 'weighted term mark'); eq(termMark('a').star, false, 'no star');
eq(termMark('b').mark, 50, 'b = 50');
// c: hw (0+50)/2=25 -> 2.5+10+5+10+20 = 47.5 -> 48 (NS counted as zero)
eq(termMark('c').mark, 48, 'NS counts as zero'); eq(catAverages('c').hw, 25, 'NS in category avg');
// d: hw only h2 (ABS not counted) = 50 ; proj missing -> rescale: (5+10+10+20)/0.9 = 50, star
eq(catAverages('d').hw, 50, 'ABS not counted'); eq(termMark('d').mark, 50, 'rescaled'); eq(termMark('d').star, true, 'star when category missing');
eq(termMark('e').mark, null, 'no marks -> null');
// rescale check with unequal: only terminal 80 -> 80*
DB.assessments.find(x => x.id === 't1').marks.e = 80; eq([termMark('e').mark, termMark('e').star], [80, true], 'single category rescale');
// positions with ties: a67 e80 b50 d50 c48 -> e1 a2 b3 d3 c5
const cp = classPositions('c'); eq([cp.map.e, cp.map.a, cp.map.b, cp.map.d, cp.map.c], [1, 2, 3, 3, 5], 'tie positions');
eq(rankMap([{ id: 1, val: 90 }, { id: 2, val: 80 }, { id: 3, val: 80 }, { id: 4, val: 70 }, { id: 5, val: null }]).map, { 1: 1, 2: 2, 3: 2, 4: 4 }, '1,2,2,4');
// attendance
DB.attendance = [{ id: 1, classId: 'c', date: '2026-01-05', period: 1, marks: { a: 'P', b: 'A' } }, { id: 2, classId: 'c', date: '2026-01-06', period: 1, marks: { a: 'L', b: 'A' } }, { id: 3, classId: 'c', date: '2026-01-07', period: 1, marks: { a: 'A', b: 'P' } }, { id: 4, classId: 'c', date: '2026-01-08', period: 1, marks: { a: 'P', b: 'E' } }];
eq([attSummary('a').attended, attSummary('a').missed, attSummary('a').L, attSummary('a').pct], [3, 1, 1, 75], 'attendance a 3/4=75%');
eq(attSummary('b').pct, 33, 'attendance b 1/3 (excused not counted)'); eq(attSummary('a', '2026-01-07', '2026-01-08').pct, 50, 'date range');
eq(attSummary('e').pct, null, 'no lessons');
// stats / pass rate
const st = statsOf([{ val: 80 }, { val: 45 }, { val: 44 }, { val: 29 }, { val: null }]); eq([st.n, st.avg, st.max, st.min, st.passC, st.passD], [4, 49.5, 80, 29, 50, 75], 'stats');
// template
DB.settings.teacher = 'Mushi'; DB.settings.school = 'Mfano Sec'; DB.students[0].parent = 'Bi. Asha';
const tx = fillTemplate(DB.settings.templates[2].sw, msgContext('a'));
eq(tx.includes('alama 67%') && tx.includes('gredi B') && tx.includes('nafasi ya 2 kati ya 5') && tx.includes('Kidato cha 2A') && tx.includes('Biolojia') && tx.includes('75%') && !/[{}]/.test(tx), true, 'term template: ' + tx);
const tx2 = fillTemplate(DB.settings.templates[1].sw, msgContext('a', { aid: 'h1' }));
eq(tx2.includes('15/20 (75%)') && tx2.includes('gredi A') && tx2.includes('nafasi ya 1 kati ya 3'), true, 'test template: ' + tx2);

/* ---- smoke test all screens with a fake DOM ---- */
if (typeof VIEWS !== 'undefined') {
  loadDemo();
  eq(DB.students.length, 20, 'demo 20 students'); eq(DB.classes.length, 2, 'demo classes');
  eq(DB.students.filter(s => !s.phone).length > 0, true, 'some phones missing');
  eq(termMark('s8').star, true, 'demo asterisk');
  const errs = [];
  const run = (name, f) => { try { f(); const h = LAST.html || ''; if (/undefined|NaN|\[object/.test(h.replace(/data:[^"]+/g, ''))) errs.push(name + ': suspicious output ' + (h.match(/.{40}(undefined|NaN|\[object).{40}/) || [''])[0]); if (/could not be shown/.test(h)) errs.push(name + ': ' + h); } catch (e) { errs.push(name + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); } };
  for (const v of ['dash', 'students', 'att', 'assess', 'results', 'topics', 'reports', 'msgs', 'settings']) run(v, () => go(v));
  run('profile', () => go('profile', { sid: 's3' })); run('marks', () => go('marks', { aid: 'a1' })); run('marksQ', () => go('marks', { aid: 'a3' }));
  for (const t of ['term', 'ass', 'topics', 'cmp']) run('results.' + t, () => go('results', { rt: t }));
  for (const t of ['syl', 'cov', 'log']) run('topics.' + t, () => go('topics', { tt: t }));
  run('att.rep', () => go('att', { at: 'rep' }));
  for (const lang of ['sw', 'en']) { DB.settings.lang = lang; for (const t of RTYPES) run('report.' + t[0] + '.' + lang, () => go('reports', { rtype: t[0] })); }
  DB.settings.lang = 'sw';
  for (const f of MFILTERS) run('msg.' + f[0], () => { UI.queue = null; UI.m = { tpl: 'test', filter: f[0], aid: 'a2', sid: 's1', date: DB.attendance[0].date }; go('msgs'); buildQueue(); render(); });
  run('queue', () => { UI.m = { tpl: 'term', filter: 'all', cid: 'c2a' }; buildQueue(); eq(UI.queue.items.length + UI.queue.nophone.length, 10, 'queue covers class'); eq(UI.queue.nophone.length > 0, true, 'nophone listed'); while (UI.queue.i < UI.queue.items.length) qNext('sent'); eq(DB.messages.length, UI.queue.items.length, 'log'); go('msgs', { mtab: 'log' }); });
  run('absent', () => msgAbsent('s1', today()));
  run('setAtt', () => { UI.queue = null; go('att', { at: 'take', acid: 'c2a', adate: '2030-01-01', aper: 1 }); setAtt('s1', 'A'); eq(attSession(false).marks.s1, 'A', 'setAtt'); eq(attSession(false).marks.s2, 'P', 'default P'); attDel0(); });
  function attDel0() { DB.attendance = DB.attendance.filter(x => x.date !== '2030-01-01'); }
  const cv = coverageOf('c2a'), cv2 = coverageOf('c2b'); eq([cv.week, cv.due, cv.dueDone, cv.behind, cv2.behind], [7, 3, 3, false, true], 'coverage/behind');
  const sample = fillTemplate(DB.settings.templates[0].sw, msgContext('s0', {})); console.log('SAMPLE MSG:', sample); console.log('SAMPLE LINK:', waLink(DB.students[0].phone, sample).slice(0, 120));
  console.log('weak topics s3:', weakTopics('s3'), '| term s3:', termMark('s3').mark, '| att s3:', attSummary('s3').pct);
  errs.forEach(e => { fails++; console.log('UI FAIL', e); });
}
console.log(fails ? fails + ' FAILED' : 'ALL ' + n + ' CHECKS PASSED');
