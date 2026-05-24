import app from './app';
import prisma from './config/prisma';

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle graceful shutdowns
const shutdown = async () => {
  console.log('Shutdown signal received. Closing HTTP server...');
  server.close(async () => {
    console.log('HTTP server closed. Disconnecting from database...');
    await prisma.$disconnect();
    console.log('Database disconnected. Process exiting.');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
