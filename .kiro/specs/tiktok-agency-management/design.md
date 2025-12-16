# Design Document - Sistem Manajemen Agency TikTok

## Overview

Sistem Manajemen Agency TikTok adalah aplikasi web full-stack yang dibangun menggunakan arsitektur REST API dengan Node.js/Express sebagai backend dan React.js sebagai frontend. Sistem ini dirancang untuk mengelola seluruh aspek operasional PT yang bergerak di bidang live TikTok media agency, mulai dari manajemen talent, keuangan, HRM, hingga pelaporan performa.

Arsitektur sistem menggunakan pola MVC (Model-View-Controller) dengan pemisahan yang jelas antara layer presentasi (React), business logic (Express controllers), dan data persistence (MongoDB). Sistem mengimplementasikan JWT-based authentication untuk keamanan dan role-based access control untuk otorisasi.

## Architecture

### High-Level Architecture

```
┌─────────────────┐    HTTP/REST API    ┌─────────────────┐
│   React.js      │◄──────────────────►│   Express.js    │
│   Frontend      │                     │   Backend       │
│                 │                     │                 │
│ - Components    │                     │ - Controllers   │
│ - Context API   │                     │ - Middleware    │
│ - Routing       │                     │ - Routes        │
└─────────────────┘                     └─────────────────┘
                                                 │
                                                 │ Mongoose ODM
                                                 ▼
                                        ┌─────────────────┐
                                        │   MongoDB       │
                                        │   Database      │
                                        │                 │
                                        │ - Collections   │
                                        │ - Indexes       │
                                        │ - Aggregations  │
                                        └─────────────────┘
```

### Technology Stack

**Backend:**
- Node.js dengan Express.js framework
- MongoDB dengan Mongoose ODM
- JWT untuk authentication
- bcryptjs untuk password hashing
- cors untuk cross-origin requests

**Frontend:**
- React.js dengan functional components dan hooks
- Context API untuk state management
- React Router untuk navigation
- Axios untuk HTTP requests
- Chart.js untuk visualisasi grafik

## Components and Interfaces

### Backend Components

#### 1. Authentication Layer
- **AuthController**: Mengelola login, register, dan token validation
- **AuthMiddleware**: Middleware untuk proteksi routes dan role verification
- **JWT Service**: Utility untuk generate dan verify JWT tokens

#### 2. Core Controllers
- **TalentController**: CRUD operations untuk talent individual dan grup
- **AttendanceController**: Manajemen absensi dan jam kerja
- **ContractController**: Pengelolaan kontrak elektronik
- **FinanceController**: Manajemen kas, bank, dan transaksi keuangan
- **PayrollController**: Perhitungan dan processing gaji
- **SHUController**: Manajemen Sisa Hasil Usaha
- **RevenueController**: Tracking diamond gifts dan affiliate income
- **ReportController**: Generate laporan dan analytics

#### 3. Service Layer
- **CalculationService**: Business logic untuk perhitungan komisi, gaji, dan SHU
- **NotificationService**: Sistem notifikasi untuk kontrak expiry dan events
- **ValidationService**: Validasi data dan business rules
- **ReportService**: Generate berbagai jenis laporan

### Frontend Components

#### 1. Authentication Components
- **LoginPage**: Form login dengan validation
- **AuthContext**: Global state management untuk authentication
- **ProtectedRoute**: Component wrapper untuk route protection

#### 2. Core Feature Components
- **TalentManagement**: CRUD interface untuk talent
- **AttendanceTracker**: Interface untuk check-in/out dan laporan absensi
- **ContractManager**: Manajemen kontrak dengan status tracking
- **FinanceDashboard**: Overview keuangan dan transaksi
- **PayrollSystem**: Interface untuk processing gaji
- **RevenueTracker**: Tracking diamond gifts dan affiliate income

#### 3. Reporting Components
- **PerformanceCharts**: Grafik talent dan grup terbaik
- **FinancialReports**: Laporan keuangan komprehensif
- **Dashboard**: Overview metrics dan KPI utama

#### 4. Shared Components
- **DataTable**: Reusable table component dengan sorting dan filtering
- **Modal**: Reusable modal untuk forms dan confirmations
- **LoadingSpinner**: Loading indicator
- **ErrorBoundary**: Error handling component

## Data Models

### User Model
```javascript
{
  _id: ObjectId,
  username: String (required, unique),
  email: String (required, unique),
  password: String (required, hashed),
  role: String (enum: ['admin', 'finance', 'hr', 'manager']),
  isActive: Boolean (default: true),
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Talent Model
```javascript
{
  _id: ObjectId,
  name: String (required),
  email: String (unique),
  phone: String,
  type: String (enum: ['individual', 'group']),
  status: String (enum: ['active', 'inactive', 'archived']),
  joinDate: Date,
  contractId: ObjectId (ref: 'Contract'),
  groupMembers: [ObjectId] (ref: 'Talent'), // for group type
  parentGroup: ObjectId (ref: 'Talent'), // for individual in group
  commissionRate: {
    diamond: Number (default: 0.5),
    affiliate: Number (default: 0.3)
  },
  bankAccount: {
    accountNumber: String,
    bankName: String,
    accountHolder: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Contract Model
```javascript
{
  _id: ObjectId,
  contractNumber: String (required, unique),
  talentId: ObjectId (ref: 'Talent', required),
  startDate: Date (required),
  endDate: Date (required),
  status: String (enum: ['active', 'expired', 'renewed', 'terminated']),
  terms: {
    commissionRate: {
      diamond: Number,
      affiliate: Number
    },
    minimumHours: Number,
    bonusStructure: Object
  },
  documents: [String], // file paths
  createdBy: ObjectId (ref: 'User'),
  createdAt: Date,
  updatedAt: Date
}
```

### Attendance Model
```javascript
{
  _id: ObjectId,
  talentId: ObjectId (ref: 'Talent', required),
  date: Date (required),
  checkIn: Date,
  checkOut: Date,
  totalHours: Number,
  status: String (enum: ['present', 'absent', 'late', 'early_leave']),
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Transaction Model
```javascript
{
  _id: ObjectId,
  type: String (enum: ['diamond_gift', 'affiliate_sale', 'salary', 'shu', 'expense', 'bank_transfer']),
  category: String (enum: ['kas_besar', 'kas_kecil', 'bank']),
  amount: Number (required),
  description: String (required),
  talentId: ObjectId (ref: 'Talent'), // nullable for non-talent transactions
  bankAccount: String, // for bank transactions
  referenceNumber: String,
  status: String (enum: ['pending', 'completed', 'failed']),
  metadata: {
    diamondCount: Number, // for diamond_gift type
    productId: String, // for affiliate_sale type
    conversionRate: Number // for diamond to rupiah
  },
  createdBy: ObjectId (ref: 'User'),
  createdAt: Date,
  updatedAt: Date
}
```

### Schedule Model
```javascript
{
  _id: ObjectId,
  title: String (required),
  type: String (enum: ['live_stream', 'event', 'meeting']),
  talentIds: [ObjectId] (ref: 'Talent'),
  startTime: Date (required),
  endTime: Date (required),
  description: String,
  status: String (enum: ['scheduled', 'ongoing', 'completed', 'cancelled']),
  targetMetrics: {
    expectedViewers: Number,
    targetDiamonds: Number
  },
  createdBy: ObjectId (ref: 'User'),
  createdAt: Date,
  updatedAt: Date
}
```

### Payroll Model
```javascript
{
  _id: ObjectId,
  talentId: ObjectId (ref: 'Talent', required),
  period: {
    month: Number (required),
    year: Number (required)
  },
  components: {
    baseSalary: Number,
    diamondCommission: Number,
    affiliateCommission: Number,
    bonus: Number,
    overtime: Number,
    deductions: {
      tax: Number,
      bpjs: Number,
      other: Number
    }
  },
  totalGross: Number,
  totalNet: Number,
  status: String (enum: ['draft', 'approved', 'paid']),
  paidDate: Date,
  createdBy: ObjectId (ref: 'User'),
  createdAt: Date,
  updatedAt: Date
}
```

### SHU Model
```javascript
{
  _id: ObjectId,
  period: {
    type: String (enum: ['monthly', 'yearly']),
    month: Number, // nullable for yearly
    year: Number (required)
  },
  totalRevenue: Number (required),
  totalExpense: Number (required),
  netProfit: Number (required),
  distributionRate: Number (default: 0.6), // percentage to distribute
  totalDistribution: Number,
  distributions: [{
    talentId: ObjectId (ref: 'Talent'),
    performanceScore: Number,
    percentage: Number,
    amount: Number
  }],
  status: String (enum: ['calculated', 'approved', 'distributed']),
  approvedBy: ObjectId (ref: 'User'),
  createdAt: Date,
  updatedAt: Date
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Berdasarkan analisis prework untuk acceptance criteria, berikut adalah correctness properties yang dapat diuji:

### Property 1: Talent Data Integrity
*For any* talent creation or update operation, all required fields should be properly stored and data relationships should remain valid
**Validates: Requirements 1.1, 1.3**

### Property 2: Group Membership Consistency  
*For any* group talent creation, all referenced individual talents should exist and proper parent-child relationships should be established
**Validates: Requirements 1.2**

### Property 3: Attendance Time Calculation Accuracy
*For any* attendance record with valid check-in and check-out times, the calculated total hours should equal the time difference between check-out and check-in
**Validates: Requirements 2.2**

### Property 4: Contract Number Uniqueness
*For any* new contract creation, the generated contract number should be unique across all existing contracts in the system
**Validates: Requirements 3.2**

### Property 5: Cash Balance Consistency
*For any* sequence of cash transactions, the final balance should equal the initial balance plus all credits minus all debits
**Validates: Requirements 4.3**

### Property 6: Bank Transfer Integrity
*For any* inter-bank transfer, the amount debited from the source bank should equal the amount credited to the destination bank
**Validates: Requirements 5.5**

### Property 7: Schedule Conflict Prevention
*For any* talent, no two scheduled events should have overlapping time periods
**Validates: Requirements 6.2**

### Property 8: Payroll Net Calculation
*For any* payroll calculation, the total net salary should equal gross salary minus all deductions (tax, BPJS, other)
**Validates: Requirements 7.1, 7.2**

### Property 9: SHU Distribution Conservation
*For any* SHU distribution period, the sum of all individual talent distributions should equal the total distribution amount
**Validates: Requirements 8.2**

### Property 10: Diamond Commission Calculation
*For any* diamond gift transaction, the calculated talent commission should equal the diamond rupiah value multiplied by the talent's commission rate
**Validates: Requirements 9.2**

### Property 11: Affiliate Commission Accuracy
*For any* affiliate sale transaction, the commission amount should equal the sale amount multiplied by the talent's affiliate commission rate
**Validates: Requirements 10.2**

### Property 12: Performance Ranking Order
*For any* performance evaluation period, talents should be ranked in descending order of their calculated performance scores
**Validates: Requirements 11.2**

### Property 13: Group Performance Aggregation
*For any* group talent, the group performance score should equal the sum of all individual member performance scores
**Validates: Requirements 12.2**

### Property 14: JWT Token Validation
*For any* valid JWT token, the system should successfully decode and verify the token to extract correct user information
**Validates: Requirements 13.1**

## Error Handling

### Backend Error Handling Strategy

#### 1. Centralized Error Middleware
```javascript
// Global error handler middleware
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  console.error(err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new ErrorResponse(message, 404);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = new ErrorResponse(message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message);
    error = new ErrorResponse(message, 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error'
  });
};
```

#### 2. Custom Error Classes
- **ValidationError**: For input validation failures
- **AuthenticationError**: For authentication failures
- **AuthorizationError**: For insufficient permissions
- **NotFoundError**: For resource not found
- **BusinessLogicError**: For business rule violations

#### 3. Controller Error Handling Pattern
```javascript
// Async wrapper for controllers
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Usage in controllers
exports.createTalent = asyncHandler(async (req, res, next) => {
  try {
    // Controller logic
  } catch (error) {
    return next(new ErrorResponse('Failed to create talent', 400));
  }
});
```

### Frontend Error Handling Strategy

#### 1. Error Boundary Component
```javascript
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

#### 2. API Error Handling
```javascript
// Axios interceptor for global error handling
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle authentication errors
      logout();
      navigate('/login');
    }
    return Promise.reject(error);
  }
);
```

#### 3. Form Validation
- Client-side validation untuk immediate feedback
- Server-side validation untuk security dan data integrity
- Error state management dalam form components

## Testing Strategy

### Unit Testing Approach

**Framework**: Jest untuk backend, Jest + React Testing Library untuk frontend

**Unit Test Coverage**:
- **Controller Functions**: Test individual CRUD operations dengan mock data
- **Service Functions**: Test business logic calculations (payroll, SHU, commissions)
- **Utility Functions**: Test helper functions untuk validasi dan formatting
- **React Components**: Test component rendering dan user interactions
- **Authentication Middleware**: Test JWT validation dan role-based access

**Example Unit Tests**:
- Test payroll calculation dengan berbagai skenario gaji dan potongan
- Test diamond gift commission calculation dengan rate yang berbeda
- Test schedule conflict detection dengan overlapping times
- Test form validation dengan invalid inputs

### Property-Based Testing Approach

**Framework**: fast-check untuk JavaScript property-based testing

**Configuration**: Setiap property test akan dijalankan minimum 100 iterasi untuk memastikan coverage yang memadai

**Property Test Requirements**:
- Setiap property test harus diberi tag komentar yang mereferensikan correctness property dari design document
- Format tag: `**Feature: tiktok-agency-management, Property {number}: {property_text}**`
- Setiap correctness property harus diimplementasikan oleh SATU property-based test

**Property Test Coverage**:
- **Data Consistency Properties**: Test bahwa operasi CRUD mempertahankan integritas data
- **Calculation Properties**: Test bahwa perhitungan matematika (gaji, komisi, SHU) selalu akurat
- **Business Rule Properties**: Test bahwa aturan bisnis selalu diterapkan konsisten
- **Relationship Properties**: Test bahwa relasi antar entitas selalu valid

**Example Property Tests**:
```javascript
// Property 8: Payroll Calculation Accuracy
test('**Feature: tiktok-agency-management, Property 8: Payroll calculation accuracy**', () => {
  fc.assert(fc.property(
    fc.record({
      baseSalary: fc.nat(10000000),
      commission: fc.nat(5000000),
      bonus: fc.nat(2000000),
      taxRate: fc.float(0, 0.3),
      bpjsRate: fc.float(0, 0.05)
    }),
    (payrollData) => {
      const grossSalary = payrollData.baseSalary + payrollData.commission + payrollData.bonus;
      const totalDeductions = (grossSalary * payrollData.taxRate) + (grossSalary * payrollData.bpjsRate);
      const netSalary = calculateNetSalary(payrollData);
      
      expect(netSalary).toBe(grossSalary - totalDeductions);
    }
  ), { numRuns: 100 });
});
```

### Integration Testing

**Scope**: Test integrasi antar komponen dan API endpoints
- Test complete user workflows (login → create talent → assign schedule)
- Test database operations dengan real MongoDB test instance
- Test API endpoints dengan authentication dan authorization
- Test frontend-backend integration dengan mock API responses

### Testing Execution Strategy

**Development Workflow**:
1. Implement feature code first
2. Write unit tests untuk specific examples dan edge cases
3. Write property tests untuk universal properties
4. Run tests dan fix any failures
5. Integration testing untuk end-to-end workflows

**Continuous Testing**:
- Unit tests dijalankan pada setiap commit
- Property tests dijalankan pada pull request
- Integration tests dijalankan pada deployment ke staging
- Performance tests dijalankan secara berkala

**Test Data Management**:
- Use factories untuk generate test data
- Separate test database untuk isolation
- Cleanup test data setelah setiap test suite
- Mock external services (payment gateways, notification services)