const Product = require('../models/Product');
const Transaction = require('../models/Transaction');

// @desc    Get all products
// @route   GET /api/products
// @access  Private
exports.getProducts = async (req, res) => {
  try {
    const { 
      status, 
      category, 
      search, 
      sortBy = 'name', 
      sortOrder = 'asc',
      page = 1,
      limit = 20
    } = req.query;

    // Build filter conditions
    const filterConditions = {};
    
    if (status) {
      filterConditions.status = status;
    }
    
    if (category) {
      filterConditions.category = new RegExp(category, 'i');
    }

    let query;
    
    if (search) {
      // Use the search method if search term is provided
      query = Product.searchProducts(search);
      
      // Apply additional filters to search results
      if (Object.keys(filterConditions).length > 0) {
        query = query.find(filterConditions);
      }
    } else {
      query = Product.find(filterConditions);
    }

    // Apply sorting
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    query = query.sort(sortOptions);

    // Apply pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    query = query.skip(skip).limit(parseInt(limit));

    // Populate created by user
    query = query.populate('createdBy', 'username');

    const products = await query;

    // Get total count for pagination
    const totalQuery = search ? 
      Product.searchProducts(search) : 
      Product.find(filterConditions);
    
    if (search && Object.keys(filterConditions).length > 0) {
      totalQuery.find(filterConditions);
    }
    
    const total = await totalQuery.countDocuments();

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalProducts: total,
          hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error('Error getting products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get products',
      error: error.message
    });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('createdBy', 'username');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: product
    });

  } catch (error) {
    console.error('Error getting product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get product',
      error: error.message
    });
  }
};

// @desc    Get product by product ID
// @route   GET /api/products/by-product-id/:productId
// @access  Private
exports.getProductByProductId = async (req, res) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId })
      .populate('createdBy', 'username');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      data: product
    });

  } catch (error) {
    console.error('Error getting product by product ID:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get product',
      error: error.message
    });
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private
exports.createProduct = async (req, res) => {
  try {
    const {
      productId,
      name,
      description,
      category,
      price,
      commissionRate,
      supplier,
      metadata
    } = req.body;

    // Validate required fields
    if (!productId || !name || !category || !price || commissionRate === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Product ID, name, category, price, and commission rate are required'
      });
    }

    // Check if product ID already exists
    const existingProduct = await Product.findOne({ productId });
    if (existingProduct) {
      return res.status(400).json({
        success: false,
        message: 'Product ID already exists'
      });
    }

    // Create new product
    const product = new Product({
      productId,
      name,
      description,
      category,
      price,
      commissionRate,
      supplier,
      metadata,
      createdBy: req.user.id
    });

    await product.save();

    // Populate created by user for response
    await product.populate('createdBy', 'username');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });

  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product',
      error: error.message
    });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private
exports.updateProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      category,
      price,
      commissionRate,
      status,
      supplier,
      metadata
    } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Update fields
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (category !== undefined) product.category = category;
    if (price !== undefined) product.price = price;
    if (commissionRate !== undefined) product.commissionRate = commissionRate;
    if (status !== undefined) product.status = status;
    if (supplier !== undefined) product.supplier = supplier;
    if (metadata !== undefined) {
      product.metadata = { ...product.metadata, ...metadata };
    }

    await product.save();

    // Populate created by user for response
    await product.populate('createdBy', 'username');

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: product
    });

  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message
    });
  }
};

// @desc    Delete product (soft delete by setting status to discontinued)
// @route   DELETE /api/products/:id
// @access  Private
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if product has associated transactions
    const transactionCount = await Transaction.countDocuments({
      'metadata.productId': product.productId,
      type: 'affiliate_sale'
    });

    if (transactionCount > 0) {
      // Soft delete by setting status to discontinued
      product.status = 'discontinued';
      await product.save();

      res.json({
        success: true,
        message: 'Product discontinued successfully (has associated transactions)',
        data: product
      });
    } else {
      // Hard delete if no transactions
      await Product.findByIdAndDelete(req.params.id);

      res.json({
        success: true,
        message: 'Product deleted successfully'
      });
    }

  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message
    });
  }
};

// @desc    Get active products
// @route   GET /api/products/active
// @access  Private
exports.getActiveProducts = async (req, res) => {
  try {
    const products = await Product.getActiveProducts()
      .populate('createdBy', 'username');

    res.json({
      success: true,
      data: products
    });

  } catch (error) {
    console.error('Error getting active products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get active products',
      error: error.message
    });
  }
};

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Private
exports.getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const products = await Product.getProductsByCategory(category)
      .populate('createdBy', 'username');

    res.json({
      success: true,
      data: products
    });

  } catch (error) {
    console.error('Error getting products by category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get products by category',
      error: error.message
    });
  }
};

// @desc    Get top performing products
// @route   GET /api/products/top-performing
// @access  Private
exports.getTopPerformingProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const products = await Product.getTopPerformingProducts(parseInt(limit))
      .populate('createdBy', 'username');

    res.json({
      success: true,
      data: products
    });

  } catch (error) {
    console.error('Error getting top performing products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get top performing products',
      error: error.message
    });
  }
};

// @desc    Get product performance statistics
// @route   GET /api/products/:id/stats
// @access  Private
exports.getProductStats = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Build match conditions for transactions
    const matchConditions = {
      'metadata.productId': product.productId,
      type: 'affiliate_sale',
      status: 'completed'
    };

    if (startDate || endDate) {
      matchConditions.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid start date format'
          });
        }
        matchConditions.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        if (isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid end date format'
          });
        }
        matchConditions.createdAt.$lte = end;
      }
    }

    // Get detailed statistics
    const stats = await Transaction.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$metadata.saleQuantity' },
          totalRevenue: { $sum: { $multiply: ['$metadata.unitPrice', '$metadata.saleQuantity'] } },
          totalCommission: { $sum: '$metadata.commissionAmount' },
          transactionCount: { $sum: 1 },
          uniqueTalents: { $addToSet: '$talentId' },
          avgSaleQuantity: { $avg: '$metadata.saleQuantity' },
          avgUnitPrice: { $avg: '$metadata.unitPrice' },
          totalViews: { $sum: '$metadata.views' },
          totalClicks: { $sum: '$metadata.clicks' }
        }
      }
    ]);

    // Get talent performance for this product
    const talentStats = await Transaction.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$talentId',
          totalSales: { $sum: '$metadata.saleQuantity' },
          totalRevenue: { $sum: { $multiply: ['$metadata.unitPrice', '$metadata.saleQuantity'] } },
          totalCommission: { $sum: '$metadata.commissionAmount' },
          transactionCount: { $sum: 1 },
          totalViews: { $sum: '$metadata.views' },
          totalClicks: { $sum: '$metadata.clicks' }
        }
      },
      {
        $lookup: {
          from: 'talents',
          localField: '_id',
          foreignField: '_id',
          as: 'talent'
        }
      },
      {
        $unwind: '$talent'
      },
      {
        $addFields: {
          conversionRate: {
            $cond: [
              { $gt: ['$totalViews', 0] },
              { $divide: ['$transactionCount', '$totalViews'] },
              0
            ]
          }
        }
      },
      {
        $sort: { totalRevenue: -1 }
      }
    ]);

    const result = {
      product: {
        id: product._id,
        productId: product.productId,
        name: product.name,
        category: product.category,
        commissionRate: product.commissionRate
      },
      period: {
        startDate: startDate || null,
        endDate: endDate || null
      },
      overallStats: stats.length > 0 ? {
        ...stats[0],
        uniqueTalents: stats[0].uniqueTalents.length,
        conversionRate: stats[0].totalViews > 0 ? stats[0].transactionCount / stats[0].totalViews : 0
      } : {
        totalSales: 0,
        totalRevenue: 0,
        totalCommission: 0,
        transactionCount: 0,
        uniqueTalents: 0,
        avgSaleQuantity: 0,
        avgUnitPrice: 0,
        totalViews: 0,
        totalClicks: 0,
        conversionRate: 0
      },
      talentPerformance: talentStats
    };

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error getting product stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get product statistics',
      error: error.message
    });
  }
};