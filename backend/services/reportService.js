/**
 * Report Generation Service
 * Centralized service for generating comprehensive reports across all modules
 */

const Talent = require('../models/Talent');
const Attendance = require('../models/Attendance');
const Transaction = require('../models/Transaction');
const Payroll = require('../models/Payroll');
const SHU = require('../models/SHU');
const Contract = require('../models/Contract');
const Schedule = require('../models/Schedule');
const PerformanceService = require('./performanceService');

class ReportService {
  /**
   * Generate comprehensive financial report
   * @param {Date} startDate - Start date for the report period
   * @param {Date} endDate - End date for the report period
   * @param {String} category - Optional category filter (kas_besar, kas_kecil, bank)
   * @returns {Object} Financial report data
   */
  static async generateFinancialReport(startDate, endDate, category = null) {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      // Build query filter
      const filter = {
        createdAt: { $gte: start, $lte: end }
      };
      
      if (category) {
        filter.category = category;
      }

      // Get all transactions in the period
      const transactions = await Transaction.find(filter)
        .populate('talentId', 'name type')
        .sort({ createdAt: -1 });

      // Calculate totals by category
      const summary = {
        totalIncome: 0,
        totalExpense: 0,
        netIncome: 0,
        byCategory: {
          kas_besar: { income: 0, expense: 0, balance: 0 },
          kas_kecil: { income: 0, expense: 0, balance: 0 },
          bank: { income: 0, expense: 0, balance: 0 }
        },
        byType: {}
      };

      transactions.forEach(transaction => {
        const amount = transaction.amount;
        const isIncome = ['diamond_gift', 'affiliate_sale'].includes(transaction.type);
        
        if (isIncome) {
          summary.totalIncome += amount;
          summary.byCategory[transaction.category].income += amount;
        } else {
          summary.totalExpense += amount;
          summary.byCategory[transaction.category].expense += amount;
        }

        // Group by transaction type
        if (!summary.byType[transaction.type]) {
          summary.byType[transaction.type] = { count: 0, total: 0 };
        }
        summary.byType[transaction.type].count += 1;
        summary.byType[transaction.type].total += amount;
      });

      // Calculate net income and balances
      summary.netIncome = summary.totalIncome - summary.totalExpense;
      Object.keys(summary.byCategory).forEach(cat => {
        summary.byCategory[cat].balance = 
          summary.byCategory[cat].income - summary.byCategory[cat].expense;
      });

      return {
        period: { startDate: start, endDate: end },
        summary,
        transactions,
        generatedAt: new Date()
      };

    } catch (error) {
      throw new Error(`Failed to generate financial report: ${error.message}`);
    }
  }

  /**
   * Generate attendance and payroll report
   * @param {Date} startDate - Start date for the report period
   * @param {Date} endDate - End date for the report period
   * @param {String} talentId - Optional talent ID filter
   * @returns {Object} Attendance and payroll report data
   */
  static async generateAttendancePayrollReport(startDate, endDate, talentId = null) {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // Build filters
      const attendanceFilter = {
        date: { $gte: start, $lte: end }
      };
      const payrollFilter = {
        createdAt: { $gte: start, $lte: end }
      };

      if (talentId) {
        attendanceFilter.talentId = talentId;
        payrollFilter.talentId = talentId;
      }

      // Get attendance data
      const attendanceRecords = await Attendance.find(attendanceFilter)
        .populate('talentId', 'name type')
        .sort({ date: -1 });

      // Get payroll data
      const payrollRecords = await Payroll.find(payrollFilter)
        .populate('talentId', 'name type')
        .sort({ createdAt: -1 });

      // Calculate attendance summary
      const attendanceSummary = {
        totalRecords: attendanceRecords.length,
        totalHours: 0,
        averageHours: 0,
        statusBreakdown: {
          present: 0,
          absent: 0,
          late: 0,
          early_leave: 0
        },
        byTalent: {}
      };

      attendanceRecords.forEach(record => {
        attendanceSummary.totalHours += record.totalHours || 0;
        attendanceSummary.statusBreakdown[record.status] += 1;

        const talentId = record.talentId._id.toString();
        if (!attendanceSummary.byTalent[talentId]) {
          attendanceSummary.byTalent[talentId] = {
            name: record.talentId.name,
            totalHours: 0,
            daysPresent: 0,
            daysAbsent: 0
          };
        }

        attendanceSummary.byTalent[talentId].totalHours += record.totalHours || 0;
        if (record.status === 'present') {
          attendanceSummary.byTalent[talentId].daysPresent += 1;
        } else if (record.status === 'absent') {
          attendanceSummary.byTalent[talentId].daysAbsent += 1;
        }
      });

      if (attendanceRecords.length > 0) {
        attendanceSummary.averageHours = attendanceSummary.totalHours / attendanceRecords.length;
      }

      // Calculate payroll summary
      const payrollSummary = {
        totalPayrolls: payrollRecords.length,
        totalGross: 0,
        totalNet: 0,
        totalDeductions: 0,
        statusBreakdown: {
          draft: 0,
          approved: 0,
          paid: 0
        },
        byTalent: {}
      };

      payrollRecords.forEach(payroll => {
        payrollSummary.totalGross += payroll.totalGross || 0;
        payrollSummary.totalNet += payroll.totalNet || 0;
        payrollSummary.totalDeductions += 
          (payroll.components.deductions.tax || 0) +
          (payroll.components.deductions.bpjs || 0) +
          (payroll.components.deductions.other || 0);
        
        payrollSummary.statusBreakdown[payroll.status] += 1;

        const talentId = payroll.talentId._id.toString();
        if (!payrollSummary.byTalent[talentId]) {
          payrollSummary.byTalent[talentId] = {
            name: payroll.talentId.name,
            totalGross: 0,
            totalNet: 0,
            payrollCount: 0
          };
        }

        payrollSummary.byTalent[talentId].totalGross += payroll.totalGross || 0;
        payrollSummary.byTalent[talentId].totalNet += payroll.totalNet || 0;
        payrollSummary.byTalent[talentId].payrollCount += 1;
      });

      return {
        period: { startDate: start, endDate: end },
        attendance: {
          summary: attendanceSummary,
          records: attendanceRecords
        },
        payroll: {
          summary: payrollSummary,
          records: payrollRecords
        },
        generatedAt: new Date()
      };

    } catch (error) {
      throw new Error(`Failed to generate attendance/payroll report: ${error.message}`);
    }
  }

  /**
   * Generate performance and revenue report
   * @param {Date} startDate - Start date for the report period
   * @param {Date} endDate - End date for the report period
   * @param {Boolean} includeIndividual - Include individual talent performance
   * @param {Boolean} includeGroup - Include group talent performance
   * @returns {Object} Performance and revenue report data
   */
  static async generatePerformanceRevenueReport(startDate, endDate, includeIndividual = true, includeGroup = true) {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // Get performance rankings
      const type = includeIndividual && includeGroup ? 'both' : 
                   includeIndividual ? 'individual' : 'group';
      
      const rankings = await PerformanceService.generateTalentRankings(start, end, type);

      // Get revenue data
      const revenueFilter = {
        createdAt: { $gte: start, $lte: end },
        type: { $in: ['diamond_gift', 'affiliate_sale'] }
      };

      const revenueTransactions = await Transaction.find(revenueFilter)
        .populate('talentId', 'name type')
        .sort({ createdAt: -1 });

      // Calculate revenue summary
      const revenueSummary = {
        totalRevenue: 0,
        diamondRevenue: 0,
        affiliateRevenue: 0,
        transactionCount: revenueTransactions.length,
        byTalent: {},
        topEarners: []
      };

      revenueTransactions.forEach(transaction => {
        const amount = transaction.amount;
        revenueSummary.totalRevenue += amount;

        if (transaction.type === 'diamond_gift') {
          revenueSummary.diamondRevenue += amount;
        } else if (transaction.type === 'affiliate_sale') {
          revenueSummary.affiliateRevenue += amount;
        }

        if (transaction.talentId) {
          const talentId = transaction.talentId._id.toString();
          if (!revenueSummary.byTalent[talentId]) {
            revenueSummary.byTalent[talentId] = {
              name: transaction.talentId.name,
              type: transaction.talentId.type,
              totalRevenue: 0,
              diamondRevenue: 0,
              affiliateRevenue: 0,
              transactionCount: 0
            };
          }

          revenueSummary.byTalent[talentId].totalRevenue += amount;
          revenueSummary.byTalent[talentId].transactionCount += 1;

          if (transaction.type === 'diamond_gift') {
            revenueSummary.byTalent[talentId].diamondRevenue += amount;
          } else if (transaction.type === 'affiliate_sale') {
            revenueSummary.byTalent[talentId].affiliateRevenue += amount;
          }
        }
      });

      // Get top earners
      revenueSummary.topEarners = Object.values(revenueSummary.byTalent)
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, 10);

      return {
        period: { startDate: start, endDate: end },
        performance: {
          rankings,
          summary: {
            totalActiveTalents: rankings.individual ? rankings.individual.length : 0,
            totalActiveGroups: rankings.group ? rankings.group.length : 0,
            topPerformers: {
              individual: rankings.individual && rankings.individual.length > 0 ? rankings.individual[0] : null,
              group: rankings.group && rankings.group.length > 0 ? rankings.group[0] : null
            }
          }
        },
        revenue: {
          summary: revenueSummary,
          transactions: revenueTransactions
        },
        generatedAt: new Date()
      };

    } catch (error) {
      throw new Error(`Failed to generate performance/revenue report: ${error.message}`);
    }
  }

  /**
   * Generate comprehensive dashboard report
   * @param {Date} startDate - Start date for the report period
   * @param {Date} endDate - End date for the report period
   * @returns {Object} Comprehensive dashboard report data
   */
  static async generateDashboardReport(startDate, endDate) {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // Get all reports in parallel
      const [
        financialReport,
        attendancePayrollReport,
        performanceRevenueReport
      ] = await Promise.all([
        this.generateFinancialReport(startDate, endDate),
        this.generateAttendancePayrollReport(startDate, endDate),
        this.generatePerformanceRevenueReport(startDate, endDate, true, true)
      ]);

      // Get additional dashboard metrics
      const totalTalents = await Talent.countDocuments({ status: 'active' });
      const activeContracts = await Contract.countDocuments({ status: 'active' });
      const upcomingSchedules = await Schedule.countDocuments({
        startTime: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
      });

      return {
        period: { startDate: start, endDate: end },
        overview: {
          totalActiveTalents,
          activeContracts,
          upcomingSchedules,
          totalRevenue: performanceRevenueReport.revenue.summary.totalRevenue,
          totalExpenses: financialReport.summary.totalExpense,
          netIncome: financialReport.summary.netIncome
        },
        financial: financialReport,
        attendancePayroll: attendancePayrollReport,
        performanceRevenue: performanceRevenueReport,
        generatedAt: new Date()
      };

    } catch (error) {
      throw new Error(`Failed to generate dashboard report: ${error.message}`);
    }
  }

  /**
   * Generate SHU report
   * @param {String} shuId - SHU record ID
   * @returns {Object} Detailed SHU report data
   */
  static async generateSHUReport(shuId) {
    try {
      const shu = await SHU.findById(shuId)
        .populate('distributions.talentId', 'name type')
        .populate('approvedBy', 'username');

      if (!shu) {
        throw new Error('SHU record not found');
      }

      // Calculate additional metrics
      const totalDistributed = shu.distributions.reduce((sum, dist) => sum + dist.amount, 0);
      const averageDistribution = totalDistributed / shu.distributions.length;
      
      const distributionsByType = {
        individual: shu.distributions.filter(d => d.talentId.type === 'individual'),
        group: shu.distributions.filter(d => d.talentId.type === 'group')
      };

      return {
        shu,
        metrics: {
          totalDistributed,
          averageDistribution,
          distributionCount: shu.distributions.length,
          distributionsByType: {
            individual: {
              count: distributionsByType.individual.length,
              total: distributionsByType.individual.reduce((sum, d) => sum + d.amount, 0)
            },
            group: {
              count: distributionsByType.group.length,
              total: distributionsByType.group.reduce((sum, d) => sum + d.amount, 0)
            }
          }
        },
        generatedAt: new Date()
      };

    } catch (error) {
      throw new Error(`Failed to generate SHU report: ${error.message}`);
    }
  }
}

module.exports = ReportService;