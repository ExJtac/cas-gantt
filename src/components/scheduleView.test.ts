import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTask,newProject} from '../domain';
import {calculate} from '../../packages/scheduling-engine';
import {matchesFocus,visibleSelection,timelineRange,timelineTicks,reviewSchedule} from './scheduleView';

function fixture() {
  const p = newProject('Review fixture');
  p.tasks = [
    {...makeTask('s1','Prepare'),id:'prepare',start:'2026-11-02',duration:2},
    {...makeTask('s1','Install'),id:'install',duration:2,dependencies:[{taskId:'prepare',relation:'FS' as const,lag:0}]},
    {...makeTask('s1','Waiting for permit'),id:'held',hold:'Permit approval required'},
    {...makeTask('s1','Needs planning'),id:'undated'},
  ];
  return p;
}

test('focus distinguishes held work from work needing a date and excludes finished/archive summaries', () => {
  const tasks = calculate(fixture()).tasks;
  assert.equal(matchesFocus(tasks[2],'blocked','2026-11-10'),true);
  assert.equal(matchesFocus(tasks[2],'unscheduled','2026-11-10'),false);
  assert.equal(matchesFocus(tasks[3],'unscheduled','2026-11-10'),true);
  assert.equal(matchesFocus(tasks[0],'overdue','2026-11-10'),true);
  assert.equal(matchesFocus(tasks[0],'overdue',tasks[0].finish!),false);
  for (const change of [{progress:100},{status:'Completed'},{actualFinish:'2026-11-03'},{archived:true},{kind:'summary' as const}]) {
    assert.equal(matchesFocus({...tasks[0],...change},'overdue','2026-11-10'),false);
    assert.equal(matchesFocus({...tasks[0],...change},'critical','2026-11-10'),false);
  }
});

test('filtered-out selections cannot be used by a later bulk action', () => {
  const selected = new Set(['visible','hidden','removed']);
  assert.deepEqual([...visibleSelection(selected,[{id:'visible'},{id:'other'}])],['visible']);
  assert.deepEqual([...selected],['visible','hidden','removed']);
});

test('timeline can reach today outside an old schedule without mutating its dates', () => {
  const dates=['2024-01-02','2024-01-05'];
  const normal=timelineRange(dates,'2026-11-28');
  assert.equal(normal.totalDays,14);
  const jumped=timelineRange(dates,'2026-11-28','2026-11-28');
  assert.ok(jumped.totalDays>1000);
  assert.deepEqual(dates,['2024-01-02','2024-01-05']);
  assert.equal(timelineRange([],'2026-11-28').origin,'2026-11-25');
});

test('fit timeline uses readable monthly or yearly labels instead of a label per day', () => {
  const monthly=timelineTicks('2026-01-01',0,365,2);
  assert.equal(monthly.length,12);
  assert.equal(monthly[0].label,'2026-01');
  const yearly=timelineTicks('2020-01-01',0,3653,.2);
  assert.equal(yearly.length,10);
  assert.equal(yearly[0].label,'2020');
});

test('review ignores object-key order and reports only the changed task and affected successors', () => {
  const p=fixture(), reordered=structuredClone(p);
  reordered.tasks=reordered.tasks.map(t=>Object.fromEntries(Object.entries(t).reverse()) as typeof t);
  assert.equal(reviewSchedule(p,reordered).changed.length,0);
  const next=structuredClone(p);next.tasks[0].duration=3;
  const review=reviewSchedule(p,next);
  assert.deepEqual(review.changed.map(c=>c.task.id),['prepare','install']);
  assert.equal(review.delayed,2);
  assert.equal(review.beforeFinish,'2026-11-05');
  assert.equal(review.afterFinish,'2026-11-06');
});

test('review explains new holds, new tasks and removed tasks without losing undated work', () => {
  const p=fixture(), next=structuredClone(p);
  next.tasks[0].hold='Review the support design';next.tasks=next.tasks.filter(t=>t.id!=='undated');
  next.tasks.push({...makeTask('s1','New work'),id:'new'});
  const review=reviewSchedule(p,next);
  assert.equal(review.newlyBlocked,2);
  assert.equal(review.afterFinish,null);
  assert.equal(review.removed[0].id,'undated');
  assert.deepEqual(review.changed.find(c=>c.task.id==='new')?.fields,['New task']);
});

test('a new project review never presents the current project as being removed', () => {
  const before=fixture(), after=fixture();
  const review=reviewSchedule(before,after);
  assert.equal(review.removed.length,0);
  assert.equal(review.beforeFinish,null);
  assert.equal(review.changed.length,after.tasks.length);
  assert.ok(review.changed.every(c=>!c.old));
});
