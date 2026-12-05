const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true
  },
  block: {
    type: String,
    required: true
  },
  locationDetails: {
    type: String, // e.g. "Room IT-201, 2nd Floor" or "Restroom near Lab 3"
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  reportedBy: {
    type: String, // Student/Staff name
    required: true
  },
  reporterRole: {
    type: String,
    required: true
  },
  photoUrl: {
    type: String, // Base64 data URL
    default: ''
  },
  status: {
    type: String,
    enum: ['Logged', 'Assigned', 'In Progress', 'Resolved'],
    default: 'Logged'
  },
  assignedTo: {
    type: String, // Maintenance technician name or team
    default: 'Unassigned'
  },
  resolutionNotes: {
    type: String,
    default: ''
  },
  resolvedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Complaint', ComplaintSchema);