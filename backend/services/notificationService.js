const Contract = require('../models/Contract');

class NotificationService {
  
  /**
   * Get contracts expiring within specified days
   * @param {number} daysAhead - Number of days to look ahead (default: 30)
   * @returns {Promise<Array>} Array of expiring contracts
   */
  async getExpiringContracts(daysAhead = 30) {
    try {
      const expiringContracts = await Contract.findExpiringContracts(daysAhead);
      return expiringContracts;
    } catch (error) {
      console.error('Error fetching expiring contracts:', error);
      throw error;
    }
  }

  /**
   * Generate notification messages for expiring contracts
   * @param {number} daysAhead - Number of days to look ahead (default: 30)
   * @returns {Promise<Array>} Array of notification objects
   */
  async generateExpiryNotifications(daysAhead = 30) {
    try {
      const expiringContracts = await this.getExpiringContracts(daysAhead);
      
      const notifications = expiringContracts.map(contract => {
        const daysRemaining = contract.remainingDays;
        const urgencyLevel = this.getUrgencyLevel(daysRemaining);
        
        return {
          id: contract._id,
          type: 'contract_expiry',
          title: 'Contract Expiring Soon',
          message: `Contract ${contract.contractNumber} for ${contract.talentId.name} expires in ${daysRemaining} days`,
          urgency: urgencyLevel,
          data: {
            contractId: contract._id,
            contractNumber: contract.contractNumber,
            talentId: contract.talentId._id,
            talentName: contract.talentId.name,
            talentType: contract.talentId.type,
            endDate: contract.endDate,
            daysRemaining: daysRemaining
          },
          createdAt: new Date()
        };
      });

      return notifications;
    } catch (error) {
      console.error('Error generating expiry notifications:', error);
      throw error;
    }
  }

  /**
   * Get urgency level based on days remaining
   * @param {number} daysRemaining - Number of days remaining
   * @returns {string} Urgency level (low, medium, high, critical)
   */
  getUrgencyLevel(daysRemaining) {
    if (daysRemaining <= 3) return 'critical';
    if (daysRemaining <= 7) return 'high';
    if (daysRemaining <= 14) return 'medium';
    return 'low';
  }

  /**
   * Get contracts that have already expired
   * @returns {Promise<Array>} Array of expired contracts
   */
  async getExpiredContracts() {
    try {
      const expiredContracts = await Contract.find({
        status: 'active',
        endDate: { $lt: new Date() }
      }).populate('talentId', 'name email type');

      return expiredContracts;
    } catch (error) {
      console.error('Error fetching expired contracts:', error);
      throw error;
    }
  }

  /**
   * Generate notifications for expired contracts
   * @returns {Promise<Array>} Array of notification objects
   */
  async generateExpiredNotifications() {
    try {
      const expiredContracts = await this.getExpiredContracts();
      
      const notifications = expiredContracts.map(contract => {
        const daysOverdue = Math.ceil((new Date() - contract.endDate) / (1000 * 60 * 60 * 24));
        
        return {
          id: contract._id,
          type: 'contract_expired',
          title: 'Contract Expired',
          message: `Contract ${contract.contractNumber} for ${contract.talentId.name} expired ${daysOverdue} days ago`,
          urgency: 'critical',
          data: {
            contractId: contract._id,
            contractNumber: contract.contractNumber,
            talentId: contract.talentId._id,
            talentName: contract.talentId.name,
            talentType: contract.talentId.type,
            endDate: contract.endDate,
            daysOverdue: daysOverdue
          },
          createdAt: new Date()
        };
      });

      return notifications;
    } catch (error) {
      console.error('Error generating expired notifications:', error);
      throw error;
    }
  }

  /**
   * Get all contract-related notifications
   * @param {number} daysAhead - Number of days to look ahead for expiring contracts
   * @returns {Promise<Object>} Object containing expiring and expired notifications
   */
  async getAllContractNotifications(daysAhead = 30) {
    try {
      const [expiringNotifications, expiredNotifications] = await Promise.all([
        this.generateExpiryNotifications(daysAhead),
        this.generateExpiredNotifications()
      ]);

      return {
        expiring: expiringNotifications,
        expired: expiredNotifications,
        total: expiringNotifications.length + expiredNotifications.length
      };
    } catch (error) {
      console.error('Error getting all contract notifications:', error);
      throw error;
    }
  }

  /**
   * Auto-update expired contracts status
   * This method can be called periodically to update contract statuses
   * @returns {Promise<Object>} Result of the update operation
   */
  async updateExpiredContractStatuses() {
    try {
      const result = await Contract.updateMany(
        {
          status: 'active',
          endDate: { $lt: new Date() }
        },
        {
          status: 'expired',
          updatedAt: new Date()
        }
      );

      console.log(`Updated ${result.modifiedCount} expired contracts`);
      return result;
    } catch (error) {
      console.error('Error updating expired contract statuses:', error);
      throw error;
    }
  }

  /**
   * Get notification summary for dashboard
   * @returns {Promise<Object>} Summary of notifications
   */
  async getNotificationSummary() {
    try {
      const [expiringContracts, expiredContracts] = await Promise.all([
        this.getExpiringContracts(30),
        this.getExpiredContracts()
      ]);

      // Group expiring contracts by urgency
      const expiringByUrgency = expiringContracts.reduce((acc, contract) => {
        const urgency = this.getUrgencyLevel(contract.remainingDays);
        acc[urgency] = (acc[urgency] || 0) + 1;
        return acc;
      }, {});

      return {
        expiring: {
          total: expiringContracts.length,
          byUrgency: expiringByUrgency
        },
        expired: {
          total: expiredContracts.length
        },
        totalNotifications: expiringContracts.length + expiredContracts.length
      };
    } catch (error) {
      console.error('Error getting notification summary:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();