import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { bashCommands, bashQuote } from '../lib/bash-commands.mjs';
function run(script) {
 return new Promise((resolve,reject)=>{
  const p=spawn('bash',['-c','curl() { printf "%s\\0" "$@"; }; '+script]);
  const chunks=[];p.stdout.on('data',d=>chunks.push(d));p.on('error',reject);p.on('close',code=>code ? reject(new Error('bash failed '+code)) : resolve(Buffer.concat(chunks).toString().split('\0').slice(0,-1)));
 });
}
test('upload preserves and URL encodes spaces, quotes, percent, Unicode and shell syntax',async()=>{
 const name="report's 50% café $(touch NEVER).zip";
 const path='/tmp/'+name;
 const command=bashCommands('https://send.example','test').upload.replace("'/path/to/your-file.zip'",bashQuote(path));
 const args=await run(command);
 assert.ok(args.includes('https://send.example/api/files/test'));
 assert.ok(args.includes('@'+path));
 const header=args.find(x=>x.startsWith('X-File-Name: '));
 assert.equal(decodeURIComponent(header.slice(13)),name);
});
test('download quotes filename literally and stays in current directory',async()=>{
 const name="-report's $(echo hello); café.zip";
 const args=await run(bashCommands('https://send.example','test',name).download);
 assert.ok(args.includes('./'+name));assert.ok(args.includes('https://send.example/api/files/test/download'));
 assert.ok(args.includes('--fail'));
});
