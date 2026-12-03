/* Stand-in for Supabase (Auth + the sts_data / sts_snapshots tables) with the same rules as the real database:
   row-level security by user, rev must increase by 1, PATCH filtered by rev, newest 30 snapshots kept. */
function makeMock() {
  const M = { users: new Map(), access: new Map(), refresh: new Map(), data: new Map(), snaps: [], snapId: 0, offline: false, calls: [], n: 0 };
  const tok = p => p + '-' + (++M.n) + '-' + Math.random().toString(36).slice(2);
  const session = u => { const a = tok('acc'), r = tok('ref'); M.access.set(a, u.id); M.refresh.set(r, u.id); return { access_token: a, refresh_token: r, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: { id: u.id, email: u.email } }; };
  const res = (status, body) => ({ status, body: body === undefined ? '' : JSON.stringify(body) });
  M.handle = (method, url, headers, bodyText) => {
    const u = new URL(url), p = u.pathname, q = u.searchParams; M.calls.push(method + ' ' + p);
    const body = bodyText ? JSON.parse(bodyText) : null;
    if (!headers.apikey) return res(401, { message: 'No API key' });
    const bearer = (headers.Authorization || headers.authorization || '').replace('Bearer ', ''), uid = M.access.get(bearer);
    if (p === '/auth/v1/signup') { if ([...M.users.values()].some(x => x.email === body.email)) return res(422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' }); const usr = { id: 'u' + (++M.n) + '-0000-4000-8000-000000000000', email: body.email, password: body.password }; M.users.set(usr.id, usr); return res(200, session(usr)); }
    if (p === '/auth/v1/token' && q.get('grant_type') === 'password') { const usr = [...M.users.values()].find(x => x.email === body.email && x.password === body.password); return usr ? res(200, session(usr)) : res(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' }); }
    if (p === '/auth/v1/token' && q.get('grant_type') === 'refresh_token') { const id = M.refresh.get(body.refresh_token); if (!id) return res(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token: Refresh Token Not Found' }); M.refresh.delete(body.refresh_token); return res(200, session(M.users.get(id))); }
    if (p === '/auth/v1/recover') return res(200, {});
    if (p === '/auth/v1/user') { if (!uid) return res(401, { msg: 'invalid JWT' }); const usr = M.users.get(uid); if (method === 'PUT') usr.password = body.password; return res(200, { id: usr.id, email: usr.email }); }
    if (p === '/auth/v1/logout') { M.access.delete(bearer); return res(204); }
    if (!p.startsWith('/rest/v1/')) return res(404, { message: 'not found' });
    if (!uid) return res(401, { message: 'permission denied for table' });
    const pick = (row, sel) => { if (!sel || sel === '*') return row; const o = {}; sel.split(',').forEach(k => o[k] = row[k]); return o; };
    const eq = k => (q.get(k) || '').replace(/^eq\./, '');
    if (p === '/rest/v1/sts_data') {
      const row = M.data.get(uid);
      if (method === 'GET') return res(200, row && (!q.get('user_id') || eq('user_id') === uid) ? [pick(row, q.get('select'))] : []);
      if (method === 'POST') { if (row) return res(409, { code: '23505', message: 'duplicate key value violates unique constraint "sts_data_pkey"' }); const r = { user_id: uid, data: body.data, rev: 1, device: body.device, updated_at: new Date().toISOString() }; M.data.set(uid, r); return res(201, [pick(r, q.get('select'))]); }
      if (method === 'PATCH') {
        if (!row || eq('user_id') !== uid || (q.get('rev') && String(row.rev) !== eq('rev'))) return res(200, []);
        if (body.rev !== row.rev + 1) return res(400, { code: '40001', message: 'STS: revision must increase by one' });
        Object.assign(row, body, { updated_at: new Date().toISOString() }); return res(200, [pick(row, q.get('select'))]);
      }
    }
    if (p === '/rest/v1/sts_snapshots') {
      const mine = M.snaps.filter(s => s.user_id === uid);
      if (method === 'POST') { M.snaps.push({ id: ++M.snapId, user_id: uid, data: body.data, note: body.note || 'daily', created_at: new Date(Date.now() + M.snapId).toISOString() }); const keep = M.snaps.filter(s => s.user_id === uid).sort((a, b) => b.id - a.id).slice(0, 30).map(s => s.id); M.snaps = M.snaps.filter(s => s.user_id !== uid || keep.includes(s.id)); return res(201); }
      if (method === 'GET') { let l = mine.slice().sort((a, b) => b.id - a.id); if (q.get('id')) l = l.filter(s => String(s.id) === eq('id')); if (q.get('note')) l = l.filter(s => s.note === eq('note')); if (q.get('limit')) l = l.slice(0, +q.get('limit')); return res(200, l.map(s => pick(s, q.get('select')))); }
    }
    return res(404, { message: 'no route' });
  };
  /* fetch() replacement for node tests */
  M.fetch = async (url, o) => {
    o = o || {}; if (M.offline) throw new TypeError('Failed to fetch');
    const r = M.handle(o.method || 'GET', url, o.headers || {}, o.body);
    return { ok: r.status < 300, status: r.status, text: async () => r.body };
  };
  return M;
}
if (typeof module !== 'undefined') module.exports = { makeMock };
