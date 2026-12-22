import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import connectDB, { disconnectDB } from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME?.trim() || 'Head Site Manager';

    if (!email || !password) {
      console.error('[Seed Admin Error] Please set ADMIN_EMAIL and ADMIN_PASSWORD in your environment variables.');
      process.exit(1);
    }

    await connectDB();

    let user = await User.findOne({ email });
    if (user) {
      console.log(`[Seed Admin] User ${email} already exists.`);
    } else {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      user = await User.create({
        name,
        email,
        passwordHash,
        role: 'manager'
      });
      console.log(`[Seed Admin] Created manager account: ${email}`);
    }

    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Admin Error]', err);
    process.exit(1);
  }
};

seedAdmin();
