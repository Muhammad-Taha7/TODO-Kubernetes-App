const fs = require('fs/promises');
const path = require('path');
const Todo = require('../models/Todo');
const User = require('../models/User');

const LIVE_JSON_PATH = path.resolve(__dirname, '../../database/live_todos.json');
const LIVE_USERS_PATH = path.resolve(__dirname, '../../database/live_users.json');

/**
 * Queries all Todos from MongoDB and overwrites ../../database/live_todos.json
 * with 2-space indented JSON.
 */
async function syncTodosToJson() {
  const todos = await Todo.find().sort({ createdAt: -1 }).lean();
  const formattedJson = JSON.stringify(todos, null, 2);

  await fs.mkdir(path.dirname(LIVE_JSON_PATH), { recursive: true });
  await fs.writeFile(LIVE_JSON_PATH, `${formattedJson}\n`, 'utf8');

  return todos;
}

/**
 * Queries all Users (excluding passwordHash) from MongoDB and overwrites
 * ../../database/live_users.json with 2-space indented JSON.
 */
async function syncUsersToJson() {
  const users = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
  const formattedJson = JSON.stringify(users, null, 2);

  await fs.mkdir(path.dirname(LIVE_USERS_PATH), { recursive: true });
  await fs.writeFile(LIVE_USERS_PATH, `${formattedJson}\n`, 'utf8');

  return users;
}

/**
 * Syncs both Todos and Users collections from MongoDB to database/*.json.
 */
async function syncAllToJson() {
  await Promise.all([syncTodosToJson(), syncUsersToJson()]);
}

/**
 * Reads the exact contents of ../../database/live_todos.json.
 */
async function readLiveJson() {
  try {
    const raw = await fs.readFile(LIVE_JSON_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return await syncTodosToJson();
    }
    throw error;
  }
}

module.exports = {
  LIVE_JSON_PATH,
  LIVE_USERS_PATH,
  syncTodosToJson,
  syncUsersToJson,
  syncAllToJson,
  readLiveJson,
};
