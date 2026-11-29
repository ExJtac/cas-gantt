import {addDays, calculate, diffDays, type ScheduledTask} from '../../packages/scheduling-engine';
import type {Project} from '../domain';

export const focusLabels = {
  all: 'All tasks', blocked: 'Waiting on a hold', overdue: 'Past forecast finish',
  critical: 'Critical path', unscheduled: 'Needs a date',
} as const;
export type ScheduleFocus = keyof typeof focusLabels;

export function matchesFocus(task: ScheduledTask, focus: ScheduleFocus, today: string) {
  if (focus === 'all') return true;
  if (task.archived || task.kind === 'summary') return false;
  if (focus === 'blocked') return !!task.blocked;
  if (focus === 'unscheduled') return !task.start && !task.blocked;
  const complete = task.progress >= 100 || !!task.actualFinish || task.status === 'Completed';
  if (complete) return false;
  if (focus === 'critical') return !!task.critical;
  return !!task.finish && task.finish < today;
}

export function visibleSelection(selected: Set<string>, rows: {id: string}[]) {
  return new Set(rows.filter(t => selected.has(t.id)).map(t => t.id));
}

export function timelineRange(dates: string[], today: string, anchor?: string) {
  const sorted = [...dates, ...(anchor ? [anchor] : [])].sort();
  const origin = addDays(sorted[0] || today, -3);
  return {origin, totalDays: Math.max(14, diffDays(sorted.at(-1) || today, origin) + 5)};
}

export function timelineTicks(origin: string, from: number, to: number, dayWidth: number) {
  const ticks: {day: number; label: string; width: number}[] = [];
  for (let day = from; day < to; day++) {
    const date = addDays(origin, day);
    const monthly = date.endsWith('-01');
    if (dayWidth >= 20 || dayWidth >= 5 && day % 7 === 0 ||
      dayWidth >= 1.8 && dayWidth < 5 && monthly ||
      dayWidth >= .4 && dayWidth < 1.8 && /-(01|04|07|10)-01$/.test(date) ||
      dayWidth < .4 && date.endsWith('-01-01')) {
      ticks.push({day, label: dayWidth >= 5 ? date.slice(5) : dayWidth >= .4 ? date.slice(0,7) : date.slice(0,4),
        width: dayWidth * (dayWidth >= 20 ? 1 : dayWidth >= 5 ? 7 : dayWidth >= 1.8 ? 30 : dayWidth >= .4 ? 90 : 365)});
    }
  }
  return ticks;
}

// Object property order from JSONB must not manufacture changes in a review.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).filter(([,v]) => v !== undefined)
    .sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => JSON.stringify(k) + ':' + canonical(v)).join(',') + '}';
  return JSON.stringify(value) ?? 'null';
}

const changeFields: [keyof ScheduledTask, string][] = [
  ['title','Task name'], ['section','Section'], ['parentId','Task group'], ['kind','Task type'],
  ['start','Start'], ['finish','Finish'], ['duration','Workdays'], ['durationMinutes','Working minutes'],
  ['startMinute','Start time'], ['finishMinute','Finish time'], ['status','Status'], ['progress','Progress'],
  ['owner','Crew / owner'], ['hours','Estimated hours'], ['actualStart','Actual start'], ['actualFinish','Actual finish'],
  ['dependencies','Predecessors'], ['hold','Hold'], ['holds','Approval and other holds'], ['blocked','Waiting reason'],
  ['materials','Materials'], ['assignments','Crew assignments'], ['calendarId','Calendar'], ['constraint','Date constraint'],
  ['mode','Scheduling mode'], ['workType','Work type'], ['milestone','Milestone'], ['archived','Archived'],
  ['quantity','Quantity'], ['unit','Unit'], ['production','Production'], ['timeEntries','Time entries'],
  ['notes','Notes'], ['description','Description'], ['trade','Trade'], ['tags','Tags'], ['customFields','Custom fields'],
];

export function reviewSchedule(before: Project, after: Project) {
  const previous = before.id === after.id ? calculate(before).tasks : [], next = calculate(after).tasks;
  const oldById = new Map(previous.map(t => [t.id,t]));
  const nextIds = new Set(next.map(t => t.id));
  const changed = next.flatMap(task => {
    const old = oldById.get(task.id);
    const fields = old ? changeFields.filter(([key]) => canonical(old[key]) !== canonical(task[key])).map(([,label]) => label) : ['New task'];
    return fields.length ? [{task, old, fields}] : [];
  });
  const finish = (tasks: ScheduledTask[]) => tasks.filter(t => !t.archived).flatMap(t => t.finish ? [t.finish] : []).sort().at(-1) || null;
  return {changed, removed: previous.filter(t => !nextIds.has(t.id)),
    delayed: changed.filter(({task,old}) => !task.archived && task.kind !== 'summary' && old?.finish && task.finish && task.finish > old.finish).length,
    newlyBlocked: changed.filter(({task,old}) => !task.archived && task.kind !== 'summary' && task.blocked && !old?.blocked).length,
    beforeFinish: finish(previous), afterFinish: finish(next)};
}
