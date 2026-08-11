/**
 * Abstract Storage Interface.
 * Defines persistence gateway methods for task operations and sync subscriptions.
 */
export class ITaskStorage {
  async getTasks() { throw new Error("Method getTasks() not implemented"); }
  async saveTasks(tasks) { throw new Error("Method saveTasks() not implemented"); }
  async createTask(task) { throw new Error("Method createTask() not implemented"); }
  async updateTask(task) { throw new Error("Method updateTask() not implemented"); }
  async deleteTask(id) { throw new Error("Method deleteTask() not implemented"); }
  subscribeToSync(callback) { throw new Error("Method subscribeToSync() not implemented"); }
}
