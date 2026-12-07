// End-to-end smoke test for Inkory API. Usage: node e2e.mjs
const BASE = process.env.BASE || 'http://localhost:3000';
const run = Date.now().toString(36);
let pass = 0, fail = 0;
const results = [];

function client() {
  let cookie = '';
  return async (method, path, body, { raw } = {}) => {
    const headers = { Origin: 'http://localhost:5173' };
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (raw) { payload = raw; }
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + path, { method, headers, body: payload });
    const sc = res.headers.get('set-cookie');
    if (sc) { const m = sc.match(/token=([^;]*)/); if (m) cookie = m[1] ? `token=${m[1]}` : ''; }
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, json };
  };
}

function check(name, cond, detail) {
  if (cond) { pass++; results.push(`PASS  ${name}`); }
  else { fail++; results.push(`FAIL  ${name}  -> ${String(JSON.stringify(detail)).slice(0, 300)}`); }
}

const alice = client(), bob = client(), anon = client();
const pw = 'Passw0rd!' + run;

let r = await alice('POST', '/auth/register', { email: `alice_${run}@example.test`, password: pw, username: `alice_${run}` });
check('register alice', r.status === 201 && r.json.user?.id && !r.json.user.password, r);
const aliceId = r.json.user?.id;
r = await bob('POST', '/auth/register', { email: `bob_${run}@example.test`, password: pw, username: `bob_${run}` });
check('register bob', r.status === 201, r);
const bobId = r.json.user?.id;
r = await anon('POST', '/auth/register', { email: `alice_${run}@example.test`, password: pw, username: `x_${run}` });
check('duplicate email rejected', r.status === 409 || r.status === 400, r);
r = await anon('POST', '/auth/login', { email: `alice_${run}@example.test`, password: 'wrong' });
check('login wrong password -> 401', r.status === 401, r);
r = await alice('POST', '/auth/login', { email: `alice_${run}@example.test`, password: pw });
check('login alice', (r.status === 200 || r.status === 201) && r.json.user, r);
r = await alice('GET', '/auth/me');
check('GET /auth/me', r.status === 200 && r.json.id === aliceId && !r.json.password, r);
r = await anon('GET', '/auth/me');
check('GET /auth/me anon -> 401', r.status === 401, r);

r = await alice('PUT', '/users/profile', { bio: 'Hello I am Alice' });
check('update profile', r.status === 200 && r.json.bio === 'Hello I am Alice', r);
r = await alice('GET', '/users/profile');
check('get own profile', r.status === 200 && r.json.bio === 'Hello I am Alice', r);
r = await anon('GET', `/users/alice_${run}`);
check('public profile no email/password', r.status === 200 && !r.json.email && !r.json.password, r);

r = await alice('POST', '/articles', { title: `Hello Inkory ${run}`, subtitle: 'sub', content: '# Hi\n\nThis is **markdown** content with enough words to read.', tags: ['e2etag' + run, 'typescript'], published: true });
check('create article', r.status === 201 && r.json.id, r);
const artId = r.json.id;
r = await alice('POST', '/articles', { title: `Draft ${run}`, content: 'draft body', published: false });
check('create draft', r.status === 201, r);
const draftId = r.json.id;
r = await anon('POST', '/articles', { title: 'x', content: 'y' });
check('create article anon -> 401', r.status === 401, r);

r = await anon('GET', '/articles?page=1&limit=10');
check('list articles', r.status === 200 && Array.isArray(r.json.data) && r.json.data.some(a => a.id === artId), r);
check('list hides drafts', !r.json.data?.some(a => a.id === draftId), r.json.data?.map(a => a.title));
check('list author no email/password', !r.json.data?.some(a => a.author?.email || a.author?.password), r.json.data?.[0]?.author);
r = await anon('GET', '/articles?limit=1000');
check('pagination capped (limit>50 rejected or capped)', r.status === 400 || (r.json.data?.length ?? 0) <= 50, r.status);
r = await anon('GET', `/articles/${artId}`);
check('get article', r.status === 200 && r.json.title?.startsWith('Hello Inkory'), r);
r = await bob('GET', `/articles/${draftId}`);
check('other user cannot read draft', r.status === 404 || r.status === 403, r);
r = await alice('GET', `/articles/${draftId}`);
check('author can read own draft', r.status === 200, r);
r = await anon('GET', `/articles/search?q=${encodeURIComponent('Inkory ' + run)}`);
check('search articles', r.status === 200 && JSON.stringify(r.json).includes(artId), r);
r = await anon('GET', `/articles/user/${aliceId}`);
check('articles by user', r.status === 200 && JSON.stringify(r.json).includes(artId), r);

r = await bob('PUT', `/articles/${artId}`, { title: 'hacked' });
check('bob cannot edit alice article', r.status === 403 || r.status === 404, r);
r = await alice('PUT', `/articles/${artId}`, { subtitle: 'updated subtitle' });
check('alice edits article', r.status === 200 && r.json.subtitle === 'updated subtitle', r);

r = await anon('GET', '/tags');
check('list tags', r.status === 200 && JSON.stringify(r.json).includes('e2etag' + run), r);
r = await anon('GET', '/tags/popular');
check('popular tags', r.status === 200, r);
r = await anon('GET', `/tags/e2etag${run}`);
check('articles by tag', r.status === 200 && JSON.stringify(r.json).includes(artId), r);
r = await anon('GET', `/articles?tag=e2etag${run}`);
check('filter articles by tag', r.status === 200 && r.json.data?.some(a => a.id === artId), r);

r = await bob('POST', `/articles/${artId}/comments`, { content: 'Nice post!' });
check('bob comments', r.status === 201 && r.json.id, r);
const commentId = r.json.id;
r = await anon('GET', `/articles/${artId}/comments`);
check('list comments', r.status === 200 && JSON.stringify(r.json).includes('Nice post!'), r);
check('comment author no email', !JSON.stringify(r.json).includes('@example.test'), r);
r = await alice('DELETE', `/articles/${artId}/comments/${commentId}`);
check('alice cannot delete bob comment (or allowed as article owner)', [200, 403, 404].includes(r.status), r);
const aliceDeleted = r.status === 200;

r = await bob('POST', `/articles/${artId}/claps`, { count: 5 });
check('bob claps 5', r.status === 201 || r.status === 200, r);
r = await bob('POST', `/articles/${artId}/claps`, { count: 3 });
check('bob claps 3 more', r.status === 201 || r.status === 200, r);
r = await bob('POST', `/articles/${artId}/claps`, { count: 100 });
check('clap count 100 rejected', r.status === 400, r);
r = await anon('GET', `/articles/${artId}/claps`);
check('total claps = 8', r.status === 200 && JSON.stringify(r.json).match(/\b8\b/), r);
r = await bob('GET', `/articles/${artId}/claps/user`);
check('bob user claps = 8', r.status === 200 && JSON.stringify(r.json).match(/\b8\b/), r);
r = await anon('GET', `/articles/${artId}`);
check('article clapCount reflects 8', JSON.stringify(r.json).match(/"cl\w*":8/i), { claps: r.json.clapsCount ?? r.json.clapCount ?? r.json.claps });

// --- regression: concurrent claps (double-click) must not 500 or lose counts
{
  const carol = client();
  await carol('POST', '/auth/register', { email: `carol_${run}@example.test`, password: pw, username: `carol_${run}` });
  const rs = await Promise.all(Array.from({ length: 10 }, () => carol('POST', `/articles/${artId}/claps`, { count: 1 })));
  check('10 concurrent claps all 2xx', rs.every(x => x.status === 201 || x.status === 200), rs.map(x => x.status));
  const u = await carol('GET', `/articles/${artId}/claps/user`);
  check('carol user claps = 10 after concurrency', u.json.count === 10, u.json);
  const t = await anon('GET', `/articles/${artId}/claps`);
  check('total claps = 18, uniqueUsers = 2', t.json.totalClaps === 18 && t.json.uniqueUsers === 2, t.json);
}
// --- regression: clapsCount alignment when articles have 2+ tags
r = await alice('POST', '/articles', { title: `Second ${run}`, content: 'second article body', tags: ['x' + run, 'y' + run], published: true });
check('create 2nd article (2 tags)', r.status === 201, r);
const art2Id = r.json.id;
r = await anon('GET', '/articles?page=1&limit=10');
{
  const a1 = r.json.data?.find(a => a.id === artId), a2 = r.json.data?.find(a => a.id === art2Id);
  check('list: art1 clapsCount=18 & art2=0', a1?.clapsCount === 18 && a2?.clapsCount === 0, { a1: a1?.clapsCount, a2: a2?.clapsCount });
  check('list: art1 keeps both tags', a1?.tags?.length === 2, a1?.tags);
}
r = await anon('GET', `/articles/user/${aliceId}`);
{
  const a1 = r.json.data?.find(a => a.id === artId);
  check('user articles: art1 clapsCount=18', a1?.clapsCount === 18, a1?.clapsCount);
  check('user articles (anon) hide draft', !r.json.data?.some(a => a.id === draftId) && r.json.meta?.total === 2, { ids: r.json.data?.map(a => a.title), total: r.json.meta?.total });
}
r = await alice('GET', `/articles/user/${aliceId}`);
check('user articles (owner) include draft', r.json.data?.some(a => a.id === draftId), r.json.data?.map(a => a.title));
r = await anon('GET', `/articles/search?q=${encodeURIComponent('Draft ' + run)}`);
check('search hides draft', r.status === 200 && !JSON.stringify(r.json).includes(draftId), r);
r = await anon('GET', `/articles/${artId}`, undefined);
{
  const res = await fetch(`${BASE}/articles/${artId}`, { headers: { Cookie: 'token=garbage' } });
  check('GET article with garbage cookie -> 200', res.status === 200, res.status);
}
r = await anon('GET', `/articles?tag=typescript&limit=50`);
check('filter by tag returns only tagged', r.status === 200 && r.json.data?.every(a => a.tags.some(t => t.name === 'typescript')) && r.json.data.some(a => a.id === artId), r.status);
r = await anon('GET', `/tags/x${run}?limit=1&page=1`);
check('tag page pagination p1 has 1', r.status === 200 && r.json.articles?.length === 1 && r.json.meta?.total === 1, r);
r = await anon('GET', `/tags/x${run}?limit=1&page=2`);
check('tag page pagination p2 empty', r.status === 200 && r.json.articles?.length === 0, r.json?.articles?.length);

r = await bob('POST', `/bookmarks/articles/${artId}`);
check('bob bookmarks',r.status === 201 || r.status === 200, r);
r = await bob('GET', `/bookmarks/articles/${artId}/check`);
check('bookmark check true', r.status === 200 && JSON.stringify(r.json).includes('true'), r);
r = await bob('GET', '/bookmarks');
check('list bookmarks', r.status === 200 && JSON.stringify(r.json).includes(artId), r);
r = await bob('POST', `/bookmarks/articles/${artId}`);
r2: {
  const c = await bob('GET', `/bookmarks/articles/${artId}/check`);
  check('bookmark toggle off', c.status === 200 && JSON.stringify(c.json).includes('false'), c);
}

r = await bob('POST', `/follows/users/${aliceId}`);
check('bob follows alice', r.status === 201 || r.status === 200, r);
r = await bob('GET', `/follows/users/${aliceId}/check`);
check('follow check true', r.status === 200 && JSON.stringify(r.json).includes('true'), r);
r = await anon('GET', `/follows/users/${aliceId}/followers`);
check('alice followers include bob', r.status === 200 && JSON.stringify(r.json).includes(bobId), r);
r = await anon('GET', `/follows/users/${bobId}/following`);
check('bob following include alice', r.status === 200 && JSON.stringify(r.json).includes(aliceId), r);
r = await bob('POST', `/follows/users/${bobId}`);
check('cannot follow self', r.status === 400, r);
r = await bob('GET', '/articles/feed');
check('bob feed has alice article', r.status === 200 && JSON.stringify(r.json).includes(artId), r);
r = await anon('GET', `/users/alice_${run}`);
check('alice followersCount = 1', JSON.stringify(r.json).match(/"followersCount":1\b/), r);

// upload: not an image
const fd = new FormData();
fd.append('image', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');
r = await alice('POST', '/upload/image', undefined, { raw: fd });
check('upload fake image rejected', r.status === 400, r);

r = await bob('DELETE', `/articles/${artId}`);
check('bob cannot delete alice article', r.status === 403 || r.status === 404, r);
r = await alice('DELETE', `/articles/${draftId}`);
check('alice deletes draft', r.status === 200 || r.status === 204, r);
r = await alice('POST', '/auth/logout');
check('logout', r.status === 200 || r.status === 201, r);
r = await alice('GET', '/auth/me');
check('after logout /auth/me -> 401', r.status === 401, r);

console.log(results.join('\n'));
console.log(`\nTOTAL: ${pass} passed, ${fail} failed  (run=${run}, articleId=${artId}, aliceDeletedBobComment=${aliceDeleted})`);
process.exit(fail ? 1 : 0);
