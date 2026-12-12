const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const todoRoutes = require('./routes/todoRoutes');
const { syncTodosToJson } = require('./services/jsonSyncService');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    service: 'todo-service',
    status: connected ? 'ok' : 'degraded',
  });
});

app.use('/api', todoRoutes);

async function startTodoService() {
  await connectDB();
  await syncTodosToJson();
  app.listen(PORT, () => {
    console.log(`Todo microservice running on port ${PORT}`);
  });
}

startTodoService();
