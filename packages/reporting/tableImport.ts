import {calculate, type Dependency} from '../scheduling-engine';
import {makeTask,parseProject,taskSchema,type Project,type Task} from '../../src/domain';

export const columns=['id','title','section','parentId','kind','owner','status','start','duration','durationMinutes','startMinute','actualStart','actualFinish','progress','hours','mode','workType','calendarId','hold','notes','trade','quantity','unit','dependencies','tags'] as const;
export type Column=typeof columns[number];
const normalizeHeader=(value:string)=>value.replace(/^\uFEFF/,'').trim().toLowerCase().replace(/[\s_-]+/g,'');
const aliases:Record<string,Column>={taskid:'id',taskname:'title',name:'title',startdate:'start',forecaststart:'start',durationdays:'duration','duration(workdays)':'duration','duration(days)':'duration',durationworkdays:'duration',predecessors:'dependencies',predecessor:'dependencies',crew:'owner',assignee:'owner',percentcomplete:'progress','%complete':'progress',actualstartdate:'actualStart',actualfinishdate:'actualFinish',parenttaskid:'parentId',sectionname:'section'};

export function guessMapping(headers:string[]) {
  return Object.fromEntries(headers.map(h=>[h,columns.find(c=>normalizeHeader(c)===normalizeHeader(h))||aliases[normalizeHeader(h)]||'']));
}

/** Task IDs are identities, never spreadsheet row positions. JSON remains lossless. */
export function parsePredecessors(value:string,knownIds:Set<string>):Dependency[] {
  if(!value.trim())return [];
  if(value.trim().startsWith('['))return taskSchema.shape.dependencies.parse(JSON.parse(value));
  if(knownIds.has(value.trim()))return [{taskId:value.trim(),relation:'FS',lag:0}];
  return value.split(/[;,]/).map(part=>{
    const token=part.trim();
    if(!token)throw new Error('Empty predecessor. Separate task IDs with semicolons, for example A FS+2d; B SS-4h.');
    if(knownIds.has(token))return {taskId:token,relation:'FS' as const,lag:0};
    const suffix='(FS|SS|FF|SF)(?:\\s*([+-])\\s*(\\d+(?:\\.\\d+)?)\\s*(d|h|m|days?|hours?|minutes?))?';
    const match=token.match(new RegExp('^(.+?)\\s+'+suffix+'$','i'))||token.match(new RegExp('^(\\d+)'+suffix+'$','i'));
    if(!match){if(/[\s]|(?:FS|SS|FF|SF)[+-]/i.test(token))throw new Error('Use task ID plus FS/SS/FF/SF and signed lag with d, h or m; for example A FS+2d.');return {taskId:token,relation:'FS' as const,lag:0};}
    const lag=match[3]?(match[3]==='-'?-1:1)*Number(match[4]):0;
    const unit=match[5]?.toLowerCase().startsWith('h')?'hours':match[5]?.toLowerCase().startsWith('m')?'minutes':'days';
    return {taskId:match[1].trim(),relation:match[2].toUpperCase() as Dependency['relation'],lag,...(match[3]?{unit}: {})} as Dependency;
  });
}

export function importPreview(p:Project,table:string[][],mapping:Record<string,string>,duplicates:'error'|'skip'|'replace'='error') {
  const errors:{row:number;column:string;message:string}[]=[], next=structuredClone(p);
  const imported=new Map<string,{row:number;values:Record<string,string>}>();
  const header=table[0]||[],mapped=header.map(h=>mapping[h]||'');
  const resultRows:{row:number;id:string;action:'add'|'update'}[]=[];
  const result=()=>({project:next,errors,added:resultRows.filter(r=>r.action==='add').length,updated:resultRows.filter(r=>r.action==='update').length,rows:resultRows,scheduled:[] as ReturnType<typeof calculate>['tasks']});
  if(!header.length){errors.push({row:1,column:'headers',message:'The spreadsheet is empty. Include a header row and task rows.'});return result();}
  for(let i=0;i<header.length;i++)if(mapped[i]){
    if(!columns.includes(mapped[i] as Column))errors.push({row:1,column:header[i],message:'Unknown destination column.'});
    if(mapped.indexOf(mapped[i])!==i)errors.push({row:1,column:header[i],message:'More than one incoming column maps to '+mapped[i]+'. Keep one and ignore the other.'});
  }
  if(!mapped.some(Boolean))errors.push({row:1,column:'headers',message:'Map at least one column before importing.'});
  if(errors.length)return result();
  for(let i=1;i<table.length;i++){
    if(table[i].every(v=>!v.trim()))continue;
    if(table[i].length>header.length){errors.push({row:i+1,column:'row',message:'This row has more cells than the header. Quote commas inside CSV values.'});continue;}
    const values:Record<string,string>={};
    mapped.forEach((key,j)=>{if(key)values[key]=(table[i][j]||'').trim();});
    const id=values.id||crypto.randomUUID();
    if(imported.has(id)){if(duplicates==='skip')continue;if(duplicates==='error'){errors.push({row:i+1,column:'id',message:'Duplicate task ID in import.'});continue;}}
    imported.set(id,{row:i+1,values});
  }
  const positions=new Map(next.tasks.map((t,i)=>[t.id,i]));
  const knownIds=new Set([...positions.keys(),...imported.keys()]);
  for(const [id,{row,values}] of imported){
    const position=positions.get(id),current=position===undefined?undefined:next.tasks[position];
    const task:Task={...(current||makeTask(p.sections[0].id)),id};
    if(!current&&!values.title){errors.push({row,column:'title',message:'New tasks need a task name. Map the title column.'});continue;}
    const beforeErrors=errors.length;
    for(const [key,value] of Object.entries(values)){
      try{
        if(key==='id')continue;
        if(!value&&['kind','mode','workType'].includes(key))continue;
        if(['duration','durationMinutes','startMinute','progress','hours','quantity'].includes(key)){
          if(!value)continue;
          const n=Number(value);if(!Number.isFinite(n))throw new Error('Expected a number.');
          (task as any)[key]=n;
        }else if(['start','actualStart','actualFinish','parentId'].includes(key))(task as any)[key]=value||null;
        else if(key==='dependencies')task.dependencies=parsePredecessors(value,knownIds);
        else if(key==='tags')task.tags=value?JSON.parse(value):[];
        else if(key==='section'){
          const exact=p.sections.find(s=>s.id===value),names=p.sections.filter(s=>s.name===value);
          if(!value)task.section=current?.section||p.sections[0].id;
          else if(exact)task.section=exact.id;
          else if(names.length===1)task.section=names[0].id;
          else throw new Error(names.length?'Section name is ambiguous; use its ID.':'Unknown section. Use an existing section name or ID.');
        }else (task as any)[key]=value;
      }catch(e){errors.push({row,column:key,message:e instanceof SyntaxError?'Invalid JSON. Tags use ["tag"]; predecessors also accept A FS+2d.':(e as Error).message});}
    }
    // A days edit must not leave an old minute override silently controlling the task.
    if(values.duration&&!values.durationMinutes)delete task.durationMinutes;
    task.milestone=task.kind==='milestone'||(task.durationMinutes!==undefined?task.durationMinutes===0:task.duration===0);
    if(task.milestone)task.duration=0;
    const checked=taskSchema.safeParse(task);
    if(!checked.success)for(const issue of checked.error.issues)errors.push({row,column:String(issue.path[0]||'task'),message:issue.message});
    else for(const dependency of checked.data.dependencies){
      if(!knownIds.has(dependency.taskId))errors.push({row,column:'dependencies',message:'Unknown predecessor ID: '+dependency.taskId+'. Use the Task ID, not its row number.'});
      if(dependency.taskId===id)errors.push({row,column:'dependencies',message:'A task cannot depend on itself.'});
    }
    if(errors.length>beforeErrors||!checked.success)continue;
    if(position===undefined){positions.set(id,next.tasks.length);next.tasks.push(checked.data);}else next.tasks[position]=checked.data;
    resultRows.push({row,id,action:current?'update':'add'});
  }
  if(!imported.size&&!errors.length)errors.push({row:2,column:'row',message:'No task rows found.'});
  if(!errors.length)try{parseProject(next);}catch(e){errors.push({row:0,column:'schedule',message:(e as Error).message});}
  return {...result(),scheduled:errors.length?[]:calculate(next).tasks};
}
