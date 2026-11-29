import test from 'node:test';
import assert from 'node:assert/strict';
import {newProject,makeTask,baseline} from '../../src/domain';
import {calculate,materialize} from '../scheduling-engine';
import {importPreview,guessMapping,parsePredecessors,columns} from './tableImport';
import {exportCsv,exportXlsx,readTable,parseCsv} from './index';

test('common spreadsheet headers map to stable fields without guessing finish dates',()=>{
  assert.deepEqual(guessMapping(['Task ID','Task Name','Start Date','Duration (days)','Predecessors','Finish']),{'Task ID':'id','Task Name':'title','Start Date':'start','Duration (days)':'duration','Predecessors':'dependencies',Finish:''});
});

test('predecessors preserve all four relations, signed fractional units and exact IDs',()=>{
  const ids=new Set(['12','18','design','permit','task FS']);
  assert.deepEqual(parsePredecessors('12FS+2d; 18SS-4h, design FF+30m; permit SF-0.5d',ids),[
    {taskId:'12',relation:'FS',lag:2,unit:'days'}, {taskId:'18',relation:'SS',lag:-4,unit:'hours'},
    {taskId:'design',relation:'FF',lag:30,unit:'minutes'}, {taskId:'permit',relation:'SF',lag:-.5,unit:'days'},
  ]);
  assert.deepEqual(parsePredecessors('task FS',ids),[{taskId:'task FS',relation:'FS',lag:0}]);
  assert.deepEqual(parsePredecessors('[{"taskId":"12","relation":"FS","lag":0}]',ids),[{taskId:'12',relation:'FS',lag:0}]);
  assert.throws(()=>parsePredecessors('12FS+2',ids),/signed lag/);
});

test('forward links calculate through holidays and a hold still blocks its successors',()=>{
  const p=newProject('Import');p.calendar.holidays=['2026-11-26','2026-11-27'];
  const table=[['Task ID','Task Name','Start Date','Duration (days)','Predecessors','section','hold'],
    ['2','Install','','2','1FS','Section 1',''],['1','Prepare','2026-11-25','1','','Section 1',''],
    ['3','Permit','','0','','Section 1','Approval required'],['4','Gated work','','1','3','','']];
  const r=importPreview(p,table,guessMapping(table[0]));assert.deepEqual(r.errors,[]);
  const byId=new Map(r.scheduled.map(t=>[t.id,t]));assert.equal(byId.get('2')?.start,'2026-11-30');assert.equal(byId.get('2')?.finish,'2026-12-01');
  assert.equal(byId.get('4')?.start,null);assert.match(byId.get('4')?.blocked||'',/Waiting/);assert.equal(p.tasks.length,0);
});

test('hour and minute links match direct engine inputs with every dependency relation',()=>{
  for(const relation of ['FS','SS','FF','SF'] as const){
    const p=newProject('Relations');const table=[['id','title','start','durationMinutes','dependencies'],['A','Anchor','2026-11-02','480',''],['B','Successor','','120',`A ${relation}-30m`]];
    const r=importPreview(p,table,guessMapping(table[0]));assert.deepEqual(r.errors,[]);
    const expected={...p,tasks:[{...makeTask('s1','Anchor'),id:'A',start:'2026-11-02',durationMinutes:480},{...makeTask('s1','Successor'),id:'B',durationMinutes:120,dependencies:[{taskId:'A',relation,lag:-30,unit:'minutes' as const}]}]};
    const select=(tasks:ReturnType<typeof calculate>['tasks'])=>tasks.map(t=>[t.id,t.start,t.startMinute,t.finish,t.finishMinute]);
    assert.deepEqual(select(r.scheduled),select(calculate(expected).tasks));
  }
});

test('invalid dates, malformed links and unknown IDs report their source row and column',()=>{
  const p=newProject('Errors'), table=[['id','title','start','dependencies'],['A','Bad date','2026-02-30',''],['B','Bad lag','','A FS+2'],['C','Missing','','99']];
  const r=importPreview(p,table,guessMapping(table[0]));
  assert.ok(r.errors.some(e=>e.row===2&&e.column==='start'));assert.ok(r.errors.some(e=>e.row===3&&e.column==='dependencies'));assert.ok(r.errors.some(e=>e.row===4&&e.message.includes('99')));assert.equal(p.tasks.length,0);
});

test('cycles and self-links block preview while duplicate mapped columns never silently overwrite',()=>{
  const p=newProject('Validation');let table=[['id','title','dependencies'],['A','A','B'],['B','B','A']];
  assert.ok(importPreview(p,table,guessMapping(table[0])).errors.some(e=>/cycle/i.test(e.message)));
  table=[['id','title','dependencies'],['A','A','A']];assert.ok(importPreview(p,table,guessMapping(table[0])).errors.some(e=>e.row===2&&/itself/.test(e.message)));
  table=[['id','title','Task Name'],['A','First','Second']];assert.ok(importPreview(p,table,guessMapping(table[0])).errors.some(e=>e.row===1));
  assert.ok(importPreview(p,[],{}).errors.length);
});

test('keep-last duplicate policy takes one whole row and reports unique additions/updates',()=>{
  const p=newProject('Duplicate');p.tasks=[{...makeTask('s1','Existing'),id:'B'}];
  const table=[['id','title','owner'],['A','First','Crew A'],['A','Last',''],['B','Existing edited','Crew B']];
  const r=importPreview(p,table,guessMapping(table[0]),'replace');assert.deepEqual(r.errors,[]);assert.equal(r.added,1);assert.equal(r.updated,1);assert.equal(r.project.tasks.find(t=>t.id==='A')?.owner,'');assert.equal(r.rows.find(t=>t.id==='A')?.row,3);
  assert.equal(importPreview(p,table,guessMapping(table[0]),'skip').project.tasks.find(t=>t.id==='A')?.title,'First');
});

test('days edits clear minute overrides while unmapped holds, actuals and baselines survive',()=>{
  const p=newProject('Update');p.tasks=[{...makeTask('s1','Work'),id:'A',start:'2026-11-02',durationMinutes:60,actualStart:'2026-11-02',hold:'Approval required'}];p.baselines=[baseline(p,'Original','QA','Import preservation')];
  const table=[['id','duration'],['A','3']];const r=importPreview(p,table,guessMapping(table[0]));assert.deepEqual(r.errors,[]);assert.equal(r.project.tasks[0].durationMinutes,undefined);assert.equal(r.project.tasks[0].hold,'Approval required');assert.equal(r.project.tasks[0].actualStart,'2026-11-02');assert.deepEqual(r.project.baselines,p.baselines);
});

test('blank CSV records retain row attribution and tab-delimited quoted cells parse intact',()=>{
  const table=parseCsv('id,title,start\nA,First,2026-11-02\n\nB,Invalid,2026-02-30');
  const r=importPreview(newProject('Rows'),table,guessMapping(table[0]));
  assert.ok(r.errors.some(e=>e.row===4&&e.column==='start'));
  assert.deepEqual(parseCsv('Task ID\tTask Name\nA\t"Name with\ta tab"','\t'),[['Task ID','Task Name'],['A','Name with\ta tab']]);
});

test('blank worksheet rows retain error locations from the source workbook',async()=>{
  const {default:ExcelJS}=await import('exceljs');const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Schedule');
  sheet.addRow(['id','title','start']);sheet.getRow(5).values=['A','Invalid','2026-02-30'];
  const bytes=new Uint8Array(await book.xlsx.writeBuffer());const table=await readTable(bytes.buffer as ArrayBuffer,'rows.xlsx');
  const r=importPreview(newProject('Rows'),table,guessMapping(table[0]));assert.ok(r.errors.some(e=>e.row===5&&e.column==='start'));
});

test('a realistic 1000-task CSV/XLSX exchange preserves IDs, dependencies, dates and holds',async()=>{
  const p=newProject('Campus rollout');p.calendar.holidays=['2026-11-26','2026-11-27','2026-12-25'];p.sections.push({id:'future',name:'Future buildings',released:false});
  const table=[['Task ID','Task Name','Start Date','Duration (days)','Predecessors','Section','hold']];
  for(let i=0;i<1000;i++){const block=i%10;table.push([String(i+1),'Building '+Math.floor(i/10)+' phase '+block,block===0?'2026-11-23':'','2',block?`${i}FS`:'',i>=900?'Future buildings':'Section 1',i%100===5?'Inspection approval required':'']);}
  const imported=importPreview(p,table,guessMapping(table[0]));assert.deepEqual(imported.errors,[]);assert.equal(imported.added,1000);assert.equal(imported.scheduled.filter(t=>t.section==='future'&&t.start!==null).length,0);
  const scheduled={...imported.project,tasks:materialize(imported.project)};
  const csvTable=parseCsv(exportCsv(scheduled,'schedule'));
  const bytes=await exportXlsx(scheduled,'schedule');const xlsxTable=await readTable(bytes.buffer as ArrayBuffer,'rollout.xlsx');
  const projection=(project:typeof p)=>calculate(project).tasks.map(t=>({id:t.id,start:t.start,finish:t.finish,blocked:t.blocked,dependencies:t.dependencies}));
  for(const rows of [csvTable,xlsxTable]){const r=importPreview({...p,tasks:[]},rows,guessMapping(rows[0]));assert.deepEqual(r.errors,[]);assert.equal(r.project.tasks.length,1000);assert.deepEqual(projection(r.project),projection(scheduled));}
});
