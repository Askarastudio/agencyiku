const Transaction = require('../models/Transaction');
const Talent = require('../models/Talent');
const { validationResult } = require('express-validator');

// @desc    Get all transactions
// @route   GET /api/finance/transactions
// @access  Private
exports.getTransactions = async (req, res) => {
  try {
    const { 
      type, 
      category, 
      status, 
      talentId, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by type if provided
    if (type) {
      query.type = type;
    }
    
    // Filter by category if provided
    if (category && ['kas_besar', 'kas_kecil', 'bank'].includes(category)) {
      query.category = category;
    }
    
    // Filter by status if provided
    if (status) {
      query.status = status;
    }
    
    // Filter by talent if provided
    if (talentId) {
      query.talentId = talentId;
    }
    
    // Filter by date range if provided
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const transactions = await Transaction.find(query)
      .populate('talentId', 'name type')
      .populate('createdBy', 'username')
      .populate('metadata.approvedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Transaction.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: transactions
    });
    
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching transactions'
    });
  }
};

// @desc    Get single transaction
// @route   GET /api/finance/transactions/:id
// @access  Private
exports.getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('talentId', 'name type email phone')
      .populate('createdBy', 'username email')
      .populate('metadata.approvedBy', 'username email');
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: transaction
    });
    
  } catch (error) {
    console.error('Get transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching transaction'
    });
  }
};

// @desc    Create new transaction
// @route   POST /api/finance/transactions
// @access  Private
exports.createTransaction = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }
    
    // Add created by user
    req.body.createdBy = req.user.id;
    
    const transaction = await Transaction.create(req.body);
    
    // Populate the created transaction
    await transaction.populate('talentId', 'name type');
    await transaction.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      data: transaction
    });
    
  } catch (error) {
    console.error('Create transaction error:', error);
    
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: messages
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while creating transaction'
    });
  }
};

// @desc    Update transaction
// @route   PUT /api/finance/transactions/:id
// @access  Private
exports.updateTransaction = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }
    
    let transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    // Check if transaction can be updated
    if (transaction.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update completed transaction'
      });
    }
    
    // Update transaction
    transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('talentId', 'name type')
     .populate('createdBy', 'username')
     .populate('metadata.approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      data: transaction
    });
    
  } catch (error) {
    console.error('Update transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: messages
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while updating transaction'
    });
  }
};

// @desc    Delete transaction
// @route   DELETE /api/finance/transactions/:id
// @access  Private
exports.deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    // Check if transaction can be deleted
    if (transaction.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete completed transaction'
      });
    }
    
    await Transaction.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while deleting transaction'
    });
  }
};

// @desc    Get balance for category
// @route   GET /api/finance/balance/:category
// @access  Private
exports.getBalance = async (req, res) => {
  try {
    const { category } = req.params;
    const { bankAccount } = req.query;
    
    if (!['kas_besar', 'kas_kecil', 'bank'].includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category. Must be kas_besar, kas_kecil, or bank'
      });
    }
    
    const balance = await Transaction.calculateBalance(category, bankAccount);
    
    res.status(200).json({
      success: true,
      data: {
        category,
        bankAccount: bankAccount || null,
        ...balance
      }
    });
    
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while calculating balance'
    });
  }
};

// @desc    Get all balances summary
// @route   GET /api/finance/balances
// @access  Private
exports.getAllBalances = async (req, res) => {
  try {
    const kasBesarBalance = await Transaction.calculateBalance('kas_besar');
    const kasKecilBalance = await Transaction.calculateBalance('kas_kecil');
    const bankBalance = await Transaction.calculateBalance('bank');
    
    // Get unique bank accounts
    const bankAccounts = await Transaction.distinct('bankAccount', {
      category: 'bank',
      bankAccount: { $ne: null, $ne: '' }
    });
    
    // Calculate balance for each bank account
    const bankAccountBalances = await Promise.all(
      bankAccounts.map(async (account) => {
        const balance = await Transaction.calculateBalance('bank', account);
        return {
          account,
          ...balance
        };
      })
    );
    
    res.status(200).json({
      success: true,
      data: {
        kas_besar: kasBesarBalance,
        kas_kecil: kasKecilBalance,
        bank: {
          total: bankBalance,
          accounts: bankAccountBalances
        }
      }
    });
    
  } catch (error) {
    console.error('Get all balances error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while calculating balances'
    });
  }
};

// @desc    Get transactions requiring approval
// @route   GET /api/finance/approvals
// @access  Private
exports.getPendingApprovals = async (req, res) => {
  try {
    const transactions = await Transaction.findPendingApprovals();
    
    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions
    });
    
  } catch (error) {
    console.error('Get pending approvals error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching pending approvals'
    });
  }
};

// @desc    Approve transaction
// @route   POST /api/finance/transactions/:id/approve
// @access  Private
exports.approveTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    await transaction.approve(req.user.id);
    
    // Populate and return updated transaction
    await transaction.populate('talentId', 'name type');
    await transaction.populate('createdBy', 'username');
    await transaction.populate('metadata.approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Transaction approved successfully',
      data: transaction
    });
    
  } catch (error) {
    console.error('Approve transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Reject transaction
// @route   POST /api/finance/transactions/:id/reject
// @access  Private
exports.rejectTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    await transaction.reject();
    
    // Populate and return updated transaction
    await transaction.populate('talentId', 'name type');
    await transaction.populate('createdBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Transaction rejected successfully',
      data: transaction
    });
    
  } catch (error) {
    console.error('Reject transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Complete transaction
// @route   POST /api/finance/transactions/:id/complete
// @access  Private
exports.completeTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    await transaction.complete();
    
    // Populate and return updated transaction
    await transaction.populate('talentId', 'name type');
    await transaction.populate('createdBy', 'username');
    await transaction.populate('metadata.approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Transaction completed successfully',
      data: transaction
    });
    
  } catch (error) {
    console.error('Complete transaction error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get financial report
// @route   GET /api/finance/report
// @access  Private
exports.getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    let filters = {
      status: 'completed'
    };
    
    if (category && ['kas_besar', 'kas_kecil', 'bank'].includes(category)) {
      filters.category = category;
    }
    
    const transactions = await Transaction.getTransactionsByPeriod(start, end, filters);
    
    // Calculate summary
    const summary = {
      totalTransactions: transactions.length,
      totalIncome: 0,
      totalExpense: 0,
      netAmount: 0,
      byType: {},
      byCategory: {}
    };
    
    transactions.forEach(transaction => {
      const amount = transaction.amount;
      const isIncome = ['cash_in', 'diamond_gift', 'affiliate_sale', 'bank_transfer'].includes(transaction.type);
      
      if (isIncome) {
        summary.totalIncome += amount;
      } else {
        summary.totalExpense += amount;
      }
      
      // Group by type
      if (!summary.byType[transaction.type]) {
        summary.byType[transaction.type] = { count: 0, amount: 0 };
      }
      summary.byType[transaction.type].count++;
      summary.byType[transaction.type].amount += amount;
      
      // Group by category
      if (!summary.byCategory[transaction.category]) {
        summary.byCategory[transaction.category] = { count: 0, amount: 0 };
      }
      summary.byCategory[transaction.category].count++;
      summary.byCategory[transaction.category].amount += amount;
    });
    
    summary.netAmount = summary.totalIncome - summary.totalExpense;
    
    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: start,
          endDate: end
        },
        summary,
        transactions
      }
    });
    
  } catch (error) {
    console.error('Get financial report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating financial report'
    });
  }
};

// @desc    Get talent revenue summary
// @route   GET /api/finance/talent/:talentId/revenue
// @access  Private
exports.getTalentRevenue = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { startDate, endDate } = req.query;
    
    // Validate talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    let start, end;
    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    }
    
    const revenueSummary = await Transaction.getTalentRevenueSummary(talentId, start, end);
    
    res.status(200).json({
      success: true,
      data: {
        talent: {
          id: talent._id,
          name: talent.name,
          type: talent.type
        },
        period: start && end ? { startDate: start, endDate: end } : null,
        revenue: revenueSummary
      }
    });
    
  } catch (error) {
    console.error('Get talent revenue error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talent revenue'
    });
  }
};

// @desc    Create bank transfer
// @route   POST /api/finance/bank-transfer
// @access  Private
exports.createBankTransfer = async (req, res) => {
  try {
    const { 
      amount, 
      description, 
      sourceBankAccount, 
      destinationBankAccount, 
      referenceNumber 
    } = req.body;
    
    // Validate required fields
    if (!amount || !description || !sourceBankAccount || !destinationBankAccount) {
      return res.status(400).json({
        success: false,
        error: 'Amount, description, source and destination bank accounts are required'
      });
    }
    
    // Create outgoing transaction (debit from source)
    const outgoingTransaction = await Transaction.create({
      type: 'bank_transfer',
      category: 'bank',
      amount,
      description: `Transfer to ${destinationBankAccount}: ${description}`,
      bankAccount: sourceBankAccount,
      referenceNumber,
      status: 'completed',
      metadata: {
        sourceBankAccount,
        destinationBankAccount,
        transferType: 'outgoing'
      },
      createdBy: req.user.id
    });
    
    // Create incoming transaction (credit to destination)
    const incomingTransaction = await Transaction.create({
      type: 'bank_transfer',
      category: 'bank',
      amount,
      description: `Transfer from ${sourceBankAccount}: ${description}`,
      bankAccount: destinationBankAccount,
      referenceNumber,
      status: 'completed',
      metadata: {
        sourceBankAccount,
        destinationBankAccount,
        transferType: 'incoming',
        relatedTransactionId: outgoingTransaction._id
      },
      createdBy: req.user.id
    });
    
    // Update outgoing transaction with related transaction ID
    outgoingTransaction.metadata.relatedTransactionId = incomingTransaction._id;
    await outgoingTransaction.save();
    
    res.status(201).json({
      success: true,
      message: 'Bank transfer completed successfully',
      data: {
        outgoing: outgoingTransaction,
        incoming: incomingTransaction
      }
    });
    
  } catch (error) {
    console.error('Create bank transfer error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating bank transfer'
    });
  }
};

// @desc    Get bank reconciliation data
// @route   GET /api/finance/reconciliation/:bankAccount
// @access  Private
exports.getBankReconciliation = async (req, res) => {
  try {
    const { bankAccount } = req.params;
    const { startDate, endDate } = req.query;
    
    let filters = {
      category: 'bank',
      bankAccount,
      status: 'completed'
    };
    
    if (startDate && endDate) {
      filters.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    const transactions = await Transaction.find(filters)
      .sort({ createdAt: 1 });
    
    // Calculate running balance
    let runningBalance = 0;
    const reconciliationData = transactions.map(transaction => {
      const isCredit = ['bank_transfer'].includes(transaction.type) && 
                      transaction.metadata.transferType === 'incoming';
      const isDebit = ['bank_transfer'].includes(transaction.type) && 
                     transaction.metadata.transferType === 'outgoing';
      
      if (isCredit) {
        runningBalance += transaction.amount;
      } else if (isDebit) {
        runningBalance -= transaction.amount;
      }
      
      return {
        ...transaction.toObject(),
        runningBalance,
        transactionType: isCredit ? 'credit' : 'debit'
      };
    });
    
    res.status(200).json({
      success: true,
      data: {
        bankAccount,
        period: startDate && endDate ? { startDate, endDate } : null,
        finalBalance: runningBalance,
        transactions: reconciliationData
      }
    });
    
  } catch (error) {
    console.error('Get bank reconciliation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching bank reconciliation data'
    });
  }
};