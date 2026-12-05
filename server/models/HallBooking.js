const mongoose = require('mongoose');

const HallBookingSchema = new mongoose.Schema({
  hallName: {
    type: String,
    required: true,
    enum: [
      'Main Auditorium',
      'Mini Auditorium',
      'IT Block Seminar Hall',
      'Golden Jubilee Conference Hall',
      'Autonomous Block Audio-Visual Room'
    ]
  },
  requestedBy: {
    type: String, // Name of faculty/staff
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true
  },
  purpose: {
    type: String,
    required: true,
    trim: true
  },
  bookingDate: {
    type: String, // YYYY-MM-DD
    required: true
  },
  startTime: {
    type: String, // HH:MM
    required: true
  },
  endTime: {
    type: String, // HH:MM
    required: true
  },
  facilitiesNeeded: {
    type: [String], // e.g. ['Projector', 'Audio / Mic', 'AC']
    default: []
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
    default: 'Pending'
  },
  adminRemarks: {
    type: String,
    default: ''
  },
  notifications: [
    {
      message: String,
      timestamp: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('HallBooking', HallBookingSchema);