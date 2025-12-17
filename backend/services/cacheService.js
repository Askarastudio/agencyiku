/**
 * Cache Service
 * Provides in-memory caching for frequently accessed data
 */

class CacheService {
  constructor() {
    this.cache = new Map();
    this.ttlMap = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes default TTL
    
    // Clean up expired entries every minute
    setInterval(() => {
      this.cleanup();
    }, 60 * 1000);
  }

  /**
   * Set a value in cache with optional TTL
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds
   */
  set(key, value, ttl = this.defaultTTL) {
    const expiresAt = Date.now() + ttl;
    this.cache.set(key, value);
    this.ttlMap.set(key, expiresAt);
    
    console.log(`[Cache] Set key: ${key}, TTL: ${ttl}ms`);
  }

  /**
   * Get a value from cache
   * @param {string} key - Cache key
   * @returns {any|null} Cached value or null if not found/expired
   */
  get(key) {
    if (!this.cache.has(key)) {
      return null;
    }

    const expiresAt = this.ttlMap.get(key);
    if (Date.now() > expiresAt) {
      this.delete(key);
      return null;
    }

    console.log(`[Cache] Hit key: ${key}`);
    return this.cache.get(key);
  }

  /**
   * Delete a key from cache
   * @param {string} key - Cache key
   */
  delete(key) {
    this.cache.delete(key);
    this.ttlMap.delete(key);
    console.log(`[Cache] Deleted key: ${key}`);
  }

  /**
   * Check if key exists and is not expired
   * @param {string} key - Cache key
   * @returns {boolean}
   */
  has(key) {
    if (!this.cache.has(key)) {
      return false;
    }

    const expiresAt = this.ttlMap.get(key);
    if (Date.now() > expiresAt) {
      this.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Clear all cache entries
   */
  clear() {
    this.cache.clear();
    this.ttlMap.clear();
    console.log('[Cache] Cleared all entries');
  }

  /**
   * Get cache statistics
   * @returns {object} Cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: process.memoryUsage()
    };
  }

  /**
   * Clean up expired entries
   */
  cleanup() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [key, expiresAt] of this.ttlMap.entries()) {
      if (now > expiresAt) {
        this.delete(key);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      console.log(`[Cache] Cleaned up ${cleanedCount} expired entries`);
    }
  }

  /**
   * Get or set pattern - fetch from cache or execute function and cache result
   * @param {string} key - Cache key
   * @param {function} fetchFunction - Function to execute if cache miss
   * @param {number} ttl - Time to live in milliseconds
   * @returns {any} Cached or fetched value
   */
  async getOrSet(key, fetchFunction, ttl = this.defaultTTL) {
    const cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    console.log(`[Cache] Miss key: ${key}, fetching...`);
    const value = await fetchFunction();
    this.set(key, value, ttl);
    return value;
  }

  /**
   * Invalidate cache entries by pattern
   * @param {string} pattern - Pattern to match keys (supports wildcards)
   */
  invalidatePattern(pattern) {
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    let invalidatedCount = 0;

    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.delete(key);
        invalidatedCount++;
      }
    }

    console.log(`[Cache] Invalidated ${invalidatedCount} entries matching pattern: ${pattern}`);
  }

  /**
   * Create cache key from object
   * @param {string} prefix - Key prefix
   * @param {object} params - Parameters to include in key
   * @returns {string} Generated cache key
   */
  createKey(prefix, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}:${params[key]}`)
      .join('|');
    
    return sortedParams ? `${prefix}:${sortedParams}` : prefix;
  }
}

// Create singleton instance
const cacheService = new CacheService();

// Cache key generators for different modules
const CacheKeys = {
  // Talent cache keys
  talent: {
    list: (filters = {}) => cacheService.createKey('talents:list', filters),
    detail: (id) => `talents:detail:${id}`,
    groups: () => 'talents:groups',
    active: () => 'talents:active'
  },

  // Performance cache keys
  performance: {
    rankings: (startDate, endDate, type) => 
      cacheService.createKey('performance:rankings', { startDate, endDate, type }),
    talentScore: (talentId, startDate, endDate) => 
      cacheService.createKey('performance:talent', { talentId, startDate, endDate }),
    groupScore: (groupId, startDate, endDate) => 
      cacheService.createKey('performance:group', { groupId, startDate, endDate })
  },

  // Financial cache keys
  financial: {
    balance: (category) => `financial:balance:${category}`,
    transactions: (filters = {}) => cacheService.createKey('financial:transactions', filters),
    report: (startDate, endDate, category) => 
      cacheService.createKey('financial:report', { startDate, endDate, category })
  },

  // Revenue cache keys
  revenue: {
    summary: (talentId, startDate, endDate) => 
      cacheService.createKey('revenue:summary', { talentId, startDate, endDate }),
    trends: (startDate, endDate) => 
      cacheService.createKey('revenue:trends', { startDate, endDate }),
    diamonds: (talentId, startDate, endDate) => 
      cacheService.createKey('revenue:diamonds', { talentId, startDate, endDate })
  },

  // Analytics cache keys
  analytics: {
    dashboard: (startDate, endDate) => 
      cacheService.createKey('analytics:dashboard', { startDate, endDate }),
    comparison: (talentIds, startDate, endDate) => 
      cacheService.createKey('analytics:comparison', { talentIds: talentIds.sort().join(','), startDate, endDate })
  }
};

// Cache TTL configurations (in milliseconds)
const CacheTTL = {
  SHORT: 2 * 60 * 1000,      // 2 minutes
  MEDIUM: 5 * 60 * 1000,     // 5 minutes
  LONG: 15 * 60 * 1000,      // 15 minutes
  VERY_LONG: 60 * 60 * 1000  // 1 hour
};

module.exports = {
  cacheService,
  CacheKeys,
  CacheTTL
};