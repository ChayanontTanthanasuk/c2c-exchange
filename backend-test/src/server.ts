import app from './app';
import { env } from './config/env';

const server = app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
});

// Error ที่หลุดออกจาก async โดยไม่มี .catch() รับ
process.on('unhandledRejection', (reason: unknown) => {
  console.error('[UnhandledRejection]', reason);
  server.close(() => process.exit(1));
});

// Error ที่ throw ออกมาโดยไม่มี try/catch รับเลย (หายากมากถ้าใช้ asyncHandler ครบ)
process.on('uncaughtException', (error: Error) => {
  console.error('[UncaughtException]', error.name, error.message);
  server.close(() => process.exit(1));
});
