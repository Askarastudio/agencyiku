const mongoose = require('mongoose');
const Talent = require('../models/Talent');
const Transaction = require('../models/Transaction');
const Attendance = require('../models/Attendance');
const { cacheService, CacheKeys, CacheTTL } = require('./cacheService');

class PerformanceService {
  /**
   * Calculate performance score for a talent based on multiple metrics
   * @param {String} talentId - Talent ID
   * @param {Date} startDate - Start date for calculation period
   * @param {Date} endDate - End date for calculation period
   * @returns {Object} Performance score and breakdown
   */
  static async calculateTalentPerformance(talentId, startDate, endDate) {
    try {
      // Check cache first
      const cacheKey = CacheKeys.performance.talentScore(talentId, startDate, endDate);
      const cached = cacheService.get(cacheKey);
      if (cached) {
        return cached;
      }

      const talent = await Talent.findById(talentId);
      if (!talent) {
        throw new Error('Talent not found');
      }

      // Get revenue data (diamond gifts and affiliate sales)
      const revenueData = await Transaction.getTalentRevenueSummary(talentId, startDate, endDate);
      
      // Get attendance data
      const attendanceData = await this._getAttendanceMetrics(talentId, startDate, endDate);
      
      // Calculate individual performance components
      const revenueScore = this._calculateRevenueScore(revenueData);
      const attendanceScore = this._calculateAttendanceScore(attendanceData);
      const consistencyScore = this._calculateConsistencyScore(revenueData, attendanceData);
      
      // Calculate weighted total performance score
      const weights = {
        revenue: 0.5,      // 50% weight for revenue generation
        attendance: 0.3,   // 30% weight for attendance/discipline
        consistency: 0.2   // 20% weight for consistency
      };
      
      const totalScore = (
        revenueScore * weights.revenue +
        attendanceScore * weights.attendance +
        consistencyScore * weights.consistency
      );

      const result = {
        talentId,
        talentName: talent.name,
        talentType: talent.type,
        period: { startDate, endDate },
        scores: {
          total: Math.round(totalScore * 100) / 100,
          revenue: Math.round(revenueScore * 100) / 100,
          attendance: Math.round(attendanceScore * 100) / 100,
          consistency: Math.round(consistencyScore * 100) / 100
        },
        metrics: {
          revenue: revenueData,
          attendance: attendanceData
        },
        weights
      };

      // Cache the result
      cacheService.set(cacheKey, result, CacheTTL.MEDIUM);
      return result;
    } catch (error) {
      throw new Error(`Failed to calculate talent performance: ${error.message}`);
    }
  }

  /**
   * Calculate performance scores for multiple talents
   * @param {Array} talentIds - Array of talent IDs
   * @param {Date} startDate - Start date for calculation period
   * @param {Date} endDate - End date for calculation period
   * @returns {Array} Array of performance scores
   */
  static async calculateMultipleTalentPerformance(talentIds, startDate, endDate) {
    try {
      const performances = await Promise.all(
        talentIds.map(talentId => this.calculateTalentPerformance(talentId, startDate, endDate))
      );
      
      return performances.sort((a, b) => b.scores.total - a.scores.total);
    } catch (error) {
      throw new Error(`Failed to calculate multiple talent performance: ${error.message}`);
    }
  }

  /**
   * Calculate group performance by aggregating individual member performances
   * @param {String} groupId - Group talent ID
   * @param {Date} startDate - Start date for calculation period
   * @param {Date} endDate - End date for calculation period
   * @returns {Object} Group performance score and member breakdown
   */
  static async calculateGroupPerformance(groupId, startDate, endDate) {
    try {
      const groupTalent = await Talent.findById(groupId).populate('groupMembers');
      if (!groupTalent || groupTalent.type !== 'group') {
        throw new Error('Group talent not found or invalid type');
      }

      if (!groupTalent.groupMembers || groupTalent.groupMembers.length === 0) {
        return {
          groupId,
          groupName: groupTalent.name,
          memberCount: 0,
          scores: { total: 0, revenue: 0, attendance: 0, consistency: 0 },
          memberPerformances: []
        };
      }

      // Calculate performance for each group member
      const memberIds = groupTalent.groupMembers.map(member => member._id.toString());
      const memberPerformances = await this.calculateMultipleTalentPerformance(memberIds, startDate, endDate);

      // Aggregate group performance
      const memberCount = memberPerformances.length;
      const aggregatedScores = {
        total: 0,
        revenue: 0,
        attendance: 0,
        consistency: 0
      };

      // Sum all member scores
      memberPerformances.forEach(performance => {
        aggregatedScores.total += performance.scores.total;
        aggregatedScores.revenue += performance.scores.revenue;
        aggregatedScores.attendance += performance.scores.attendance;
        aggregatedScores.consistency += performance.scores.consistency;
      });

      // Calculate group averages (for comparison purposes)
      const averageScores = {
        total: memberCount > 0 ? aggregatedScores.total / memberCount : 0,
        revenue: memberCount > 0 ? aggregatedScores.revenue / memberCount : 0,
        attendance: memberCount > 0 ? aggregatedScores.attendance / memberCount : 0,
        consistency: memberCount > 0 ? aggregatedScores.consistency / memberCount : 0
      };

      return {
        groupId,
        groupName: groupTalent.name,
        memberCount,
        period: { startDate, endDate },
        scores: {
          // Group total is sum of all member scores
          total: Math.round(aggregatedScores.total * 100) / 100,
          revenue: Math.round(aggregatedScores.revenue * 100) / 100,
          attendance: Math.round(aggregatedScores.attendance * 100) / 100,
          consistency: Math.round(aggregatedScores.consistency * 100) / 100
        },
        averageScores: {
          total: Math.round(averageScores.total * 100) / 100,
          revenue: Math.round(averageScores.revenue * 100) / 100,
          attendance: Math.round(averageScores.attendance * 100) / 100,
          consistency: Math.round(averageScores.consistency * 100) / 100
        },
        memberPerformances
      };
    } catch (error) {
      throw new Error(`Failed to calculate group performance: ${error.message}`);
    }
  }

  /**
   * Generate talent rankings for a given period
   * @param {Date} startDate - Start date for ranking period
   * @param {Date} endDate - End date for ranking period
   * @param {String} type - 'individual' or 'group' or 'all'
   * @returns {Object} Rankings with individual and group talents
   */
  static async generateTalentRankings(startDate, endDate, type = 'all') {
    try {
      // Check cache first
      const cacheKey = CacheKeys.performance.rankings(startDate, endDate, type);
      const cached = cacheService.get(cacheKey);
      if (cached) {
        return cached;
      }

      const rankings = {
        individual: [],
        group: [],
        period: { startDate, endDate },
        generatedAt: new Date()
      };

      if (type === 'individual' || type === 'all') {
        // Get all active individual talents
        const individualTalents = await Talent.find({ 
          type: 'individual', 
          status: 'active' 
        });
        
        if (individualTalents.length > 0) {
          const individualIds = individualTalents.map(t => t._id.toString());
          const individualPerformances = await this.calculateMultipleTalentPerformance(
            individualIds, 
            startDate, 
            endDate
          );
          
          rankings.individual = individualPerformances.map((performance, index) => ({
            rank: index + 1,
            ...performance
          }));
        }
      }

      if (type === 'group' || type === 'all') {
        // Get all active group talents
        const groupTalents = await Talent.find({ 
          type: 'group', 
          status: 'active' 
        });
        
        if (groupTalents.length > 0) {
          const groupPerformances = await Promise.all(
            groupTalents.map(group => 
              this.calculateGroupPerformance(group._id.toString(), startDate, endDate)
            )
          );
          
          // Sort groups by total score
          groupPerformances.sort((a, b) => b.scores.total - a.scores.total);
          
          rankings.group = groupPerformances.map((performance, index) => ({
            rank: index + 1,
            ...performance
          }));
        }
      }

      // Cache the result
      cacheService.set(cacheKey, rankings, CacheTTL.MEDIUM);
      return rankings;
    } catch (error) {
      throw new Error(`Failed to generate talent rankings: ${error.message}`);
    }
  }

  /**
   * Get performance trends for a talent over multiple periods
   * @param {String} talentId - Talent ID
   * @param {Array} periods - Array of {startDate, endDate} objects
   * @returns {Array} Performance trends over time
   */
  static async getTalentPerformanceTrends(talentId, periods) {
    try {
      const trends = await Promise.all(
        periods.map(async (period, index) => {
          const performance = await this.calculateTalentPerformance(
            talentId, 
            period.startDate, 
            period.endDate
          );
          return {
            periodIndex: index,
            period: period,
            ...performance
          };
        })
      );

      return trends;
    } catch (error) {
      throw new Error(`Failed to get talent performance trends: ${error.message}`);
    }
  }

  /**
   * Compare performance between talents
   * @param {Array} talentIds - Array of talent IDs to compare
   * @param {Date} startDate - Start date for comparison period
   * @param {Date} endDate - End date for comparison period
   * @returns {Object} Comparison results
   */
  static async compareTalentPerformance(talentIds, startDate, endDate) {
    try {
      const performances = await this.calculateMultipleTalentPerformance(talentIds, startDate, endDate);
      
      // Calculate comparison metrics
      const totalScores = performances.map(p => p.scores.total);
      const revenueScores = performances.map(p => p.scores.revenue);
      
      const comparison = {
        talents: performances,
        period: { startDate, endDate },
        statistics: {
          highest: Math.max(...totalScores),
          lowest: Math.min(...totalScores),
          average: totalScores.reduce((sum, score) => sum + score, 0) / totalScores.length,
          revenueAverage: revenueScores.reduce((sum, score) => sum + score, 0) / revenueScores.length
        },
        topPerformer: performances[0], // Already sorted by total score
        rankings: performances.map((performance, index) => ({
          rank: index + 1,
          talentId: performance.talentId,
          talentName: performance.talentName,
          totalScore: performance.scores.total
        }))
      };

      return comparison;
    } catch (error) {
      throw new Error(`Failed to compare talent performance: ${error.message}`);
    }
  }

  // Private helper methods

  /**
   * Get attendance metrics for a talent
   * @private
   */
  static async _getAttendanceMetrics(talentId, startDate, endDate) {
    try {
      const attendanceRecords = await Attendance.findByTalentAndDateRange(talentId, startDate, endDate);
      
      const totalDays = attendanceRecords.length;
      const presentDays = attendanceRecords.filter(record => record.status === 'present').length;
      const totalHours = attendanceRecords.reduce((sum, record) => sum + (record.totalHours || 0), 0);
      const lateDays = attendanceRecords.filter(record => record.status === 'late').length;
      
      return {
        totalDays,
        presentDays,
        absentDays: totalDays - presentDays,
        totalHours: Math.round(totalHours * 100) / 100,
        attendanceRate: totalDays > 0 ? (presentDays / totalDays) * 100 : 0,
        lateDays,
        averageHoursPerDay: totalDays > 0 ? totalHours / totalDays : 0
      };
    } catch (error) {
      return {
        totalDays: 0,
        presentDays: 0,
        absentDays: 0,
        totalHours: 0,
        attendanceRate: 0,
        lateDays: 0,
        averageHoursPerDay: 0
      };
    }
  }

  /**
   * Calculate revenue score based on diamond gifts and affiliate sales
   * @private
   */
  static _calculateRevenueScore(revenueData) {
    const diamondRevenue = revenueData.diamond_gift.totalCommission || 0;
    const affiliateRevenue = revenueData.affiliate_sale.totalCommission || 0;
    const totalRevenue = diamondRevenue + affiliateRevenue;
    
    // Revenue score calculation (normalized to 0-100 scale)
    // Base score calculation: logarithmic scale for revenue
    let revenueScore = 0;
    if (totalRevenue > 0) {
      // Use logarithmic scale to prevent extreme scores
      // Score = log10(revenue + 1) * 10, capped at 100
      revenueScore = Math.min(100, Math.log10(totalRevenue + 1) * 10);
    }
    
    // Bonus for diversification (having both diamond and affiliate revenue)
    if (diamondRevenue > 0 && affiliateRevenue > 0) {
      revenueScore *= 1.1; // 10% bonus for diversification
    }
    
    return Math.min(100, revenueScore);
  }

  /**
   * Calculate attendance score based on attendance metrics
   * @private
   */
  static _calculateAttendanceScore(attendanceData) {
    const { attendanceRate, averageHoursPerDay, lateDays, totalDays } = attendanceData;
    
    // Base attendance score (0-100)
    let attendanceScore = attendanceRate; // Already in percentage
    
    // Adjust for average hours per day (bonus for working more hours)
    const targetHoursPerDay = 8; // Assuming 8 hours is the target
    if (averageHoursPerDay >= targetHoursPerDay) {
      attendanceScore *= 1.1; // 10% bonus for meeting/exceeding target hours
    } else if (averageHoursPerDay > 0) {
      // Proportional reduction for working less than target hours
      attendanceScore *= (averageHoursPerDay / targetHoursPerDay);
    }
    
    // Penalty for late days
    if (totalDays > 0 && lateDays > 0) {
      const lateRate = lateDays / totalDays;
      attendanceScore *= (1 - lateRate * 0.2); // Up to 20% penalty for being late
    }
    
    return Math.min(100, Math.max(0, attendanceScore));
  }

  /**
   * Calculate consistency score based on revenue and attendance patterns
   * @private
   */
  static _calculateConsistencyScore(revenueData, attendanceData) {
    let consistencyScore = 50; // Base score
    
    // Consistency in attendance
    const { attendanceRate, totalDays } = attendanceData;
    if (totalDays > 0) {
      // Higher attendance rate indicates better consistency
      consistencyScore += (attendanceRate - 50) * 0.5; // Adjust based on attendance rate
    }
    
    // Consistency in revenue generation
    const diamondCount = revenueData.diamond_gift.totalCount || 0;
    const affiliateCount = revenueData.affiliate_sale.totalCount || 0;
    const totalTransactions = diamondCount + affiliateCount;
    
    if (totalTransactions > 0 && totalDays > 0) {
      // More frequent transactions indicate better consistency
      const transactionFrequency = totalTransactions / totalDays;
      consistencyScore += Math.min(25, transactionFrequency * 10); // Bonus for frequent transactions
    }
    
    return Math.min(100, Math.max(0, consistencyScore));
  }
}

module.exports = PerformanceService;