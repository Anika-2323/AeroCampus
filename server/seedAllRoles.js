require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

const ACCOUNTS = [
  { name: 'Dr. Director', email: 'superadmin@aerocampus.edu', role: 'Super Admin', department: 'Management', idNumber: 'SA-01' },
  { name: 'Prof. Admin Head', email: 'admin@aerocampus.edu', role: 'Campus Administrator', department: 'Administration', idNumber: 'ADM-01' },
  { name: 'Dr. AI HOD', email: 'hod.ai@aerocampus.edu', role: 'HOD', department: 'B.Sc Computer Science with Artificial Intelligence', idNumber: 'HOD-AI' },
  { name: 'Staff Mentor', email: 'faculty@aerocampus.edu', role: 'Faculty / Staff', department: 'B.Sc Computer Science with Artificial Intelligence', idNumber: 'FAC-01' },
  { name: 'Cultural Lead', email: 'events@aerocampus.edu', role: 'Event Coordinator', department: 'Student Affairs', idNumber: 'EVT-01' },
  { name: 'Gate 4 Officer', email: 'security@aerocampus.edu', role: 'Security Personnel', department: 'Campus Security', idNumber: 'SEC-04' },
  { name: 'Facility Team', email: 'maintenance@aerocampus.edu', role: 'Maintenance Staff', department: 'Estate & Infrastructure', idNumber: 'MNT-01' },
  { name: 'Janhavi N K', email: 'student@aerocampus.edu', role: 'Student', department: 'B.Sc Computer Science with Artificial Intelligence', idNumber: '23CS01' }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const hash = await bcrypt.hash('College@2026', 10);

    for (const acc of ACCOUNTS) {
      await User.findOneAndUpdate(
        { email: acc.email },
        { ...acc, password: hash },
        { upsert: true, new: true }
      );
    }
    console.log('✓ Successfully seeded all 8 roles into MongoDB Atlas!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seed();