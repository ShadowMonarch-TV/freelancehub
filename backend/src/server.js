const http = require('http');
const app = require('./app');
const env = require('./config/env');
const prisma = require('./prisma/client');
const { initializeSockets } = require('./sockets');

const server = http.createServer(app);
const io = initializeSockets(server);
app.set('io', io);

const start = async () => {
  try {
    await prisma.$connect();
    server.listen(env.PORT, () => {
      console.log(`FreelanceHub API listening on http://localhost:${env.PORT}/api/${env.API_VERSION}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  start();
}

module.exports = { server, io };
