const express = require('express');
const mongoose = require('mongoose');
const todoController = require('../controllers/todoController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.json({
    status: connected ? 'connected' : 'disconnected',
    database: mongoose.connection.name || 'live_todo_db',
  });
});

router.use(requireAuth);

router.get('/todos', todoController.getAll);
router.post('/todos', todoController.create);
router.delete('/todos/completed', todoController.clearCompleted);
router.put('/todos/:id', todoController.update);
router.delete('/todos/:id', todoController.deleteTodo);
router.get('/json-live', todoController.getLiveJson);

module.exports = router;
