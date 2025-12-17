const PerformanceService = require('../services/performanceService');
const Talent = require('../models/Talent');

/**
 * Analytics Controller
 * Handles performance analytics, rankings, and reporting
 */

/**
 * Get talent rankings for a specific period
 * @route GET /api/analytics/rankings
 * @access Private
 */
exports.getTalentRankings = async (req, res) => {
  try {
    const { startDate, endDate, type = 'all' } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Validate type parameter
    if (!['all', 'individual', 'group'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be one of: all, individual, group'
      });
    }

    // Generate rankings
    const rankings = await PerformanceService.generateTalentRankings(start, end, type);

    res.status(200).json({
      success: true,
      data: rankings,
      message: 'Talent rankings retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting talent rankings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve talent rankings',
      error: error.message
    });
  }
};

/**
 * Get individual talent performance details
 * @route GET /api/analytics/talent/:id/performance
 * @access Private
 */
exports.getTalentPerformance = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Check if talent exists
    const talent = await Talent.findById(id);
    if (!talent) {
      return res.status(404).json({
        success: false,
        message: 'Talent not found'
      });
    }

    // Calculate performance
    const performance = await PerformanceService.calculateTalentPerformance(id, start, end);

    res.status(200).json({
      success: true,
      data: performance,
      message: 'Talent performance retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting talent performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve talent performance',
      error: error.message
    });
  }
};

/**
 * Get group performance details
 * @route GET /api/analytics/group/:id/performance
 * @access Private
 */
exports.getGroupPerformance = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Check if group exists and is of type 'group'
    const group = await Talent.findById(id);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    if (group.type !== 'group') {
      return res.status(400).json({
        success: false,
        message: 'Specified talent is not a group'
      });
    }

    // Calculate group performance
    const performance = await PerformanceService.calculateGroupPerformance(id, start, end);

    res.status(200).json({
      success: true,
      data: performance,
      message: 'Group performance retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting group performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve group performance',
      error: error.message
    });
  }
};

/**
 * Compare performance between multiple talents
 * @route POST /api/analytics/compare
 * @access Private
 */
exports.compareTalentPerformance = async (req, res) => {
  try {
    const { talentIds, startDate, endDate } = req.body;

    // Validate required parameters
    if (!talentIds || !Array.isArray(talentIds) || talentIds.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'At least 2 talent IDs are required for comparison'
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Validate that all talent IDs exist
    const talents = await Talent.find({ _id: { $in: talentIds } });
    if (talents.length !== talentIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more talents not found'
      });
    }

    // Compare performance
    const comparison = await PerformanceService.compareTalentPerformance(talentIds, start, end);

    res.status(200).json({
      success: true,
      data: comparison,
      message: 'Talent performance comparison completed successfully'
    });

  } catch (error) {
    console.error('Error comparing talent performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compare talent performance',
      error: error.message
    });
  }
};

/**
 * Get performance trends for a talent over multiple periods
 * @route GET /api/analytics/talent/:id/trends
 * @access Private
 */
exports.getTalentPerformanceTrends = async (req, res) => {
  try {
    const { id } = req.params;
    const { periods } = req.query;

    // Validate talent exists
    const talent = await Talent.findById(id);
    if (!talent) {
      return res.status(404).json({
        success: false,
        message: 'Talent not found'
      });
    }

    // Parse periods parameter
    let periodsArray;
    try {
      periodsArray = JSON.parse(periods);
    } catch (parseError) {
      return res.status(400).json({
        success: false,
        message: 'Invalid periods format. Expected JSON array of {startDate, endDate} objects'
      });
    }

    if (!Array.isArray(periodsArray) || periodsArray.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Periods must be a non-empty array'
      });
    }

    // Validate each period
    const validatedPeriods = periodsArray.map((period, index) => {
      if (!period.startDate || !period.endDate) {
        throw new Error(`Period ${index + 1} must have startDate and endDate`);
      }

      const start = new Date(period.startDate);
      const end = new Date(period.endDate);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error(`Period ${index + 1} has invalid date format`);
      }

      if (start >= end) {
        throw new Error(`Period ${index + 1}: start date must be before end date`);
      }

      return { startDate: start, endDate: end };
    });

    // Get performance trends
    const trends = await PerformanceService.getTalentPerformanceTrends(id, validatedPeriods);

    res.status(200).json({
      success: true,
      data: trends,
      message: 'Talent performance trends retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting talent performance trends:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve talent performance trends',
      error: error.message
    });
  }
};

/**
 * Generate comprehensive performance report
 * @route GET /api/analytics/report
 * @access Private
 */
exports.generatePerformanceReport = async (req, res) => {
  try {
    const { startDate, endDate, includeIndividual = true, includeGroup = true } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Generate comprehensive report
    const report = {
      period: { startDate: start, endDate: end },
      generatedAt: new Date(),
      summary: {
        totalActiveTalents: 0,
        totalActiveGroups: 0,
        topPerformers: {
          individual: null,
          group: null
        },
        averageScores: {
          individual: { total: 0, revenue: 0, attendance: 0, consistency: 0 },
          group: { total: 0, revenue: 0, attendance: 0, consistency: 0 }
        }
      },
      rankings: {}
    };

    // Get rankings based on parameters
    let type = 'all';
    if (includeIndividual === 'true' && includeGroup !== 'true') {
      type = 'individual';
    } else if (includeGroup === 'true' && includeIndividual !== 'true') {
      type = 'group';
    }

    const rankings = await PerformanceService.generateTalentRankings(start, end, type);
    report.rankings = rankings;

    // Calculate summary statistics
    if (rankings.individual && rankings.individual.length > 0) {
      report.summary.totalActiveTalents = rankings.individual.length;
      report.summary.topPerformers.individual = rankings.individual[0];
      
      // Calculate average scores for individuals
      const individualScores = rankings.individual.map(r => r.scores);
      report.summary.averageScores.individual = {
        total: individualScores.reduce((sum, s) => sum + s.total, 0) / individualScores.length,
        revenue: individualScores.reduce((sum, s) => sum + s.revenue, 0) / individualScores.length,
        attendance: individualScores.reduce((sum, s) => sum + s.attendance, 0) / individualScores.length,
        consistency: individualScores.reduce((sum, s) => sum + s.consistency, 0) / individualScores.length
      };
    }

    if (rankings.group && rankings.group.length > 0) {
      report.summary.totalActiveGroups = rankings.group.length;
      report.summary.topPerformers.group = rankings.group[0];
      
      // Calculate average scores for groups
      const groupScores = rankings.group.map(r => r.scores);
      report.summary.averageScores.group = {
        total: groupScores.reduce((sum, s) => sum + s.total, 0) / groupScores.length,
        revenue: groupScores.reduce((sum, s) => sum + s.revenue, 0) / groupScores.length,
        attendance: groupScores.reduce((sum, s) => sum + s.attendance, 0) / groupScores.length,
        consistency: groupScores.reduce((sum, s) => sum + s.consistency, 0) / groupScores.length
      };
    }

    // Round all average scores to 2 decimal places
    Object.keys(report.summary.averageScores).forEach(category => {
      Object.keys(report.summary.averageScores[category]).forEach(metric => {
        report.summary.averageScores[category][metric] = 
          Math.round(report.summary.averageScores[category][metric] * 100) / 100;
      });
    });

    res.status(200).json({
      success: true,
      data: report,
      message: 'Performance report generated successfully'
    });

  } catch (error) {
    console.error('Error generating performance report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate performance report',
      error: error.message
    });
  }
};

/**
 * Get real-time performance updates
 * @route GET /api/analytics/realtime
 * @access Private
 */
exports.getRealtimePerformance = async (req, res) => {
  try {
    // Get current month performance for quick overview
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Get top 5 individual and group performers for current month
    const rankings = await PerformanceService.generateTalentRankings(startOfMonth, endOfMonth, 'all');

    const realtimeData = {
      period: { 
        startDate: startOfMonth, 
        endDate: endOfMonth,
        description: 'Current Month'
      },
      lastUpdated: new Date(),
      topPerformers: {
        individual: rankings.individual.slice(0, 5), // Top 5 individuals
        group: rankings.group.slice(0, 5) // Top 5 groups
      },
      summary: {
        totalIndividuals: rankings.individual.length,
        totalGroups: rankings.group.length,
        highestIndividualScore: rankings.individual.length > 0 ? rankings.individual[0].scores.total : 0,
        highestGroupScore: rankings.group.length > 0 ? rankings.group[0].scores.total : 0
      }
    };

    res.status(200).json({
      success: true,
      data: realtimeData,
      message: 'Real-time performance data retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting real-time performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve real-time performance data',
      error: error.message
    });
  }
};

/**
 * Get performance statistics and insights
 * @route GET /api/analytics/insights
 * @access Private
 */
exports.getPerformanceInsights = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Validate required parameters
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    // Validate date format and range
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Start date must be before end date'
      });
    }

    // Get all active talents
    const activeTalents = await Talent.find({ status: 'active' });
    const individualTalents = activeTalents.filter(t => t.type === 'individual');
    const groupTalents = activeTalents.filter(t => t.type === 'group');

    // Calculate performance for all talents
    const allPerformances = [];
    
    if (individualTalents.length > 0) {
      const individualIds = individualTalents.map(t => t._id.toString());
      const individualPerformances = await PerformanceService.calculateMultipleTalentPerformance(
        individualIds, start, end
      );
      allPerformances.push(...individualPerformances);
    }

    if (groupTalents.length > 0) {
      for (const group of groupTalents) {
        const groupPerformance = await PerformanceService.calculateGroupPerformance(
          group._id.toString(), start, end
        );
        allPerformances.push({
          ...groupPerformance,
          talentId: groupPerformance.groupId,
          talentName: groupPerformance.groupName,
          talentType: 'group'
        });
      }
    }

    // Generate insights
    const insights = {
      period: { startDate: start, endDate: end },
      generatedAt: new Date(),
      totalTalents: allPerformances.length,
      performanceDistribution: {
        excellent: allPerformances.filter(p => p.scores.total >= 80).length,
        good: allPerformances.filter(p => p.scores.total >= 60 && p.scores.total < 80).length,
        average: allPerformances.filter(p => p.scores.total >= 40 && p.scores.total < 60).length,
        needsImprovement: allPerformances.filter(p => p.scores.total < 40).length
      },
      topCategories: {
        revenue: allPerformances.sort((a, b) => b.scores.revenue - a.scores.revenue).slice(0, 3),
        attendance: allPerformances.sort((a, b) => b.scores.attendance - a.scores.attendance).slice(0, 3),
        consistency: allPerformances.sort((a, b) => b.scores.consistency - a.scores.consistency).slice(0, 3)
      },
      recommendations: []
    };

    // Generate recommendations based on performance data
    if (insights.performanceDistribution.needsImprovement > 0) {
      insights.recommendations.push({
        type: 'improvement',
        message: `${insights.performanceDistribution.needsImprovement} talent(s) need performance improvement. Consider additional training or support.`
      });
    }

    if (insights.performanceDistribution.excellent > insights.totalTalents * 0.2) {
      insights.recommendations.push({
        type: 'recognition',
        message: `${insights.performanceDistribution.excellent} talent(s) are performing excellently. Consider recognition or reward programs.`
      });
    }

    const avgAttendanceScore = allPerformances.reduce((sum, p) => sum + p.scores.attendance, 0) / allPerformances.length;
    if (avgAttendanceScore < 70) {
      insights.recommendations.push({
        type: 'attendance',
        message: 'Average attendance score is below 70%. Consider reviewing attendance policies and incentives.'
      });
    }

    res.status(200).json({
      success: true,
      data: insights,
      message: 'Performance insights generated successfully'
    });

  } catch (error) {
    console.error('Error generating performance insights:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate performance insights',
      error: error.message
    });
  }
};