require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/database');
const chat = require('./sockets/chatSocket');
const startAlertJob = require('./jobs/alerts');

(async () => {
  await connectDB();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: process.env.CLIENT_URL } });
  chat(io);
  startAlertJob();
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`API + Socket.io on :${port}`));

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    io.close(async () => {
      try {
        await disconnectDB();
        process.exit(0);
      } catch (error) {
        console.error('Failed to close the database cleanly:', error);
        process.exit(1);
      }
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
})().catch((error) => {
  console.error('Failed to start the API:', error);
  process.exit(1);
});
