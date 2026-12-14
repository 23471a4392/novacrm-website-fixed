import { renderTasksView, renderTaskFormModal } from '../assets/views/tasksView.js';

describe('tasksView', () => {
  test('renders sorted tasks, flags overdue items, and provides toggle controls', () => {
    const html = renderTasksView(
      {
        tasks: [
          { id: 't1', title: 'Low note cleanup', priority: 'Low', status: 'Open', due: '2026-12-25', owner: 'Rahul' },
          { id: 't2', title: 'Contract follow-up', priority: 'Urgent', status: 'Open', due: '2026-11-01', owner: 'Priya' },
          { id: 't3', title: 'Send welcome kit', priority: 'High', status: 'Done', due: '2026-11-01', owner: 'Priya' }
        ]
      },
      { referenceDate: new Date('2026-12-10T00:00:00Z') }
    );
    expect(html.indexOf('Contract follow-up')).toBeLessThan(html.indexOf('Low note cleanup'));
    expect(html).toContain('Overdue</span>');
    expect(html).toContain('data-action="toggleTask"');
  });

  test('renders task modal with validation error and empty state when filtered out', () => {
    const empty = renderTasksView({ tasks: [] }, {});
    expect(empty).toContain('No tasks match the current filters');

    const modal = renderTaskFormModal(null, { title: 'Title is required' });
    expect(modal).toContain('Title is required');
    expect(modal).toContain('New Task');
  });
});
