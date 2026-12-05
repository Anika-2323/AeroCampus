const mongoose = require('mongoose');

const GatePassSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    trim: true
  },
  studentName: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: String,
    required: true
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  passDate: {
    type: String, // YYYY-MM-DD
    required: true
  },
  expectedOutTime: {
    type: String, // HH:MM
    required: true
  },
  expectedInTime: {
    type: String, // HH:MM
    required: true
  },
  gate: {
    type: String,
    default: 'Gate 4'
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Exited', 'Returned', 'Cancelled'],
    default: 'Pending'
  },
  approvedBy: {
    type: String,
    default: ''
  },
  actualOutTime: {
    type: String,
    default: null
  },
  actualInTime: {
    type: String,
    default: null
  },
  geoFenceVerified: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('GatePass', GatePassSchema);