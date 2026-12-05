const mongoose = require('mongoose');

const LatecomerSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  studentName: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: String, // YYYY-MM-DD
    required: true
  },
  time: {
    type: String, // HH:MM
    required: true
  },
  reason: {
    type: String,
    default: 'Traffic / Transport Delay'
  },
  idCardStatus: {
    type: String,
    enum: ['Retained', 'Returned'],
    default: 'Retained'
  },
  recordedBy: {
    type: String,
    default: 'Security Gate 1'
  }
}, { timestamps: true });

module.exports = mongoose.model('Latecomer', LatecomerSchema);