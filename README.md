# TikTok Agency Management System

Sistem Manajemen Agency TikTok adalah aplikasi web full-stack untuk mengelola operasional PT yang bergerak di bidang live TikTok media agency.

## Project Structure

```
├── backend/                 # Node.js/Express API server
│   ├── config/             # Database and other configurations
│   ├── controllers/        # Route handlers
│   ├── middleware/         # Custom middleware functions
│   ├── models/            # Mongoose schemas
│   ├── routes/            # Express routes
│   ├── services/          # Business logic services
│   ├── utils/             # Utility functions
│   ├── tests/             # Backend tests
│   ├── .env.example       # Environment variables example
│   ├── package.json       # Backend dependencies
│   └── server.js          # Main server file
│
├── frontend/               # React.js client application
│   ├── public/            # Static files
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # React context providers
│   │   ├── hooks/         # Custom React hooks
│   │   ├── services/      # API service functions
│   │   ├── utils/         # Utility functions
│   │   ├── App.js         # Main App component
│   │   └── index.js       # React entry point
│   └── package.json       # Frontend dependencies
│
└── README.md              # This file
```

## Technology Stack

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **cors** - Cross-origin resource sharing

### Frontend
- **React.js** - UI library
- **React Router** - Client-side routing
- **Context API** - State management
- **Axios** - HTTP client
- **Chart.js** - Data visualization

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn package manager

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create environment file:
   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your configuration:
   - Set your MongoDB connection string
   - Set a secure JWT secret
   - Configure other environment variables as needed

5. Start the development server:
   ```bash
   npm run dev
   ```

The backend server will run on `http://localhost:5000`

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

The frontend application will run on `http://localhost:3000`

### Database Setup
1. Make sure MongoDB is running on your system
2. The application will automatically connect to the database specified in your `.env` file
3. Database collections will be created automatically when you start using the application

## Development Workflow

1. **Backend Development**: Add models, controllers, routes, and services in the respective directories
2. **Frontend Development**: Create components, hooks, and services in the respective directories
3. **Testing**: Write tests in the `tests/` directories for both backend and frontend
4. **Environment**: Use the `.env` file for backend configuration and environment variables

## Features

- **Talent Management**: Manage individual talents and groups
- **Attendance Tracking**: Track check-in/out and working hours
- **Contract Management**: Electronic contract management with notifications
- **Financial Management**: Cash and bank account management
- **Payroll System**: Automated salary calculations and payslips
- **SHU Management**: Profit sharing calculations and distributions
- **Revenue Tracking**: Diamond gifts and affiliate sales tracking
- **Performance Analytics**: Talent and group performance rankings
- **Comprehensive Reporting**: Financial and operational reports

## API Endpoints

The API will be available at `http://localhost:5000/api` with the following main endpoints:

- `/auth` - Authentication endpoints
- `/talents` - Talent management
- `/attendance` - Attendance tracking
- `/contracts` - Contract management
- `/finance` - Financial transactions
- `/payroll` - Payroll management
- `/shu` - SHU management
- `/reports` - Reporting endpoints

## Contributing

1. Follow the established project structure
2. Write tests for new features
3. Use consistent coding style
4. Update documentation as needed

## License

This project is proprietary software for internal use.