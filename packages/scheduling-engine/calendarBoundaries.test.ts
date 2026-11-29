import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,at,materialize,type Calendar} from './index';
import {newProject,makeTask,baseline} from '../../src/domain';
import {exportCsv,exportXlsx,parseCsv,readTable} from '../reporting';
import {workerCalculation} from '../../server/jobs';

const nightProject=()=>{
 const p=newProject('Night installation');p.calendar.shifts=[{start:960,end:1440}];
 p.tasks=[{...makeTask('s1','Building'),id:'building',kind:'summary'},{...makeTask('s1','Night phase'),id:'phase',kind:'summary',parentId:'building'},{...makeTask('s1','Install overnight'),id:'night',parentId:'phase',start:'2026-11-23',duration:1,constraint:{type:'finishNoLater',date:'2026-11-23'}}];return p;
};

test('automatic start-no-earlier constraints use the next available shift in the task calendar',()=>{
 const cases:{calendar:Calendar;expected:string;minute:number}[]=[
  {calendar:{workdays:[1,2,3,4,5],holidays:[]},expected:'2026-11-30',minute:480},
  {calendar:{workdays:[1,2,3,4,5],holidays:['2026-11-30'],blackouts:[{start:'2026-12-01',finish:'2026-12-02'}]},expected:'2026-12-03',minute:480},
  {calendar:{workdays:[1,2,3,4,5],holidays:[],exceptions:[{date:'2026-11-28',shifts:[{start:600,end:720}]}]},expected:'2026-11-28',minute:600},
  {calendar:{workdays:[2,6],holidays:[],shifts:[{start:840,end:1080}]},expected:'2026-11-28',minute:840},
 ];
 for(const {calendar,expected,minute} of cases){const p=newProject('Start constraint');p.calendars=[{...calendar,id:'crew',name:'Crew'}];p.tasks=[{...makeTask('s1','Install'),id:'work',calendarId:'crew',constraint:{type:'startNoEarlier',date:'2026-11-28'}}];const t=calculate(p).tasks[0];assert.equal(t.start,expected);assert.equal(t.startMinute,minute);}
});

test('calendar constraints preserve manual/hard choices and never release held work',()=>{
 const p=newProject('Constraint controls');p.tasks=[
  {...makeTask('s1','Manual'),id:'manual',start:'2026-11-27',mode:'manual',constraint:{type:'startNoEarlier',date:'2026-11-28'}},
  {...makeTask('s1','Hard'),id:'hard',constraint:{type:'mustStart',date:'2026-11-28'}},
  {...makeTask('s1','Held'),id:'held',hold:'Approval needed',constraint:{type:'startNoEarlier',date:'2026-11-28'}},
 ];const r=calculate(p);assert.equal(r.tasks[0].start,'2026-11-27');assert.ok(r.tasks[0].issues!.length);assert.equal(r.tasks[1].start,'2026-11-28');assert.equal(r.tasks[2].start,null);
 p.calendar.nonworkingPolicy='preserve';p.tasks=[{...makeTask('s1','Entered date'),id:'preserve',start:'2026-11-28'}];assert.equal(calculate(p).tasks[0].start,'2026-11-28');
 p.sections[0].released=false;assert.equal(calculate(p).tasks[0].start,null);
});

test('midnight finishes agree across nested summaries, project finish and finish-no-later warnings',()=>{
 const p=nightProject(),r=calculate(p);assert.deepEqual(r.tasks.map(t=>t.finish),['2026-11-23','2026-11-23','2026-11-23']);assert.equal(r.projectFinish,'2026-11-23');assert.deepEqual(r.warnings,[]);assert.equal(r.tasks[2].earlyFinish,at('2026-11-24'));assert.equal(r.tasks[2].totalFloatMinutes,0);
 p.tasks.push({...makeTask('s1','Following night'),id:'next',dependencies:[{taskId:'night',relation:'FS',lag:0}]});const next=calculate(p).tasks.at(-1)!;assert.equal(next.start,'2026-11-24');assert.equal(next.startMinute,960);assert.equal(next.finish,'2026-11-24');
 p.tasks[2].duration=2;assert.match(calculate(p).warnings.join(' '),/Finish no later/);
});

test('a midnight milestone stays on its actual date even when work ends at the same instant',()=>{
 const p=nightProject();p.calendar={workdays:[0,1,2,3,4,5,6],holidays:[],shifts:[{start:0,end:1440}]};p.tasks[2]={...p.tasks[2],startMinute:0};p.tasks.push({...makeTask('s1','Handover'),id:'handover',parentId:'phase',kind:'milestone',milestone:true,duration:0,start:'2026-11-24',startMinute:0});const r=calculate(p);assert.equal(r.tasks[2].finish,'2026-11-23');assert.equal(r.tasks[3].finish,'2026-11-24');assert.equal(r.tasks[0].finish,'2026-11-24');assert.equal(r.projectFinish,'2026-11-24');
});

test('midnight forecasts flow into new baselines and CSV/XLSX without changing existing snapshots',async()=>{
 const p=nightProject();const captured=baseline(p,'Night contract');assert.ok(captured.tasks.every(t=>t.finish==='2026-11-23'));p.baselines=[captured];const snapshot=JSON.stringify(captured);p.tasks[2].duration=2;calculate(p);assert.equal(JSON.stringify(p.baselines[0]),snapshot);p.tasks[2].duration=1;
 const csv=parseCsv(exportCsv(p,'schedule')),xlsxBytes=await exportXlsx(p,'schedule'),xlsx=await readTable(xlsxBytes.buffer as ArrayBuffer,'night.xlsx');for(const table of [csv,xlsx]){const finish=table[0].indexOf('finish');assert.ok(table.slice(1).every(row=>row[finish]==='2026-11-23'));}
});

test('1000 night-shift tasks retain correct boundaries through worker scheduling and materialization',async()=>{
 const p=newProject('Campus night rollout');p.calendar={workdays:[1,2,3,4,5],holidays:['2026-11-26','2026-11-27'],shifts:[{start:960,end:1440}]};p.tasks=Array.from({length:1000},(_,i)=>({...makeTask('s1','Building '+Math.floor(i/10)+' phase '+i%10),id:String(i),start:i%10===0?'2026-11-23':null,dependencies:i%10?[{taskId:String(i-1),relation:'FS' as const,lag:0}]:[]}));const r=calculate(p);assert.equal(r.projectFinish,'2026-12-08');assert.ok(r.tasks.every(t=>t.finish===t.start));assert.deepEqual((await workerCalculation(p)).result,r);assert.deepEqual(calculate({...p,tasks:materialize(p)}),r);
});
