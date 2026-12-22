import app from './app.js';
import connectDB, { disconnectDB } from './config/db.js';
import User from './models/User.js';
import bcrypt from 'bcryptjs';

const PORT = process.env.PORT || 5000;

// Ensure a manager account exists from environment variables if the database is fresh
const ensureDefaultManager = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      const defaultPassword = process.env.ADMIN_PASSWORD;
      const name = process.env.ADMIN_NAME?.trim() || 'Head Site Manager';

      if (!email || !defaultPassword) {
        console.warn('----------------------------------------------------');
        console.warn('[Setup] No manager account found and ADMIN_EMAIL / ADMIN_PASSWORD are not set.');
        console.warn('[Setup] Set ADMIN_EMAIL and ADMIN_PASSWORD in your environment variables');
        console.warn('[Setup] or call POST /api/auth/setup-initial to create the first manager.');
        console.warn('----------------------------------------------------');
        return;
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(defaultPassword, salt);

      await User.create({
        name,
        email,
        passwordHash,
        role: 'manager'
      });

      console.log('----------------------------------------------------');
      console.log(`[Setup] Created initial Manager account for: ${email}`);
      console.log('----------------------------------------------------');
    }
  } catch (err) {
    console.error('[Setup] Error ensuring default manager:', err.message);
  }
};

const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable must be set in production.');
    }
    await connectDB();
    await ensureDefaultManager();

    const server = app.listen(PORT, () => {
      console.log(`[Server] ShramikPro Backend running on http://localhost:${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Gracefully shutting down...`);
      server.close(async () => {
        await disconnectDB();
        console.log('[Server] Database disconnected. Process terminating.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Server Error] Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
