const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Talent = require('../models/Talent');
const Attendance = require('../models/Attendance');

describe('Attendance Controller', () => {
  let authToken;
  let testTalent;
  let testUser;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
  });

  beforeEach(async () => {
    // Clean up database
    await User.deleteMany({});
    await Talent.deleteMany({});
    await Attendance.deleteMany({});

    // Create test user
    testUser = await User.create({
      username: 'testadmin',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });

    // Create test talent
    testTalent = await Talent.create({
      name: 'Test Talent',
      email: 'talent@test.com',
      phone: '1234567890',
      type: 'individual',
      status: 'active',
      joinDate: new Date()
    });

    // Get auth token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'password123'
      });

    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    // Clean up and close connection
    await User.deleteMany({});
    await Talent.deleteMany({});
    await Attendance.deleteMany({});
    await mongoose.connection.close();
  });

  describe('POST /api/attendance/checkin', () => {
    it('should successfully check in a talent', async () => {
      const response = await request(app)
        .post('/api/attendance/checkin')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('present');
      expect(response.body.data.checkIn).toBeDefined();
    });

    it('should prevent double check-in for the same date', async () => {
      // First check-in
      await request(app)
        .post('/api/attendance/checkin')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      // Second check-in attempt
      const response = await request(app)
        .post('/api/attendance/checkin')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Already checked in');
    });
  });

  describe('POST /api/attendance/checkout', () => {
    it('should successfully check out a talent', async () => {
      // First check in
      await request(app)
        .post('/api/attendance/checkin')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      // Then check out
      const response = await request(app)
        .post('/api/attendance/checkout')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.checkOut).toBeDefined();
      expect(response.body.data.totalHours).toBeGreaterThan(0);
    });

    it('should prevent checkout without checkin', async () => {
      const response = await request(app)
        .post('/api/attendance/checkout')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Must check in before checking out');
    });
  });

  describe('POST /api/attendance/absent', () => {
    it('should successfully mark talent as absent', async () => {
      const response = await request(app)
        .post('/api/attendance/absent')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          talentId: testTalent._id,
          date: new Date().toISOString(),
          reason: 'Sick leave'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('absent');
      expect(response.body.data.notes).toBe('Sick leave');
    });
  });

  describe('GET /api/attendance/monthly-hours/:talentId', () => {
    it('should return monthly hours report', async () => {
      // Create some attendance records
      const today = new Date();
      await Attendance.create({
        talentId: testTalent._id,
        date: today,
        checkIn: new Date(today.getTime() - 8 * 60 * 60 * 1000), // 8 hours ago
        checkOut: today,
        status: 'present',
        totalHours: 8
      });

      const response = await request(app)
        .get(`/api/attendance/monthly-hours/${testTalent._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          year: today.getFullYear(),
          month: today.getMonth() + 1
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalHours).toBe(8);
      expect(response.body.data.presentDays).toBe(1);
    });
  });

  describe('GET /api/attendance/report', () => {
    it('should return attendance report for date range', async () => {
      // Create test attendance record
      const today = new Date();
      await Attendance.create({
        talentId: testTalent._id,
        date: today,
        checkIn: new Date(today.getTime() - 8 * 60 * 60 * 1000),
        checkOut: today,
        status: 'present',
        totalHours: 8
      });

      const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
      const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);

      const response = await request(app)
        .get('/api/attendance/report')
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.summary.totalRecords).toBe(1);
      expect(response.body.data.summary.presentCount).toBe(1);
      expect(response.body.data.summary.totalHours).toBe(8);
    });
  });
});