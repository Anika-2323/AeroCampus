const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// 1. Create a new event
router.post('/create', async (req, res) => {
  try {
    const { title, department, coordinatorName, venue, date, startTime, endTime, maxParticipants } = req.body;

    const event = new Event({
      title,
      department,
      coordinatorName,
      venue,
      date,
      startTime,
      endTime,
      maxParticipants: Number(maxParticipants)
    });

    await event.save();
    res.status(201).json({ message: 'Event scheduled successfully', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get all events
router.get('/all', async (req, res) => {
  try {
    const { status, venue } = req.query;
    let filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (venue && venue !== 'ALL') filter.venue = venue;

    const events = await Event.find(filter).sort({ date: 1, startTime: 1 });
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Student registers for an event
router.post('/register/:id', async (req, res) => {
  try {
    const { studentId, studentName, department } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    if (event.participants.length >= event.maxParticipants) {
      return res.status(400).json({ error: 'Registration full for this event' });
    }

    const alreadyRegistered = event.participants.some((p) => p.studentId === studentId);
    if (alreadyRegistered) {
      return res.status(400).json({ error: 'Student already registered for this event' });
    }

    event.participants.push({ studentId, studentName, department });
    await event.save();

    res.json({ message: 'Registration successful', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Mark attendance for a registered participant
router.patch('/attendance/:eventId/:participantId', async (req, res) => {
  try {
    const { eventId, participantId } = req.params;
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const participant = event.participants.id(participantId);
    if (!participant) return res.status(404).json({ error: 'Participant not found' });

    participant.attended = !participant.attended;
    await event.save();

    res.json({ message: 'Attendance status toggled', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Update event status (Scheduled -> Ongoing -> Completed)
router.patch('/status/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const event = await Event.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ message: 'Event status updated', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Submit student feedback for completed event
router.post('/feedback/:id', async (req, res) => {
  try {
    const { studentName, rating, comments } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    event.feedbacks.push({ studentName, rating: Number(rating), comments });
    await event.save();

    res.json({ message: 'Feedback recorded', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;