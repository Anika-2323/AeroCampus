const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true,
    trim: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: {
    type: String,
    required: true,
    enum: [
      'Super Admin',
      'Campus Administrator',
      'HOD',
      'Faculty / Staff',
      'Event Coordinator',
      'Security Personnel',
      'Maintenance Staff',
      'Student'
    ]
  },
  department: { 
    type: String, 
    default: '' 
  },
  idNumber: { 
    type: String, 
    default: '' // Student Roll No or Staff ID
  },
  // Hierarchical Delegation Audit Trail
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    default: null 
  },
  creatorRole: { 
    type: String, 
    default: 'SYSTEM_SEED' 
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);