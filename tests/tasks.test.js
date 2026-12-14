import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  byPriority,
  openTasks,
  overdueTasks,
  sortByPriority,
  toggleTaskDone,
  taskSummary
} from '../assets/modules/tasks.js';

const tasks = [
  { id: 1, title: 'Call Acme', owner: 'Priya', due: '2026-09-01', priority: 'Low', status: 'Open' },
  { id: 2, title: 'Contract review', owner: 'Rahul', due: '2026-09-12', priority: 'Urgent', status: 'In Progress' },
  { id: 3, title: 'Send deck', owner: 'Priya', due: '2026-09-02', priority: 'High', status: 'Done' }
];

describe('NovaCRM Tasks Module', () => {
  it('filters by priority, open status, and overdue dates', () => {
    expect(moduleKey).toBe('tasks');
    expect(moduleTitle).toBe('Tasks');
    expect(byPriority(tasks, 'Urgent')).toHaveLength(1);
    expect(openTasks(tasks)).toHaveLength(2);
    expect(overdueTasks(tasks, '2026-09-10').map(t => t.id)).toEqual([1]);
  });

  it('sorts by priority weight, toggles completion, and summarizes counts', () => {
    expect(sortByPriority(tasks).map(t => t.id)).toEqual([2, 3, 1]);
    const toggled = toggleTaskDone(tasks, 1);
    expect(toggled.find(t => t.id === 1).status).toBe('Done');
    const reverted = toggleTaskDone(toggled, 1);
    expect(reverted.find(t => t.id === 1).status).toBe('Open');

    expect(taskSummary(tasks, '2026-09-10')).toEqual({
      total: 3,
      open: 2,
      done: 1,
      overdue: 1
    });
  });
});
