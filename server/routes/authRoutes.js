const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken, JWT_SECRET } = require('../middleware/auth');

// 1. Login Endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      {
        id: user._id,
        name: user.name,
        role: user.role,
        department: user.department,
        idNumber: user.idNumber
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        idNumber: user.idNumber
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Hierarchical User Onboarding
// Only authorized roles can register subordinates down the chain
router.post('/onboard', verifyToken, async (req, res) => {
  try {
    const requesterRole = req.user.role;
    const { name, email, password, roleToAssign, department, idNumber } = req.body;

    // The Hierarchical Delegation Permission Matrix
    const HIERARCHY_PERMISSIONS = {
      'Super Admin': ['Campus Administrator', 'HOD'],
      'Campus Administrator': ['HOD', 'Security Personnel', 'Maintenance Staff', 'Event Coordinator'],
      'HOD': ['Faculty / Staff', 'Event Coordinator'],
      'Faculty / Staff': ['Student']
    };

    const allowedRoles = HIERARCHY_PERMISSIONS[requesterRole] || [];

    if (!allowedRoles.includes(roleToAssign)) {
      return res.status(403).json({
        error: `Permission Denied: As a ${requesterRole}, you cannot provision a ${roleToAssign}.`
      });
    }

    // Department boundary enforcement: HODs can only add members inside their own department
    if (requesterRole === 'HOD' && department !== req.user.department) {
      return res.status(403).json({
        error: `Department Isolation: You can only onboard members into ${req.user.department}.`
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      name,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: roleToAssign,
      department: department || '',
      idNumber: idNumber || '',
      createdBy: req.user.id,
      creatorRole: requesterRole
    });

    await newUser.save();
    res.status(201).json({
      message: `${roleToAssign} account created successfully!`,
      userId: newUser._id
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Current User Session Check
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get registered users for hierarchical directory view
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch registered users' });
  }
});

module.exports = router;