import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = stripTypeScriptTypes(readFileSync('app/api/upload/route.ts','utf8').replace(/^import .*;\n/gm,'')).replace('export async function','async function');
function setup(fail = false) {
  const rows=[], objects=new Map();
  const bucket={put:async(k,b)=>objects.set(k,await new Response(b).text()),delete:async k=>objects.delete(k)};
  const db={insert:()=>({values:async row=>{if(fail)throw new Error('DB unavailable');rows.push(row);}})};
  return {post:new Function('env','getDb','fileShares',source+'\nreturn POST;')({BUCKET:bucket},()=>db,{}),rows,objects};
}
function req(headers={}) { return new Request('https://send.example/api/upload',{method:'POST',body:'hello',headers:{'content-length':'5','x-file-name':encodeURIComponent("report's file.txt"),...headers}}); }
test('upload returns browser link and stores original bytes, name and expiry',async()=>{
 const s=setup();const res=await s.post(req());assert.equal(res.status,201);const data=await res.json();assert.match(data.url,/^https:\/\/send.example\/[a-f0-9]{32}$/);assert.equal(data.downloadsRemaining,2);assert.equal(s.rows[0].fileName,"report's file.txt");assert.equal([...s.objects.values()][0],'hello');assert.equal(s.rows[0].expiresAt-s.rows[0].uploadedAt,86400000);
 const second=await (await s.post(req())).json();assert.notEqual(second.url,data.url);
});
test('rejects invalid size and filename before storage',async()=>{
 for(const [headers,status] of [[{'content-length':'0'},400],[{'content-length':'524288001'},413],[{'x-file-name':'%ZZ'},400]]) {const s=setup();assert.equal((await s.post(req(headers))).status,status);assert.equal(s.objects.size,0);}
});
test('database failure cleans up uploaded object',async()=>{const s=setup(true);assert.equal((await s.post(req())).status,500);assert.equal(s.objects.size,0);});
