'use server';

import { runAction } from './runAction';
import { createTask, updateTask, deleteTask } from '@/lib/services/taskService';
import { AREAS } from '@/lib/access';

// Every staff role has tasks; the API decides who may change what (only the admin assigns to others).
// Errors are returned, not thrown.
const run = (fn) => runAction(AREAS.tasks, fn, { paths: ['/tasks', '/'] });

export async function createTaskAction(data) {
  return run(() => createTask(data));
}

export async function updateTaskAction(id, changes) {
  return run(() => updateTask(id, changes));
}

export async function deleteTaskAction(id) {
  return run(() => deleteTask(id));
}
