// Security regression checks for the audit findings. Usage: node sec.mjs
const B = process.env.BASE || 'http://localhost:3000';
const run = Date.now().toString(36);
let pass = 0, fail = 0; const out = [];
const check = (n, c, d) => { if (c) { pass++; out.push(`PASS  ${n}`); } else { fail++; out.push(`FAIL  ${n}  -> ${String(JSON.stringify(d)).slice(0, 250)}`); } };
function client() {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const h = { ...headers }; if (cookie) h.Cookie = cookie;
    let payload; if (typeof body === 'string') payload = body; else if (body !== undefined) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const t0 = performance.now();
    const r = await fetch(B + path, { method, headers: h, body: payload });
    const ms = performance.now() - t0;
    const sc = r.headers.get('set-cookie'); if (sc) { const m = sc.match(/token=([^;]*)/); if (m) cookie = m[1] ? `token=${m[1]}` : ''; }
    const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: r.status, json, text, ms, headers: r.headers, cookie: () => cookie };
  };
}
const a = client(), b = client(), anon = client();
const pw = 'Sec-test-' + run;
let r = await a('POST', '/auth/register', { email: `SecA_${run}@Example.test`, password: pw, username: `seca_${run}` });
check('register A (mixed-case email accepted)', r.status === 201, r);
const aId = r.json.user?.id;
check('email stored lowercase', r.json.user?.email === `seca_${run}@example.test`, r.json.user?.email);
r = await b('POST', '/auth/register', { email: `secb_${run}@example.test`, password: pw, username: `secb_${run}` });
const bId = r.json.user?.id;

// M1 username uniqueness / format
r = await anon('POST', '/auth/register', { email: `x1_${run}@example.test`, password: pw, username: `SECA_${run}` });
check('M1 duplicate username (case-insensitive) -> 409', r.status === 409, r);
r = await b('PUT', '/users/profile', { username: `seca_${run}` });
check('M1 rename to taken username -> 409', r.status === 409, r);
r = await anon('POST', '/auth/register', { email: `x2_${run}@example.test`, password: pw, username: 'profile' });
check('M1 reserved username rejected', r.status === 400, r);
r = await anon('POST', '/auth/register', { email: `x3_${run}@example.test`, password: pw, username: '../evil' });
check('M1 username with path chars rejected', r.status === 400, r);
// L6 email case
r = await anon('POST', '/auth/register', { email: `SECA_${run}@EXAMPLE.TEST`, password: pw, username: `x4_${run}` });
check('L6 same email different case -> 409', r.status === 409, r);
r = await client()('POST', '/auth/login', { email: `SECA_${run}@EXAMPLE.TEST`, password: pw });
check('L6 login is case-insensitive', r.status === 201, r.status);

// H1 followers/following do not expose email, are paginated
await b('POST', `/follows/users/${aId}`);
r = await anon('GET', `/follows/users/${aId}/followers`);
check('H1 followers: no email field', r.status === 200 && !r.text.includes('@example.test') && Array.isArray(r.json.data), r);
r = await anon('GET', `/follows/users/${bId}/following`);
check('H1 following: no email field', r.status === 200 && !r.text.includes('@example.test') && r.json.data?.[0]?.id === aId, r);
r = await anon('GET', `/follows/users/${aId}/followers?limit=1000`);
check('H1 followers limit capped (400)', r.status === 400, r.status);

// articles: published + draft
r = await a('POST', '/articles', { title: 'pub ' + run, content: 'body', tags: ['secpub' + run], published: true });
const pubId = r.json.id;
r = await a('POST', '/articles', { title: 'draft ' + run, content: 'body', tags: ['secdraft' + run], published: false });
const draftId = r.json.id;

// H2 bookmarks: no author email; M4 pagination validated
await b('POST', `/bookmarks/articles/${pubId}`);
r = await b('GET', '/bookmarks');
check('H2 bookmarks: no author email', r.status === 200 && r.json.data?.length >= 1 && !r.text.includes('@example.test'), r);
for (const q of ['limit=abc', 'page=0', 'page=-1', 'limit=100000']) {
  r = await b('GET', `/bookmarks?${q}`);
  check(`M4 bookmarks ?${q} -> 400`, r.status === 400, r.status);
}

// L4 drafts
r = await anon('GET', `/users/seca_${run}`);
check('L4a public articlesCount excludes drafts', r.json.articlesCount === 1, r.json.articlesCount);
r = await anon('GET', '/tags');
check('L4b draft-only tag not listed in /tags', !r.text.includes('secdraft' + run) && r.text.includes('secpub' + run), r.status);
r = await anon('GET', '/tags/popular?limit=50');
check('L4b draft-only tag not in /tags/popular', !r.text.includes('secdraft' + run), r.status);
r = await b('POST', `/articles/${draftId}/comments`, { content: 'x' });
check('L4c comment on others draft -> 404', r.status === 404, r.status);
r = await anon('GET', `/articles/${draftId}/comments`);
check('L4c read draft comments anon -> 404', r.status === 404, r.status);
r = await a('GET', `/articles/${draftId}/comments`);
check('L4c author can read own draft comments', r.status === 200, r.status);
r = await b('POST', `/articles/${draftId}/claps`, { count: 1 });
check('L4c clap on others draft -> 404', r.status === 404, r.status);
r = await anon('GET', `/articles/${draftId}/claps`);
check('L4c read draft claps anon -> 404', r.status === 404, r.status);
r = await b('POST', `/bookmarks/articles/${draftId}`);
check('L4c bookmark others draft -> 404', r.status === 404, r.status);

// L5 self clap
r = await a('POST', `/articles/${pubId}/claps`, { count: 5 });
check('L5 self-clap rejected (400)', r.status === 400, r);

// L3 image URLs
r = await a('PUT', '/users/profile', { avatar: 'javascript:alert(1)' });
check('L3 avatar javascript: rejected', r.status === 400, r);
r = await a('PUT', '/users/profile', { avatar: 'http://tracker.example/p.png' });
check('L3 avatar http: rejected (https only)', r.status === 400, r);
r = await a('PUT', '/users/profile', { avatar: 'https://res.cloudinary.com/demo/image/upload/a.png' });
check('L3 avatar https accepted', r.status === 200, r);
r = await a('PUT', '/users/profile', { avatar: '' });
check('L3 avatar "" clears', r.status === 200 && !r.json.avatar, r.json);
r = await a('PUT', `/articles/${pubId}`, { coverImage: 'javascript:alert(1)' });
check('L3 coverImage javascript: rejected', r.status === 400, r);

// L1 CSRF: form-encoded body refused; foreign Origin refused
r = await a('POST', '/articles', 'title=csrf&content=csrf', { 'Content-Type': 'application/x-www-form-urlencoded' });
check('L1 form-encoded POST /articles not accepted', r.status === 400, r);
r = await a('POST', `/follows/users/${bId}`, undefined, { Origin: 'https://evil.example' });
check('L1 foreign Origin on POST -> 403', r.status === 403, r);
r = await a('POST', `/bookmarks/articles/${pubId}`, undefined, { Origin: 'http://localhost:5173' });
check('L1 frontend Origin allowed', r.status === 201, r.status);

// L7 headers / swagger
r = await anon('GET', '/articles?limit=1');
check('L7 CSP header on API', (r.headers.get('content-security-policy') || '').includes("default-src 'none'"), r.headers.get('content-security-policy'));

// L2 logout revokes previously issued tokens (server-side)
{
  const c = client();
  const r1 = await c('POST', '/auth/login', { email: `seca_${run}@example.test`, password: pw });
  const token = r1.cookie();
  const before = await fetch(B + '/auth/me', { headers: { Cookie: token } });
  await c('POST', '/auth/logout');
  const after = await fetch(B + '/auth/me', { headers: { Cookie: token } });
  check('L2 old token works before logout', before.status === 200, before.status);
  check('L2 old token rejected after logout (revoked)', after.status === 401, after.status);
}

// M3 timing: unknown vs known email should take similar time (both run bcrypt)
const t = async email => { const xs = []; for (let i = 0; i < 4; i++) xs.push((await client()('POST', '/auth/login', { email, password: 'wrong-pass' })).ms); return xs.sort((x, y) => x - y)[1]; };
const tUnknown = await t(`nobody_${run}@example.test`), tKnown = await t(`seca_${run}@example.test`);
check(`M3 login timing similar (unknown ${tUnknown.toFixed(0)}ms vs known ${tKnown.toFixed(0)}ms)`, tUnknown > tKnown * 0.5, { tUnknown, tKnown });

// M2 rate limit on login (run last: consumes the per-IP budget)
const codes = [];
for (let i = 0; i < 12; i++) codes.push((await client()('POST', '/auth/login', { email: `seca_${run}@example.test`, password: 'bad' })).status);
check('M2 login rate limited (429 after burst)', codes.includes(429), codes);

console.log(out.join('\n'));
console.log(`\nTOTAL: ${pass} passed, ${fail} failed (run=${run})`);
process.exit(fail ? 1 : 0);
