// Names and colours for project task statuses and priorities
export const statusOptions = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const statusLabel = { todo: 'To Do', in_progress: 'In Progress', completed: 'Completed' };
export const statusTone = { todo: 'warning', in_progress: 'info', completed: 'success' };

export const priorityLabel = { high: 'High', medium: 'Medium', low: 'Low' };
export const priorityTone = { high: 'danger', medium: 'warning', low: 'info' };
