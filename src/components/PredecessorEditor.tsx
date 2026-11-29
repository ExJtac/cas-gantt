import React,{useMemo,useRef,useState} from 'react';
import type {Project,Task} from '../domain';
import type {Dependency} from '../../packages/scheduling-engine';
import {predecessorChoices,searchPredecessors,describeDependency} from './predecessorChoices';
import './PredecessorEditor.css';

export function PredecessorEditor({project,task,onChange}:{project:Project;task:Task;onChange:(dependencies:Dependency[])=>void}){
 const [choosing,setChoosing]=useState<number|null>(null),[query,setQuery]=useState(''),[limit,setLimit]=useState(30);
 const trigger=useRef<HTMLButtonElement|null>(null);
 const choices=useMemo(()=>predecessorChoices(project,task,choosing??-1),[project,task,choosing]);
 const filtered=useMemo(()=>searchPredecessors(choices,query),[choices,query]);
 const byId=new Map(choices.map(c=>[c.task.id,c]));
 const close=()=>{setChoosing(null);requestAnimationFrame(()=>trigger.current?.focus());};
 const open=(index:number,button:HTMLButtonElement)=>{trigger.current=button;setQuery('');setLimit(30);setChoosing(index);};
 const update=(index:number,patch:Partial<Dependency>)=>onChange(task.dependencies.map((d,i)=>i===index?{...d,...patch}:d));
 if(task.kind==='summary')return <section><h3>Predecessors</h3><p className="help">Task groups summarize their children. Add connections to the individual tasks inside this group.</p></section>;
 return <section className="predecessor-editor"><h3>Predecessors <span className="pill">{task.dependencies.length}</span></h3>
 <p className="help">What needs to happen before this task? Choose a task, then decide when this one can start or finish.</p>
 {!task.dependencies.length&&<p className="help">No connections yet. A start date can schedule this task on its own.</p>}
 {task.dependencies.map((d,i)=>{const choice=byId.get(d.taskId),title=choice?.task.title||d.taskId;return <div className="predecessor-card" key={i}>
  <div className="predecessor-heading"><div><strong>{title}</strong>{choice&&<small>{choice.wbs} · {choice.section}{choice.task.owner?' · '+choice.task.owner:''}</small>}</div><button type="button" onClick={e=>open(i,e.currentTarget)} aria-label={`Change predecessor ${i+1}`}>Change task</button><button type="button" onClick={()=>{onChange(task.dependencies.filter((_,j)=>j!==i));if(choosing!==null)close();}} aria-label={`Remove predecessor ${i+1}`}>Remove</button></div>
  <label>When can this task proceed?<select aria-label={`Connection type ${i+1}`} value={d.relation} onChange={e=>update(i,{relation:e.target.value as Dependency['relation']})}><option value="FS">Start after it finishes (usual · FS)</option><option value="SS">Start after it starts (SS)</option><option value="FF">Finish after it finishes (FF)</option><option value="SF">Finish after it starts (SF)</option></select></label>
  <div className="predecessor-timing"><label>Gap or overlap<input aria-label={`Gap or overlap ${i+1}`} type="number" min="-3650" max="3650" step="any" value={d.lag} onChange={e=>update(i,{lag:Number(e.target.value)})}/></label><label>Time unit<select aria-label={`Time unit ${i+1}`} value={d.unit||'days'} onChange={e=>update(i,{unit:e.target.value as Dependency['unit']})}><option value="days">Workdays</option><option value="hours">Working hours</option><option value="minutes">Working minutes</option></select></label></div>
  <p className="dependency-explanation">{describeDependency(d,title)}</p>
 </div>;})}
 <button type="button" className="subtle" onClick={e=>open(-1,e.currentTarget)}>Add predecessor</button>
 {choosing!==null&&<div className="predecessor-picker" role="region" aria-label="Choose a predecessor" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}}>
  <label>Find a task<input autoFocus type="search" value={query} placeholder="Task name, section, crew or task ID" onChange={e=>{setQuery(e.target.value);setLimit(30);}} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/></label>
  <p role="status">{filtered.length} matching tasks · {filtered.filter(c=>!c.reason).length} available{filtered.length>limit?` · showing ${limit}`:''}</p>
  {!filtered.length&&<p>No tasks match. Try a shorter name, section or crew.</p>}
  <ul>{filtered.slice(0,limit).map(c=><li key={c.task.id}><button type="button" disabled={!!c.reason} aria-label={`Use ${c.task.title}, ${c.section}, task ${c.wbs}`} onClick={()=>{if(c.reason||choosing===null)return;if(choosing<0)onChange([...task.dependencies,{taskId:c.task.id,relation:'FS',lag:0}]);else update(choosing,{taskId:c.task.id});close();}}><strong>{c.task.title}</strong><span>{c.wbs} · {c.section}{c.task.owner?' · '+c.task.owner:''}</span></button>{c.reason&&<small>{c.reason}</small>}</li>)}</ul>
  <div className="predecessor-picker-actions">{filtered.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+30)}>Show more tasks</button>}<button type="button" onClick={close}>Close task picker</button></div>
 </div>}
 <p className="help">Use 0 for no extra gap, a positive number to wait, or a negative number for overlap. Time follows this task’s work calendar. Holds still block work. Review changes before saving.</p>
 </section>;
}
