const Transaction = require('../models/Transaction');
const Product = require('../models/Product');
const Talent = require('../models/Talent');
const mongoose = require('mongoose');

// @desc    Record diamond gift transaction
// @route   POST /api/revenue/diamond-gift
// @access  Private
exports.recordDiamondGift = async (req, res) => {
  try {
    const {
      talentId,
      diamondCount,
      conversionRate,
      streamSessionId,
      streamDate,
      notes
    } = req.body;

    // Validate required fields
    if (!talentId || !diamondCount || !conversionRate) {
      return res.status(400).json({
        success: false,
        message: 'Talent ID, diamond count, and conversion rate are required'
      });
    }

    // Validate talent exists and is active
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        message: 'Talent not found'
      });
    }

    if (talent.status === 'archived') {
      return res.status(400).json({
        success: false,
        message: 'Cannot record diamond gift for archived talent'
      });
    }

    // Calculate diamond value
    const diamondValue = diamondCount * conversionRate;

    // Create diamond gift transaction
    const transaction = new Transaction({
      type: 'diamond_gift',
      category: 'kas_besar', // Diamond gifts go to main cash
      amount: 0, // Will be calculated in pre-save hook as commission amount
      description: `Diamond gift from live streaming - ${diamondCount} diamonds`,
      talentId,
      status: 'completed',
      metadata: {
        diamondCount,
        diamondValue,
        conversionRate,
        streamSessionId,
        streamDate: streamDate ? new Date(streamDate) : new Date(),
        notes
      },
      createdBy: req.user.id
    });

    await transaction.save();

    // Populate talent information for response
    await transaction.populate('talentId', 'name type');

    res.status(201).json({
      success: true,
      message: 'Diamond gift recorded successfully',
      data: transaction
    });

  } catch (error) {
    console.error('Error recording diamond gift:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record diamond gift',
      error: error.message
    });
  }
};

// @desc    Record affiliate sale transaction
// @route   POST /api/revenue/affiliate-sale
// @access  Private
exports.recordAffiliateSale = async (req, res) => {
  try {
    const {
      talentId,
      productId,
      saleQuantity,
      unitPrice,
      views,
      clicks,
      campaignId,
      campaignName,
      notes
    } = req.body;

    // Validate required fields
    if (!talentId || !productId || !saleQuantity || !unitPrice) {
      return res.status(400).json({
        success: false,
        message: 'Talent ID, product ID, sale quantity, and unit price are required'
      });
    }

    // Validate talent exists and is active
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        message: 'Talent not found'
      });
    }

    if (talent.status === 'archived') {
      return res.status(400).json({
        success: false,
        message: 'Cannot record affiliate sale for archived talent'
      });
    }

    // Validate product exists and is active
    const product = await Product.findOne({ productId });
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (product.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot record sale for inactive product'
      });
    }

    // Calculate total sale amount and commission
    const totalSaleAmount = unitPrice * saleQuantity;
    const commissionAmount = totalSaleAmount * product.commissionRate;

    // Create affiliate sale transaction
    const transaction = new Transaction({
      type: 'affiliate_sale',
      category: 'kas_besar', // Affiliate commissions go to main cash
      amount: commissionAmount,
      description: `Affiliate sale commission - ${product.name} (${saleQuantity} units)`,
      talentId,
      status: 'completed',
      metadata: {
        productId,
        productName: product.name,
        saleQuantity,
        unitPrice,
        commissionRate: product.commissionRate,
        commissionAmount,
        views: views || 0,
        clicks: clicks || 0,
        campaignId,
        campaignName,
        notes
      },
      createdBy: req.user.id
    });

    await transaction.save();

    // Update product statistics
    await product.updateStats(totalSaleAmount, commissionAmount);

    // Populate talent information for response
    await transaction.populate('talentId', 'name type');

    res.status(201).json({
      success: true,
      message: 'Affiliate sale recorded successfully',
      data: transaction
    });

  } catch (error) {
    console.error('Error recording affiliate sale:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record affiliate sale',
      error: error.message
    });
  }
};

// @desc    Get talent revenue summary
// @route   GET /api/revenue/talent/:talentId/summary
// @access  Private
exports.getTalentRevenueSummary = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { startDate, endDate } = req.query;

    // Validate talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        message: 'Talent not found'
      });
    }

    // Parse dates if provided
    let start, end;
    if (startDate) {
      start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid start date format'
        });
      }
    }

    if (endDate) {
      end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid end date format'
        });
      }
    }

    // Get revenue summary
    const summary = await Transaction.getTalentRevenueSummary(talentId, start, end);

    // Calculate totals
    const totalRevenue = summary.diamond_gift.totalCommission + summary.affiliate_sale.totalCommission;
    const totalTransactions = summary.diamond_gift.totalCount + summary.affiliate_sale.totalCount;

    res.json({
      success: true,
      data: {
        talent: {
          id: talent._id,
          name: talent.name,
          type: talent.type
        },
        period: {
          startDate: start || null,
          endDate: end || null
        },
        summary: {
          totalRevenue,
          totalTransactions,
          diamondGifts: summary.diamond_gift,
          affiliateSales: summary.affiliate_sale
        }
      }
    });

  } catch (error) {
    console.error('Error getting talent revenue summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get talent revenue summary',
      error: error.message
    });
  }
};

// @desc    Get diamond gift statistics
// @route   GET /api/revenue/diamond-gifts/stats
// @access  Private
exports.getDiamondGiftStats = async (req, res) => {
  try {
    const { talentId, startDate, endDate, limit = 50 } = req.query;

    // Build filters
    const filters = {};
    
    if (talentId) {
      if (!mongoose.Types.ObjectId.isValid(talentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid talent ID format'
        });
      }
      filters.talentId = new mongoose.Types.ObjectId(talentId);
    }

    if (startDate || endDate) {
      filters.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid start date format'
          });
        }
        filters.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid end date format'
          });
        }
        filters.createdAt.$lte = end;
      }
    }

    // Get diamond gift statistics
    const stats = await Transaction.getDiamondGiftStats(filters);

    // Limit results
    const limitedStats = stats.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: {
        stats: limitedStats,
        totalRecords: stats.length,
        filters: {
          talentId: talentId || null,
          startDate: startDate || null,
          endDate: endDate || null,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Error getting diamond gift stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get diamond gift statistics',
      error: error.message
    });
  }
};

// @desc    Get affiliate sale statistics
// @route   GET /api/revenue/affiliate-sales/stats
// @access  Private
exports.getAffiliateSaleStats = async (req, res) => {
  try {
    const { talentId, productId, startDate, endDate, limit = 50 } = req.query;

    // Build filters
    const filters = {};
    
    if (talentId) {
      if (!mongoose.Types.ObjectId.isValid(talentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid talent ID format'
        });
      }
      filters.talentId = new mongoose.Types.ObjectId(talentId);
    }

    if (productId) {
      filters['metadata.productId'] = productId;
    }

    if (startDate || endDate) {
      filters.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid start date format'
          });
        }
        filters.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid end date format'
          });
        }
        filters.createdAt.$lte = end;
      }
    }

    // Get affiliate sale statistics
    const stats = await Transaction.getAffiliateSaleStats(filters);

    // Limit results
    const limitedStats = stats.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: {
        stats: limitedStats,
        totalRecords: stats.length,
        filters: {
          talentId: talentId || null,
          productId: productId || null,
          startDate: startDate || null,
          endDate: endDate || null,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Error getting affiliate sale stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get affiliate sale statistics',
      error: error.message
    });
  }
};

// @desc    Get revenue trends
// @route   GET /api/revenue/trends
// @access  Private
exports.getRevenueTrends = async (req, res) => {
  try {
    const { period = 'daily', startDate, endDate } = req.query;

    // Validate period
    const validPeriods = ['hourly', 'daily', 'weekly', 'monthly'];
    if (!validPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid period. Must be one of: ' + validPeriods.join(', ')
      });
    }

    // Parse dates if provided
    let start, end;
    if (startDate) {
      start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid start date format'
        });
      }
    }

    if (endDate) {
      end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid end date format'
        });
      }
    }

    // Get revenue trends
    const trends = await Transaction.getRevenueTrends(period, start, end);

    // Process trends data for easier consumption
    const processedTrends = {};
    trends.forEach(trend => {
      const periodKey = trend._id.period;
      if (!processedTrends[periodKey]) {
        processedTrends[periodKey] = {
          period: periodKey,
          diamond_gift: { totalRevenue: 0, totalCount: 0, totalDiamonds: 0 },
          affiliate_sale: { totalRevenue: 0, totalCount: 0, totalSales: 0 },
          totalRevenue: 0,
          totalCount: 0
        };
      }

      const periodData = processedTrends[periodKey];
      periodData[trend._id.type] = {
        totalRevenue: trend.totalRevenue,
        totalCount: trend.totalCount,
        ...(trend._id.type === 'diamond_gift' ? { totalDiamonds: trend.totalDiamonds } : { totalSales: trend.totalSales })
      };

      periodData.totalRevenue += trend.totalRevenue;
      periodData.totalCount += trend.totalCount;
    });

    // Convert to array and sort by period
    const trendsArray = Object.values(processedTrends).sort((a, b) => a.period.localeCompare(b.period));

    res.json({
      success: true,
      data: {
        trends: trendsArray,
        period,
        dateRange: {
          startDate: start || null,
          endDate: end || null
        }
      }
    });

  } catch (error) {
    console.error('Error getting revenue trends:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get revenue trends',
      error: error.message
    });
  }
};

// @desc    Get revenue report by talent and period
// @route   GET /api/revenue/report
// @access  Private
exports.getRevenueReport = async (req, res) => {
  try {
    const { startDate, endDate, talentType, groupBy = 'talent' } = req.query;

    // Parse dates
    let start, end;
    if (startDate) {
      start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid start date format'
        });
      }
    }

    if (endDate) {
      end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid end date format'
        });
      }
    }

    // Build match conditions
    const matchConditions = {
      type: { $in: ['diamond_gift', 'affiliate_sale'] },
      status: 'completed'
    };

    if (start && end) {
      matchConditions.createdAt = { $gte: start, $lte: end };
    }

    // Build aggregation pipeline
    const pipeline = [
      { $match: matchConditions },
      {
        $lookup: {
          from: 'talents',
          localField: 'talentId',
          foreignField: '_id',
          as: 'talent'
        }
      },
      { $unwind: '$talent' }
    ];

    // Filter by talent type if specified
    if (talentType && ['individual', 'group'].includes(talentType)) {
      pipeline.push({
        $match: { 'talent.type': talentType }
      });
    }

    // Group by talent or type
    if (groupBy === 'talent') {
      pipeline.push({
        $group: {
          _id: {
            talentId: '$talentId',
            talentName: '$talent.name',
            talentType: '$talent.type'
          },
          diamondRevenue: {
            $sum: {
              $cond: [{ $eq: ['$type', 'diamond_gift'] }, '$metadata.commissionAmount', 0]
            }
          },
          affiliateRevenue: {
            $sum: {
              $cond: [{ $eq: ['$type', 'affiliate_sale'] }, '$metadata.commissionAmount', 0]
            }
          },
          totalDiamonds: {
            $sum: {
              $cond: [{ $eq: ['$type', 'diamond_gift'] }, '$metadata.diamondCount', 0]
            }
          },
          totalAffiliateSales: {
            $sum: {
              $cond: [{ $eq: ['$type', 'affiliate_sale'] }, '$metadata.saleQuantity', 0]
            }
          },
          transactionCount: { $sum: 1 }
        }
      });
    } else {
      pipeline.push({
        $group: {
          _id: '$type',
          totalRevenue: { $sum: '$metadata.commissionAmount' },
          transactionCount: { $sum: 1 },
          uniqueTalents: { $addToSet: '$talentId' },
          totalDiamonds: {
            $sum: {
              $cond: [{ $eq: ['$type', 'diamond_gift'] }, '$metadata.diamondCount', 0]
            }
          },
          totalAffiliateSales: {
            $sum: {
              $cond: [{ $eq: ['$type', 'affiliate_sale'] }, '$metadata.saleQuantity', 0]
            }
          }
        }
      });
    }

    // Add total revenue calculation
    pipeline.push({
      $addFields: {
        totalRevenue: {
          $add: [
            { $ifNull: ['$diamondRevenue', '$totalRevenue'] },
            { $ifNull: ['$affiliateRevenue', 0] }
          ]
        }
      }
    });

    // Sort by total revenue descending
    pipeline.push({ $sort: { totalRevenue: -1 } });

    const report = await Transaction.aggregate(pipeline);

    // Calculate summary statistics
    const summary = {
      totalRevenue: 0,
      totalTransactions: 0,
      totalTalents: new Set(),
      totalDiamonds: 0,
      totalAffiliateSales: 0
    };

    report.forEach(item => {
      summary.totalRevenue += item.totalRevenue || 0;
      summary.totalTransactions += item.transactionCount || 0;
      summary.totalDiamonds += item.totalDiamonds || 0;
      summary.totalAffiliateSales += item.totalAffiliateSales || 0;
      
      if (item._id.talentId) {
        summary.totalTalents.add(item._id.talentId.toString());
      } else if (item.uniqueTalents) {
        item.uniqueTalents.forEach(talentId => summary.totalTalents.add(talentId.toString()));
      }
    });

    summary.totalTalents = summary.totalTalents.size;

    res.json({
      success: true,
      data: {
        report,
        summary,
        filters: {
          startDate: start || null,
          endDate: end || null,
          talentType: talentType || null,
          groupBy
        }
      }
    });

  } catch (error) {
    console.error('Error generating revenue report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate revenue report',
      error: error.message
    });
  }
};