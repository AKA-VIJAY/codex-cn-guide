'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {shiftSrt,parseTime} = require('../src/shift.cjs');
const sample = fs.readFileSync(path.join(__dirname,'../fixtures/sample.srt'),'utf8');
const expected = fs.readFileSync(path.join(__dirname,'../fixtures/expected-plus-500.srt'),'utf8');
const cue = (a,b,text='示例') => '1\n'+a+' --> '+b+'\n'+text+'\n';
test('positive offset changes both timestamps and preserves body',()=>assert.equal(shiftSrt(sample,500),expected));
test('negative offset changes both timestamps',()=>assert.equal(shiftSrt(cue('00:00:02,000','00:00:03,500'),-500),cue('00:00:01,500','00:00:03,000')));
test('millisecond carry retains duration',()=>assert.equal(shiftSrt(cue('00:00:59,950','00:01:00,250'),100),cue('00:01:00,050','00:01:00,350')));
test('zero offset accepts BOM and CRLF and normalizes line endings',()=>assert.equal(shiftSrt('\uFEFF'+sample.replace(/\n/g,'\r\n'),0),sample));
test('timestamp-looking text is not modified',()=>assert.equal(shiftSrt(cue('00:00:01,000','00:00:02,000','00:00:05,000 --> 00:00:06,000'),0),cue('00:00:01,000','00:00:02,000','00:00:05,000 --> 00:00:06,000')));
test('negative resulting start rejected',()=>assert.throws(()=>shiftSrt(cue('00:00:00,100','00:00:01,000'),-200),/outside supported range/));
test('overflow of shifted end rejected',()=>assert.throws(()=>shiftSrt(cue('99:59:58,500','99:59:59,500'),500),/outside supported range/));
test('malformed timestamp rejected',()=>assert.throws(()=>parseTime('00:60:00,000'),/Invalid timestamp/));
test('invalid reversed input cue rejected',()=>assert.throws(()=>shiftSrt(cue('00:00:02,000','00:00:01,000'),0),/later than start/));
test('fractional offset rejected',()=>assert.throws(()=>shiftSrt(sample,0.5),/integer milliseconds/));
test('CLI writes expected output and keeps original unchanged',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'srt-shift-'));
 try{
  const input=path.join(tmp,'in.srt'),out=path.join(tmp,'out.srt');
  fs.writeFileSync(input,sample);
  const run=spawnSync(process.execPath,[path.join(__dirname,'../src/cli.cjs'),input,'500',out],{encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.equal(fs.readFileSync(input,'utf8'),sample);
  assert.equal(fs.readFileSync(out,'utf8'),expected);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('CLI refuses to overwrite an existing file',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'srt-shift-'));
 try{
  const input=path.join(tmp,'in.srt');
  fs.writeFileSync(input,sample);
  const run=spawnSync(process.execPath,[path.join(__dirname,'../src/cli.cjs'),input,'500',input],{encoding:'utf8'});
  assert.notEqual(run.status,0);
  assert.equal(fs.readFileSync(input,'utf8'),sample);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
