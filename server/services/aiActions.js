import Todo from '../models/Todo.js';
import { ToolError, prepareTodoCreate, prepareTaskUpdate } from './aiTools.js';

// Carries out an action the user confirmed.
// Everything is checked AGAIN here: the data may have changed since the proposal,
// and the stored proposal is never trusted blindly.
export const applyAction = async (action, user) => {
  if (action.type === 'create_todo') {
    const { payload } = prepareTodoCreate(action.payload);
    const todo = await Todo.create({
      userId: user._id, // always the logged-in user
      title: payload.title,
      description: payload.description,
      priority: payload.priority,
      dueDate: payload.dueDate,
    });
    return `Created the to-do “${todo.title}”.`;
  }

  if (action.type === 'update_task') {
    const { id, changes } = action.payload;
    const prepared = await prepareTaskUpdate(user._id, { taskId: id, ...changes });

    Object.entries(prepared.changes).forEach(([field, value]) => {
      prepared.doc[field] = value;
    });
    await prepared.doc.save(); // the model keeps completedAt in step with the status

    return `Updated “${prepared.doc.title}”.`;
  }

  throw new ToolError('Unknown action');
};
