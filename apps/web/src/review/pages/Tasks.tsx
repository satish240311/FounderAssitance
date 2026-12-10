import { EXPERT_DOMAINS, type ExpertDomain, type TaskStatus } from '@fast-start/core';
import { useState } from 'react';
import { useAdmin } from '../context';
import { TaskTable } from './TaskTable';

export function Tasks() {
  const { tasks } = useAdmin();
  const [field, setField] = useState<ExpertDomain | 'all'>('all');
  const [status, setStatus] = useState<TaskStatus | 'all'>('open');
  const rows = tasks.filter((t) => (field === 'all' || t.expert === field) && (status === 'all' || t.status === status));
  return (
    <>
      <div className="head"><h1>All tasks ({rows.length})</h1></div>
      <p className="sub">Every expert action that founders' answers triggered, from content/questions.json.</p>
      <div className="row" style={{ marginBottom: 10 }}>
        <select aria-label="Field" value={field} onChange={(e) => setField(e.target.value as ExpertDomain | 'all')}>
          <option value="all">All fields</option>
          {Object.entries(EXPERT_DOMAINS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus | 'all')}>
          <option value="open">Open</option>
          <option value="done">Done</option>
          <option value="withdrawn">Withdrawn</option>
          <option value="all">Any status</option>
        </select>
      </div>
      <TaskTable rows={rows} empty="No tasks match." />
    </>
  );
}
