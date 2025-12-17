/**
 * Report Controller
 * Handles comprehensive reporting across all modules
 */

const ReportService = require('../services/reportService');

/**
 * @desc    Generate financial report
 * @route   GET /api/reports/financial
 * @access  Private (Admin, Finance, Manager)
 */
exports.getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const report = await ReportService.generateFinancialReport(startDate, endDate, category);

    res.status(200).json({
      success: true,
      data: report,
      message: 'Financial report generated successfully'
    });

  } catch (error) {
    console.error('Error generating financial report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate financial report',
      details: error.message
    });
  }
};

/**
 * @desc    Generate attendance and payroll report
 * @route   GET /api/reports/attendance-payroll
 * @access  Private (Admin, HR, Manager)
 */
exports.getAttendancePayrollReport = async (req, res) => {
  try {
    const { startDate, endDate, talentId } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const report = await ReportService.generateAttendancePayrollReport(startDate, endDate, talentId);

    res.status(200).json({
      success: true,
      data: report,
      message: 'Attendance and payroll report generated successfully'
    });

  } catch (error) {
    console.error('Error generating attendance/payroll report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate attendance and payroll report',
      details: error.message
    });
  }
};

/**
 * @desc    Generate performance and revenue report
 * @route   GET /api/reports/performance-revenue
 * @access  Private (Admin, Manager)
 */
exports.getPerformanceRevenueReport = async (req, res) => {
  try {
    const { startDate, endDate, includeIndividual = true, includeGroup = true } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const report = await ReportService.generatePerformanceRevenueReport(
      startDate, 
      endDate, 
      includeIndividual === 'true', 
      includeGroup === 'true'
    );

    res.status(200).json({
      success: true,
      data: report,
      message: 'Performance and revenue report generated successfully'
    });

  } catch (error) {
    console.error('Error generating performance/revenue report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate performance and revenue report',
      details: error.message
    });
  }
};

/**
 * @desc    Generate comprehensive dashboard report
 * @route   GET /api/reports/dashboard
 * @access  Private (Admin, Manager)
 */
exports.getDashboardReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }

    const report = await ReportService.generateDashboardReport(startDate, endDate);

    res.status(200).json({
      success: true,
      data: report,
      message: 'Dashboard report generated successfully'
    });

  } catch (error) {
    console.error('Error generating dashboard report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate dashboard report',
      details: error.message
    });
  }
};

/**
 * @desc    Generate SHU report
 * @route   GET /api/reports/shu/:shuId
 * @access  Private (Admin, Finance, Manager)
 */
exports.getSHUReport = async (req, res) => {
  try {
    const { shuId } = req.params;

    if (!shuId) {
      return res.status(400).json({
        success: false,
        error: 'SHU ID is required'
      });
    }

    const report = await ReportService.generateSHUReport(shuId);

    res.status(200).json({
      success: true,
      data: report,
      message: 'SHU report generated successfully'
    });

  } catch (error) {
    console.error('Error generating SHU report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate SHU report',
      details: error.message
    });
  }
};

/**
 * @desc    Get available report types
 * @route   GET /api/reports/types
 * @access  Private
 */
exports.getReportTypes = async (req, res) => {
  try {
    const reportTypes = [
      {
        id: 'financial',
        name: 'Financial Report',
        description: 'Comprehensive financial transactions and balance report',
        endpoint: '/api/reports/financial',
        requiredParams: ['startDate', 'endDate'],
        optionalParams: ['category']
      },
      {
        id: 'attendance-payroll',
        name: 'Attendance & Payroll Report',
        description: 'Employee attendance tracking and payroll summary',
        endpoint: '/api/reports/attendance-payroll',
        requiredParams: ['startDate', 'endDate'],
        optionalParams: ['talentId']
      },
      {
        id: 'performance-revenue',
        name: 'Performance & Revenue Report',
        description: 'Talent performance rankings and revenue analysis',
        endpoint: '/api/reports/performance-revenue',
        requiredParams: ['startDate', 'endDate'],
        optionalParams: ['includeIndividual', 'includeGroup']
      },
      {
        id: 'dashboard',
        name: 'Dashboard Report',
        description: 'Comprehensive overview of all key metrics',
        endpoint: '/api/reports/dashboard',
        requiredParams: ['startDate', 'endDate'],
        optionalParams: []
      },
      {
        id: 'shu',
        name: 'SHU Report',
        description: 'Detailed profit sharing (SHU) distribution report',
        endpoint: '/api/reports/shu/:shuId',
        requiredParams: ['shuId'],
        optionalParams: []
      }
    ];

    res.status(200).json({
      success: true,
      data: reportTypes,
      message: 'Report types retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting report types:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get report types'
    });
  }
};