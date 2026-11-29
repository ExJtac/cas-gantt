import test from 'node:test';
import assert from 'node:assert/strict';
import {newProject,makeTask,parseProject} from '../domain';
import {predecessorChoices,searchPredecessors,describeDependency} from './predecessorChoices';

test('predecessor choices explain self, transitive cycle, group, archived and duplicate exclusions',()=>{
 const p=newProject('Link selection');p.tasks=[{...makeTask('s1','First'),id:'a',start:'2026-11-23'},{...makeTask('s1','Current'),id:'b',dependencies:[{taskId:'a',relation:'FS',lag:0}]},{...makeTask('s1','Next'),id:'c',dependencies:[{taskId:'b',relation:'FS',lag:0}]},{...makeTask('s1','Later'),id:'d',dependencies:[{taskId:'c',relation:'SS',lag:0}]},{...makeTask('s1','Group'),id:'group',kind:'summary'},{...makeTask('s1','Archived'),id:'old',archived:true},{...makeTask('s1','Independent'),id:'free',start:'2026-11-23'}];
 const before=JSON.stringify(p),choices=predecessorChoices(p,p.tasks[1]);const reason=(id:string)=>choices.find(c=>c.task.id===id)!.reason;
 assert.match(reason('a')!,/Already linked/);assert.match(reason('b')!,/itself/);assert.match(reason('c')!,/circle/);assert.match(reason('d')!,/circle/);assert.match(reason('group')!,/individual/);assert.match(reason('old')!,/Archived/);assert.equal(reason('free'),null);assert.equal(JSON.stringify(p),before);
 const replacement=predecessorChoices(p,p.tasks[1],0);assert.equal(replacement.find(c=>c.task.id==='a')!.reason,null);
 for(const choice of choices.filter(c=>!c.reason)){const candidate={...p,tasks:p.tasks.map(t=>t.id==='b'?{...t,dependencies:[...t.dependencies,{taskId:choice.task.id,relation:'FS' as const,lag:0}]}:t)};assert.doesNotThrow(()=>parseProject(candidate));}
 assert.ok(predecessorChoices(p,{...p.tasks[1],kind:'summary'}).every(c=>c.reason));
});

test('search disambiguates repeated names using section, crew, WBS and exact task IDs',()=>{
 const p=newProject('Names');p.sections.push({id:'s2',name:'Second floor',released:true});p.tasks=[{...makeTask('s1','Install outlets'),id:'outlet-one',owner:'Crew Red'},{...makeTask('s2','Install outlets'),id:'outlet-two',owner:'Crew Blue'}];const current={...makeTask('s1','New task'),id:'new'};const choices=predecessorChoices(p,current);
 assert.equal(searchPredecessors(choices,'  OUTLETS blue ')[0].task.id,'outlet-two');assert.equal(searchPredecessors(choices,'second floor')[0].task.id,'outlet-two');assert.equal(searchPredecessors(choices,'outlet-one')[0].wbs,'1');assert.equal(searchPredecessors(choices,'2')[0].task.id,'outlet-two');assert.equal(searchPredecessors(choices,'missing').length,0);
});

test('held and unreleased work remain selectable without approving or scheduling them',()=>{
 const p=newProject('Held links');p.sections.push({id:'future',name:'Future',released:false});p.tasks=[{...makeTask('s1','Permit'),id:'permit',hold:'Approval needed'},{...makeTask('future','Future work'),id:'future'}];const current={...makeTask('s1','New task'),id:'new'};
 assert.ok(predecessorChoices(p,current).every(c=>c.reason===null));assert.equal(p.tasks[0].hold,'Approval needed');assert.equal(p.sections[1].released,false);
});

test('connection explanations cover all four relations and fractional overlap in the selected unit',()=>{
 assert.equal(describeDependency({taskId:'a',relation:'FS',lag:0},'Preparation'),'This task can start when Preparation finishes.');
 assert.equal(describeDependency({taskId:'a',relation:'SS',lag:2,unit:'hours'},'Preparation'),'This task can start 2 working hours after Preparation starts.');
 assert.equal(describeDependency({taskId:'a',relation:'FF',lag:-.5,unit:'days'},'Inspection'),'This task can finish 0.5 workdays before Inspection finishes.');
 assert.equal(describeDependency({taskId:'a',relation:'SF',lag:1,unit:'minutes'},'Handover'),'This task can finish 1 working minute after Handover starts.');
});

test('a 1000-task schedule finds distant tasks and excludes every downstream task from circular linking',()=>{
 const p=newProject('Campus');p.tasks=Array.from({length:1000},(_,i)=>({...makeTask('s1','Phase '+String(i+1).padStart(4,'0')),id:'task-'+i,dependencies:i?[{taskId:'task-'+(i-1),relation:'FS' as const,lag:0}]:[]}));
 const choices=predecessorChoices(p,p.tasks[499]);assert.equal(choices.length,1000);assert.equal(choices.filter(c=>!c.reason).length,498);assert.match(searchPredecessors(choices,'Phase 1000')[0].reason!,/circle/);assert.equal(searchPredecessors(choices,'Phase 0001')[0].reason,null);
 const newTask={...makeTask('s1','New phase'),id:'new'};assert.equal(searchPredecessors(predecessorChoices(p,newTask),'Phase 1000')[0].reason,null);
});
