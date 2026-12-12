const Todo = require('../models/Todo');
const { syncTodosToJson, readLiveJson } = require('../services/jsonSyncService');

exports.getAll = async (req, res) => {
  try {
    const todos = await Todo.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(todos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch items', details: error.message });
  }
};

exports.create = async (req, res) => {
  try {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const kind = req.body.kind === 'idea' ? 'idea' : 'task';

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const todo = await Todo.create({
      userId: req.user.id,
      kind,
      text,
      completed: kind === 'idea' ? false : Boolean(req.body.completed),
    });

    await syncTodosToJson();
    res.status(201).json(todo);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create item', details: error.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};

    if (typeof req.body.text === 'string') {
      const trimmed = req.body.text.trim();
      if (!trimmed) {
        return res.status(400).json({ error: 'Text cannot be empty' });
      }
      updates.text = trimmed;
    }

    if (typeof req.body.completed === 'boolean') {
      updates.completed = req.body.completed;
    }

    if (req.body.kind === 'task' || req.body.kind === 'idea') {
      updates.kind = req.body.kind;
    }

    const updated = await Todo.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Item not found' });
    }

    await syncTodosToJson();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update item', details: error.message });
  }
};

exports.deleteTodo = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Todo.findOneAndDelete({ _id: id, userId: req.user.id });

    if (!deleted) {
      return res.status(404).json({ error: 'Item not found' });
    }

    await syncTodosToJson();
    res.json({ message: 'Item deleted', id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete item', details: error.message });
  }
};

exports.clearCompleted = async (req, res) => {
  try {
    const result = await Todo.deleteMany({
      userId: req.user.id,
      kind: 'task',
      completed: true,
    });
    await syncTodosToJson();
    res.json({ message: 'Cleared completed tasks', deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear completed tasks', details: error.message });
  }
};

exports.getLiveJson = async (req, res) => {
  try {
    const data = await readLiveJson();
    const userItems = data.filter((item) => String(item.userId) === String(req.user.id));
    res.json(userItems);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read live JSON', details: error.message });
  }
};
