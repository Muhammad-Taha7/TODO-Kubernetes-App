const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { syncUsersToJson } = require('./services/jsonSyncService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    service: 'auth-service',
    status: connected ? 'ok' : 'degraded',
  });
});

app.use('/api/auth', authRoutes);

async function startAuthService() {
  await connectDB();
  await syncUsersToJson();
  app.listen(PORT, () => {
    console.log(`Auth microservice running on port ${PORT}`);
  });
}

startAuthService();
