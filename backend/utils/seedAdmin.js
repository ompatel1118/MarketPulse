if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
}

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');

const validateAdminCredentials = (email, password) => {
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env');
  }
  if (password.length < 12 || password.trim().toLowerCase() === 'change_this_password') {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters and must not be the template placeholder');
  }
};

const seedAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    validateAdminCredentials(email, password);

    await app.connectToDatabase();

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      existingUser.role = 'admin';
      existingUser.isActive = true;
      await existingUser.save();
      console.log(`Admin account ready: ${normalizedEmail}`);
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      await User.create({
        name: 'Administrator',
        email: normalizedEmail,
        password: hashedPassword,
        role: 'admin',
        isActive: true
      });
      console.log(`Admin account created: ${normalizedEmail}`);
    }
  } catch (error) {
    console.error(`Admin seeding failed (${error.name || 'Error'})`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) seedAdmin();

module.exports = { seedAdmin, validateAdminCredentials };
