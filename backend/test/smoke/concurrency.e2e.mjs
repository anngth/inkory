const B = process.env.BASE || 'http://localhost:3000';
async function reg(n){const r=await fetch(B+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:n+'@example.test',password:'racetest-123',username:n})});return {c:r.headers.get('set-cookie').match(/token=[^;]+/)[0],u:(await r.json()).user};}
const t=Date.now().toString(36); const a=await reg('race_a_'+t), b=await reg('race_b_'+t);
const H=c=>({Cookie:c,'Content-Type':'application/json'});
let r=await fetch(B+'/articles',{method:'POST',headers:H(a.c),body:JSON.stringify({title:'race '+t,content:'x',published:true})}); const art=(await r.json()).id;
const bm=await Promise.all(Array.from({length:6}).map(()=>fetch(B+`/bookmarks/articles/${art}`,{method:'POST',headers:H(b.c)}).then(x=>x.status)));
const fo=await Promise.all(Array.from({length:6}).map(()=>fetch(B+`/follows/users/${a.u.id}`,{method:'POST',headers:H(b.c)}).then(x=>x.status)));
console.log('parallel bookmark toggle statuses:',bm,' parallel follow toggle statuses:',fo);
// draft leak via bookmarks
r=await fetch(B+`/bookmarks/articles/${art}/check`,{headers:H(b.c)}); const checked=(await r.json()).bookmarked;
if(!checked) await fetch(B+`/bookmarks/articles/${art}`,{method:'POST',headers:H(b.c)});
await fetch(B+`/articles/${art}`,{method:'PUT',headers:H(a.c),body:JSON.stringify({published:false})});
r=await fetch(B+'/bookmarks',{headers:H(b.c)}); const j=await r.json();
console.log('after author unpublishes, reader GET /bookmarks still contains draft:', JSON.stringify(j).includes(art));

const bad=[...bm,...fo].some(c=>c>=500) || JSON.stringify(j).includes(art);
console.log(bad?'FAIL concurrency/draft checks':'PASS concurrency/draft checks');
process.exit(bad?1:0);
