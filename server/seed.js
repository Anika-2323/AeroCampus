require('dotenv').config();
const mongoose = require('mongoose');

const Latecomer = require('./models/Latecomer');
const Classroom = require('./models/Classroom');
const HallBooking = require('./models/HallBooking');
const GatePass = require('./models/GatePass');
const Event = require('./models/Event');
const Complaint = require('./models/Complaint');

const MONGO_URI = process.env.MONGO_URI;

const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB Atlas for seeding...');

    // 1. Seed Classrooms & Labs
    await Classroom.deleteMany({});
    await Classroom.insertMany([
      {
        roomNumber: 'IT-101',
        type: 'Classroom',
        block: 'IT Block',
        floor: '1st Floor',
        seatingCapacity: 60,
        facilities: ['Smart Board', 'Projector', 'Wi-Fi'],
        status: 'Available'
      },
      {
        roomNumber: 'AI-LAB-1',
        type: 'Laboratory',
        block: 'IT Block',
        floor: '2nd Floor',
        seatingCapacity: 45,
        facilities: ['Smart Board', 'Lab Computers', 'Wi-Fi', 'AC'],
        status: 'Occupied'
      },
      {
        roomNumber: 'GJ-302',
        type: 'Classroom',
        block: 'Golden Jubilee Block',
        floor: '3rd Floor',
        seatingCapacity: 70,
        facilities: ['Projector', 'Audio System'],
        status: 'Available'
      },
      {
        roomNumber: 'AUTO-204',
        type: 'Laboratory',
        block: 'Autonomous Block',
        floor: '2nd Floor',
        seatingCapacity: 50,
        facilities: ['Lab Computers', 'AC'],
        status: 'Maintenance'
      }
    ]);
    console.log('✓ Seeded Classrooms & Labs');

    // 2. Seed Latecomers (Demonstrates repeated offender tracking at Gate 4)
    await Latecomer.deleteMany({});
    await Latecomer.insertMany([
      {
        studentId: '23AI104',
        studentName: 'Keerthana R',
        department: 'B.Sc Computer Science with Artificial Intelligence',
        date: '2026-11-20',
        time: '08:45',
        reason: 'Train delay from Tambaram',
        idCardStatus: 'Returned'
      },
      {
        studentId: '23AI104',
        studentName: 'Keerthana R',
        department: 'B.Sc Computer Science with Artificial Intelligence',
        date: '2026-11-23',
        time: '08:50',
        reason: 'Heavy traffic at Chromepet signal',
        idCardStatus: 'Retained'
      },
      {
        studentId: '23CS042',
        studentName: 'Pooja S',
        department: 'B.Sc Computer Science',
        date: '2026-11-23',
        time: '08:40',
        reason: 'Bus breakdown',
        idCardStatus: 'Retained'
      }
    ]);
    console.log('✓ Seeded Latecomer records');

    // 3. Seed Hall Bookings
    await HallBooking.deleteMany({});
    await HallBooking.insertMany([
      {
        hallName: 'Main Auditorium',
        requestedBy: 'Dr. S. Meenakshi',
        department: 'B.Sc Computer Science with Artificial Intelligence',
        purpose: 'National Level AI & Deep Learning Symposium',
        bookingDate: '2026-11-25',
        startTime: '09:30',
        endTime: '13:30',
        facilitiesNeeded: ['Projector', 'Audio / Mic System', 'Air Conditioning', 'Stage Lighting'],
        status: 'Approved',
        adminRemarks: 'Approved. Contact electrical desk for stage mics.',
        notifications: [
          { message: 'Your booking for Main Auditorium on 2026-11-25 has been APPROVED. Reason: Approved. Contact electrical desk for stage mics.' }
        ]
      },
      {
        hallName: 'Mini Auditorium',
        requestedBy: 'Prof. K. Revathi',
        department: 'B.Com General',
        purpose: 'Finance & Career Orientation Seminar',
        bookingDate: '2026-11-26',
        startTime: '10:00',
        endTime: '12:30',
        facilitiesNeeded: ['Projector', 'Audio / Mic System'],
        status: 'Pending',
        notifications: [
          { message: 'Booking request submitted for Mini Auditorium on 2026-11-26 (10:00 - 12:30). Awaiting approval.' }
        ]
      }
    ]);
    console.log('✓ Seeded Hall Bookings');

    // 4. Seed Gate Passes (Gate 4)
    await GatePass.deleteMany({});
    await GatePass.insertMany([
      {
        studentId: '23AI115',
        studentName: 'Divya M',
        department: 'B.Sc Computer Science with Artificial Intelligence',
        reason: 'Paper presentation at IIT Madras research conclave',
        passDate: '2026-11-23',
        expectedOutTime: '11:00',
        expectedInTime: '16:00',
        gate: 'Gate 4',
        status: 'Approved',
        approvedBy: 'HOD',
        geoFenceVerified: true
      },
      {
        studentId: '23DS021',
        studentName: 'Sneha V',
        department: 'B.Sc Computer Science with Data Science',
        reason: 'Medical consultation',
        passDate: '2026-11-23',
        expectedOutTime: '13:00',
        expectedInTime: '15:30',
        gate: 'Gate 4',
        status: 'Pending',
        approvedBy: ''
      }
    ]);
    console.log('✓ Seeded Gate Passes');

    // 5. Seed Events
    await Event.deleteMany({});
    await Event.insertMany([
      {
        title: 'TechVaishnav: AI Hackathon 2026',
        department: 'B.Sc Computer Science with Artificial Intelligence',
        coordinatorName: 'Dr. Meenakshi',
        venue: 'Main Auditorium',
        date: '2026-12-05',
        startTime: '09:00',
        endTime: '16:00',
        maxParticipants: 120,
        status: 'Scheduled',
        participants: [
          {
            studentId: '23AI104',
            studentName: 'Keerthana R',
            department: 'B.Sc Computer Science with Artificial Intelligence',
            attended: false
          },
          {
            studentId: '23CS012',
            studentName: 'Harini B',
            department: 'B.Sc Computer Science',
            attended: false
          }
        ]
      }
    ]);
    console.log('✓ Seeded Campus Events');

    // 6. Seed Complaints
    await Complaint.deleteMany({});
    await Complaint.insertMany([
      {
        title: 'Projector display flickering in AI Lab',
        category: 'IT & Smart Classroom Support (Projector, Wi-Fi, System)',
        block: 'IT Block',
        locationDetails: '2nd Floor, Room AI-LAB-1',
        description: 'HDMI color output intermittently flashing green while projecting.',
        reportedBy: 'Staff Member',
        reporterRole: 'Faculty / Staff',
        status: 'Assigned',
        assignedTo: 'Rajesh (IT Support)'
      },
      {
        title: 'Ceiling fan regulator stuck on high speed',
        category: 'Electrical (Fan, AC, Lights, Power)',
        block: 'Golden Jubilee Block',
        locationDetails: 'Room GJ-302',
        description: 'Regulator knob broken and cannot be turned off.',
        reportedBy: 'Student Representative',
        reporterRole: 'Student',
        status: 'Logged',
        assignedTo: 'Unassigned'
      }
    ]);
    console.log('✓ Seeded Complaints');

    console.log('\nAll 6 modules successfully seeded with SDNB Vaishnav demo data!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedDatabase();