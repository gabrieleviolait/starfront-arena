import test from 'node:test';
import assert from 'node:assert/strict';
import {frameSummary,createLocalBenchmark} from '../public/performance-benchmark.js';
test('FPS and one percent low derive from raw frame intervals',()=>{
 const samples=Array.from({length:100},(_,i)=>({interval:i===99?100:10,cpuMs:3,draws:20,triangles:15000}));
 const s=frameSummary(samples);
 assert.equal(s.meanFrameMs,10.9);assert.equal(s.onePercentLowFps,10);
 assert.equal(s.fps,91.743);assert.equal(s.p95FrameMs,10);assert.equal(s.meanMainDraws,20);
 assert.equal(s.meshBufferBytes,null);
});
test('local benchmark bounds memory and separates scenes and pause gaps',()=>{
 const b=createLocalBenchmark(2),info={map:'space',mode:'free',renderer:'webgl',quality:'high',cpuMs:1,meshBytes:100};
 for(let i=0;i<5;i++)b.record(i*10,info);
 assert.equal(b.report().samples,2);assert.equal(b.report().fps,100);
 b.pause();b.record(5000,info);assert.equal(b.report().fps,100);
 b.record(5010,{...info,map:'carrier'});assert.equal(b.report().samples,0);
 b.record(5030,{...info,map:'carrier'});assert.equal(b.report().fps,50);
 b.stop();b.record(5040,info);assert.equal(b.report().samples,1);
});

test('benchmark separates FPS caps and counts work from non-rendered callbacks',()=>{
 const b=createLocalBenchmark(),info={map:'arctic',mode:'online',renderer:'webgl',quality:'high',fpsLimit:60,cpuMs:3};
 b.record(0,info);b.record(1000/60,info);
 assert.equal(b.report().context.fpsLimit,60);assert.equal(b.report().mainThreadMsPerSecond,180);
 b.record(30,{...info,fpsLimit:120});assert.equal(b.report().samples,0);
});

test('benchmark exposes actual and equivalent unindexed geometry bytes',()=>{
 const b=createLocalBenchmark(),info={map:'space',mode:'online',renderer:'webgl',quality:'high',meshBytes:120,originalMeshBytes:200,indexedMeshCount:2};
 b.record(0,info);b.record(10,info);const report=b.report();
 assert.equal(report.meshBufferBytes,120);assert.equal(report.unindexedMeshBufferBytes,200);assert.equal(report.indexedMeshCount,2);
});
