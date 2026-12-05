const express = require('express');
const router = express.Router();
const HallBooking = require('../models/HallBooking');

// 1. Check availability for a specific hall, date, and time window
router.post('/check-availability', async (req, res) => {
  try {
    const { hallName, bookingDate, startTime, endTime } = req.body;

    // Check if any Approved booking overlaps with the requested slot
    const overlapping = await HallBooking.findOne({
      hallName,
      bookingDate,
      status: 'Approved',
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
      ]
    });

    if (overlapping) {
      return res.json({
        available: false,
        message: `Hall is already booked for this slot by ${overlapping.department} (${overlapping.purpose})`
      });
    }

    res.json({ available: true, message: 'Slot is available for booking' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Submit booking request (checks overlap before saving)
router.post('/request', async (req, res) => {
  try {
    const { hallName, requestedBy, department, purpose, bookingDate, startTime, endTime, facilitiesNeeded } = req.body;

    const conflict = await HallBooking.findOne({
      hallName,
      bookingDate,
      status: 'Approved',
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
      ]
    });

    if (conflict) {
      return res.status(400).json({ error: 'This time slot is already approved for another event.' });
    }

    const booking = new HallBooking({
      hallName,
      requestedBy,
      department,
      purpose,
      bookingDate,
      startTime,
      endTime,
      facilitiesNeeded: facilitiesNeeded || [],
      status: 'Pending',
      notifications: [
        { message: `Booking request submitted for ${hallName} on ${bookingDate} (${startTime} - ${endTime}). Awaiting approval.` }
      ]
    });

    await booking.save();
    res.status(201).json({ message: 'Booking request submitted successfully', booking });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Get all bookings with optional status filter
router.get('/all', async (req, res) => {
  try {
    const { status, hallName, date } = req.query;
    let filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (hallName && hallName !== 'ALL') filter.hallName = hallName;
    if (date) filter.bookingDate = date;

    const bookings = await HallBooking.find(filter).sort({ bookingDate: 1, startTime: 1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Campus Administrator Approval / Rejection
router.patch('/approve-reject/:id', async (req, res) => {
  try {
    const { status, adminRemarks } = req.body; // status: 'Approved' or 'Rejected'
    const booking = await HallBooking.findById(req.params.id);

    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    booking.status = status;
    if (adminRemarks) booking.adminRemarks = adminRemarks;

    booking.notifications.push({
      message: `Your booking for ${booking.hallName} on ${booking.bookingDate} has been ${status.toUpperCase()}.${adminRemarks ? ` Reason: ${adminRemarks}` : ''}`
    });

    await booking.save();
    res.json({ message: `Booking ${status.toLowerCase()}`, booking });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Cancel Booking
router.patch('/cancel/:id', async (req, res) => {
  try {
    const booking = await HallBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    booking.status = 'Cancelled';
    booking.notifications.push({
      message: `Booking for ${booking.hallName} on ${booking.bookingDate} was cancelled.`
    });

    await booking.save();
    res.json({ message: 'Booking cancelled successfully', booking });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;