import { app } from './app';
import { env } from './config/env';
import { prisma } from './db/prisma';

async function startServer(): Promise<void> {
  await prisma.$connect();

  const server = app.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (): void => {
    server.close((error) => {
      if (error) {
        console.error('Error while closing the server:', error);
        process.exitCode = 1;
      }

      void prisma.$disconnect();
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

void startServer().catch(async (error: unknown) => {
  console.error('Could not start the API:', error);
  await prisma.$disconnect();
  process.exitCode = 1;
});