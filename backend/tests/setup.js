// Test setup file
// This file runs before each test suite

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.MONGODB_URI = 'mongodb://localhost:27017/tiktok-agency-test';

// Global test utilities can be added here
global.testUtils = {
  // Add common test utilities here
};