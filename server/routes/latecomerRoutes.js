const express = require('express');
const router = express.Router();
const Latecomer = require('../models/Latecomer');

// 1. Log student late arrival
router.post('/record', async (req, res) => {
  try {
    const { studentId, studentName, department, date, time, reason, idCardStatus } = req.body;
    
    const newEntry = new Latecomer({
      studentId,
      studentName,
      department,
      date,
      time,
      reason,
      idCardStatus: idCardStatus || 'Retained'
    });

    await newEntry.save();
    res.status(201).json({ message: 'Late arrival recorded successfully', entry: newEntry });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Update ID Card collection / return status
router.patch('/id-status/:id', async (req, res) => {
  try {
    const { idCardStatus } = req.body;
    const updated = await Latecomer.findByIdAndUpdate(
      req.params.id,
      { idCardStatus },
      { new: true }
    );
    res.json({ message: 'ID card status updated', updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Repeated latecomer monitoring: counts per student
router.get('/repeated-offenders', async (req, res) => {
  try {
    const offenders = await Latecomer.aggregate([
      {
        $group: {
          _id: '$studentId',
          name: { $first: '$studentName' },
          department: { $first: '$department' },
          count: { $sum: 1 },
          logs: { $push: { date: '$date', time: '$time', idCardStatus: '$idCardStatus' } }
        }
      },
      { $match: { count: { $gte: 2 } } }, // Flags students with 2 or more late arrivals
      { $sort: { count: -1 } }
    ]);
    res.json(offenders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Filterable report generation (department, date)
router.get('/report', async (req, res) => {
  try {
    const { department, date } = req.query;
    let query = {};
    if (department && department !== 'ALL') query.department = department;
    if (date) query.date = date;

    const reports = await Latecomer.find(query).sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;