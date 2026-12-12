const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const todoRoutes = require('./routes/todoRoutes');
const { syncAllToJson } = require('./services/jsonSyncService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static frontend files
const frontendDir = path.resolve(__dirname, '../frontend');
app.use(express.static(frontendDir));

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api', todoRoutes);

// Fallback to index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

async function startServer() {
  await connectDB();
  await syncAllToJson();
  app.listen(PORT, () => {
    console.log(`Live Todo server running at http://localhost:${PORT}`);
  });
}

startServer();
