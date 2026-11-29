import React, {useMemo} from 'react';
import type {Project} from '../domain';
import {diffDays} from '../../packages/scheduling-engine';
import {reviewSchedule} from './scheduleView';

const date = (value?: string | null) => value || 'Unscheduled';

export function ChangeReview({before,after}:{before:Project;after:Project}) {
  const review = useMemo(() => reviewSchedule(before,after), [before,after]);
  return <>
    <div className="review-impact" role="status" aria-label="Schedule change summary">
      <div><strong>{review.changed.length}</strong><span>tasks changed or added</span></div>
      <div><strong>{review.delayed}</strong><span>forecast to finish later</span></div>
      <div><strong>{review.newlyBlocked}</strong><span>newly waiting on a hold</span></div>
      <div><strong>{review.removed.length}</strong><span>tasks removed</span></div>
    </div>
    <p className="review-finish">Project forecast finish: <b>{date(review.beforeFinish)}</b> → <b>{date(review.afterFinish)}</b>. Undated work is not included in this forecast.</p>
    <div className="preview-list">
      {review.changed.map(({task,old,fields}) => <div key={task.id}>
        <b>{task.title} {!old && <small>· New task</small>}</b>
        <span>Start: {date(old?.start)} → {date(task.start)}</span>
        <span>Finish: {date(old?.finish)} → {date(task.finish)}
          {old?.finish && task.finish && old.finish !== task.finish && <strong> · {Math.abs(diffDays(task.finish,old.finish))} calendar days {task.finish > old.finish ? 'later' : 'earlier'}</strong>}
        </span>
        <small>Changed: {fields.join(', ')}</small>
        {old && old.progress !== task.progress && <small>Progress: {old.progress}% → {task.progress}%</small>}
        {old && old.status !== task.status && <small>Status: {old.status} → {task.status}</small>}
        {task.blocked && <small className="amber">Waiting: {task.blocked}</small>}
      </div>)}
      {review.removed.map(task => <div key={task.id}><b>{task.title}</b><span>Will be removed</span></div>)}
      {!review.changed.length && !review.removed.length && <div>No task fields or forecast dates change. The project-level change described above will still be saved.</div>}
    </div>
  </>;
}
