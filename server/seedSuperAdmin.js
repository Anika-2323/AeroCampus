require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const seedRootUser = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB Atlas...');

    const existingRoot = await User.findOne({ email: 'superadmin@aerocampus.edu' });
    if (existingRoot) {
      console.log('Super Admin account already exists. Ready to log in.');
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash('Admin@2026', 10);
    const superAdmin = new User({
      name: 'Campus Director',
      email: 'superadmin@aerocampus.edu',
      password: hashedPassword,
      role: 'Super Admin',
      department: 'Administration',
      idNumber: 'SA-001',
      creatorRole: 'SYSTEM_INITIALIZATION'
    });

    await superAdmin.save();
    console.log(' Root Super Admin created successfully!');
    console.log('Email: superadmin@aerocampus.edu');
    console.log('Password: Admin@2026');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding root user:', err);
    process.exit(1);
  }
};

seedRootUser();