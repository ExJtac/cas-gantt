import type {Project,Task} from '../domain';
import {hierarchy,type Dependency} from '../../packages/scheduling-engine';

export type PredecessorChoice={task:Task;wbs:string;section:string;reason:string|null};
/** UI guidance only; the scheduling engine remains authoritative when reviewing/applying. */
export function predecessorChoices(project:Project,task:Task,replacing=-1):PredecessorChoice[]{
 const successors=new Map<string,string[]>();
 for(const t of project.tasks)for(const d of t.dependencies){const ids=successors.get(d.taskId)||[];ids.push(t.id);successors.set(d.taskId,ids);}
 const downstream=new Set<string>(),queue=[task.id];
 for(let i=0;i<queue.length;i++)for(const id of successors.get(queue[i])||[])if(!downstream.has(id)){downstream.add(id);queue.push(id);}
 const linked=new Set(task.dependencies.filter((_,i)=>i!==replacing).map(d=>d.taskId));
 const sections=new Map(project.sections.map(s=>[s.id,s.name]));
 return hierarchy(project.tasks).map(({task:t,wbs})=>({task:t,wbs,section:sections.get(t.section)||t.section,reason:
  task.kind==='summary'?'Link individual tasks instead of a task group.':t.id===task.id?'A task cannot wait for itself.':t.kind==='summary'?'Choose an individual task inside this group.':downstream.has(t.id)?'This task already follows the task you are editing; linking it would make a circle.':linked.has(t.id)?'Already linked. Edit its existing connection above.':t.archived?'Archived task. Restore it before adding a new connection.':null
 })).sort((a,b)=>Number(!!a.reason)-Number(!!b.reason));
}
export function searchPredecessors(choices:PredecessorChoice[],query:string){
 const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 return choices.filter(({task,wbs,section})=>{const text=[task.title,task.id,task.owner,wbs,section].join(' ').toLocaleLowerCase();return words.every(word=>text.includes(word));});
}
export function describeDependency(dependency:Dependency,title:string){
 const endpoint=dependency.relation[1]==='S'?'start':'finish',predecessorEndpoint=dependency.relation[0]==='S'?'starts':'finishes';
 const unit=dependency.unit==='minutes'?'working minute':dependency.unit==='hours'?'working hour':'workday',n=Math.abs(dependency.lag);
 if(!n)return `This task can ${endpoint} when ${title} ${predecessorEndpoint}.`;
 return `This task can ${endpoint} ${n} ${unit}${n===1?'':'s'} ${dependency.lag<0?'before':'after'} ${title} ${predecessorEndpoint}.`;
}
