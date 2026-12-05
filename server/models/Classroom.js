const mongoose = require('mongoose');

const ClassroomSchema = new mongoose.Schema({
  roomNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['Classroom', 'Laboratory', 'Seminar Hall'],
    default: 'Classroom'
  },
  floor: {
    type: String,
    required: true
  },
  block: {
    type: String,
    required: true
  },
  seatingCapacity: {
    type: Number,
    required: true
  },
  facilities: {
    type: [String], // e.g. ['Smart Board', 'Projector', 'Wi-Fi', 'AC']
    default: []
  },
  status: {
    type: String,
    enum: ['Available', 'Occupied', 'Maintenance'],
    default: 'Available'
  }
}, { timestamps: true });

module.exports = mongoose.model('Classroom', ClassroomSchema);