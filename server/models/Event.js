const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true
  },
  coordinatorName: {
    type: String,
    required: true,
    trim: true
  },
  venue: {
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
  date: {
    type: String, // YYYY-MM-DD
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  maxParticipants: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Scheduled'
  },
  participants: [
    {
      studentId: { type: String, required: true },
      studentName: { type: String, required: true },
      department: { type: String, required: true },
      registeredAt: { type: Date, default: Date.now },
      attended: { type: Boolean, default: false }
    }
  ],
  feedbacks: [
    {
      studentName: String,
      rating: { type: Number, min: 1, max: 5 },
      comments: String,
      submittedAt: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Event', EventSchema);