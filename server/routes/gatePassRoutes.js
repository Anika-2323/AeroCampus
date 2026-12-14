const express = require('express');
const router = express.Router();
const GatePass = require('../models/GatePass');

// 1. Student requests a new gate pass
router.post('/request', async (req, res) => {
  try {
    const { studentId, studentName, department, reason, passDate, expectedOutTime, expectedInTime, gate } = req.body;

    const pass = new GatePass({
      studentId,
      studentName,
      department,
      reason,
      passDate,
      expectedOutTime,
      expectedInTime,
      gate: gate || 'Gate 4',
      status: 'Pending'
    });

    await pass.save();
    res.status(201).json({ message: 'Gate pass requested successfully', pass });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get all gate passes with optional filters
router.get('/all', async (req, res) => {
  try {
    const { status, studentId, department } = req.query;
    let filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (studentId) filter.studentId = studentId;
    if (department && department !== 'ALL') filter.department = department;

    const passes = await GatePass.find(filter).sort({ createdAt: -1 });
    res.json(passes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Faculty / HOD approves or rejects pass
router.patch('/review/:id', async (req, res) => {
  try {
    const { status, approvedBy } = req.body; // status: 'Approved' or 'Rejected'
    const pass = await GatePass.findById(req.params.id);
    if (!pass) return res.status(404).json({ error: 'Gate pass not found' });

    pass.status = status;
    pass.approvedBy = approvedBy || 'Staff / HOD';
    await pass.save();

    res.json({ message: `Pass ${status.toLowerCase()} successfully`, pass });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Security verifies Gate 4 Exit (with Geo-fence validation)
router.patch('/security/exit/:id', async (req, res) => {
  try {
    const { geoFenceVerified } = req.body;
    const pass = await GatePass.findById(req.params.id);
    if (!pass) return res.status(404).json({ error: 'Gate pass not found' });

    if (pass.status !== 'Approved') {
      return res.status(400).json({ error: 'Pass is not in Approved status' });
    }

    pass.status = 'Exited';
    pass.actualOutTime = new Date().toTimeString().slice(0, 5);
    pass.geoFenceVerified = Boolean(geoFenceVerified);
    await pass.save();

    res.json({ message: 'Student exit recorded at Gate 4', pass });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Security verifies Student Return
router.patch('/security/return/:id', async (req, res) => {
  try {
    const pass = await GatePass.findById(req.params.id);
    if (!pass) return res.status(404).json({ error: 'Gate pass not found' });

    pass.status = 'Returned';
    pass.actualInTime = new Date().toTimeString().slice(0, 5);
    await pass.save();

    res.json({ message: 'Student return recorded at Gate 4', pass });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Fetch single gate pass details for mobile QR scan verification
router.get('/:id', async (req, res) => {
  try {
    const pass = await GatePass.findById(req.params.id);
    if (!pass) {
      return res.status(404).json({ error: 'Gate pass not found' });
    }
    res.json(pass);
  } catch (err) {
    res.status(500).json({ error: 'Invalid gate pass QR link' });
  }
});
module.exports = router;