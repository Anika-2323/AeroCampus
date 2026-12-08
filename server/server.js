require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const latecomerRoutes = require('./routes/latecomerRoutes');
const classroomRoutes = require('./routes/classroomRoutes');
const hallBookingRoutes = require('./routes/hallBookingRoutes');
const gatePassRoutes = require('./routes/gatePassRoutes');
const eventRoutes = require('./routes/eventRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const authRoutes = require('./routes/authRoutes');


const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/api/auth', authRoutes);

// Registered Module Routes
app.use('/api/latecomer', latecomerRoutes);
app.use('/api/classroom', classroomRoutes);
app.use('/api/hallbooking', hallBookingRoutes);
app.use('/api/gatepass', gatePassRoutes);
app.use('/api/event', eventRoutes);
app.use('/api/complaint', complaintRoutes);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => console.error('MongoDB Atlas connection error:', err));