const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');

// 1. Lodge a new complaint
router.post('/lodge', async (req, res) => {
  try {
    const { title, category, block, locationDetails, description, reportedBy, reporterRole, photoUrl } = req.body;

    const complaint = new Complaint({
      title,
      category,
      block,
      locationDetails,
      description,
      reportedBy,
      reporterRole,
      photoUrl: photoUrl || '',
      status: 'Logged'
    });

    await complaint.save();
    res.status(201).json({ message: 'Complaint registered successfully', complaint });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get all complaints with filters
router.get('/all', async (req, res) => {
  try {
    const { status, block, category } = req.query;
    let filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (block && block !== 'ALL') filter.block = block;
    if (category && category !== 'ALL') filter.category = category;

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Assign complaint to maintenance personnel (Campus Admin)
router.patch('/assign/:id', async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    complaint.assignedTo = assignedTo;
    complaint.status = 'Assigned';
    await complaint.save();

    res.json({ message: 'Complaint assigned', complaint });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Update status & add resolution notes (Maintenance Staff / Campus Admin)
router.patch('/status/:id', async (req, res) => {
  try {
    const { status, resolutionNotes } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    complaint.status = status;
    if (resolutionNotes) complaint.resolutionNotes = resolutionNotes;
    if (status === 'Resolved') complaint.resolvedAt = new Date();

    await complaint.save();
    res.json({ message: 'Status updated', complaint });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;