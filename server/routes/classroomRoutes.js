const express = require('express');
const router = express.Router();
const Classroom = require('../models/Classroom');

// 1. Add/register a classroom or lab
router.post('/add', async (req, res) => {
  try {
    const { roomNumber, type, floor, block, seatingCapacity, facilities, status } = req.body;
    const room = new Classroom({
      roomNumber,
      type,
      floor,
      block,
      seatingCapacity,
      facilities,
      status: status || 'Available'
    });
    await room.save();
    res.status(201).json({ message: 'Room created successfully', room });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get all rooms with optional filters (status, block)
router.get('/all', async (req, res) => {
  try {
    const { status, block } = req.query;
    let filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (block && block !== 'ALL') filter.block = block;

    const rooms = await Classroom.find(filter).sort({ roomNumber: 1 });
    res.json(rooms);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Update real-time room availability status
router.patch('/status/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Classroom.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json({ message: 'Status updated', updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Delete a room
router.delete('/:id', async (req, res) => {
  try {
    await Classroom.findByIdAndDelete(req.params.id);
    res.json({ message: 'Room removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;