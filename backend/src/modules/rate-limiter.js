import { RateLimitError } from './errors.js';

const RATE_LIMITS = {
  PER_SESSION: {
    windowMs: 60 * 1000,      // 1 minute
    maxRequests: 20
  },
  PER_IP: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 100
  },
  GLOBAL: {
    windowMs: 60 * 1000,      // 1 minute
    maxRequests: 1000
  }
};

class RateLimiter {
  constructor() {
    this.sessionCounters = new Map();
    this.ipCounters = new Map();
    this.globalCounter = { count: 0, resetAt: Date.now() + RATE_LIMITS.GLOBAL.windowMs };
  }
  
  async checkLimit(sessionToken, ipAddress) {
    // Check global limit first
    if (!this.checkGlobalLimit()) {
      throw new RateLimitError('System overloaded, please try again later', 60);
    }
    
    // Check session limit
    if (!this.checkSessionLimit(sessionToken)) {
      throw new RateLimitError('Too many requests from your session', 60);
    }
    
    // Check IP limit
    if (!this.checkIPLimit(ipAddress)) {
      throw new RateLimitError('Too many requests from your IP', 3600);
    }
    
    // All checks passed - increment counters
    this.incrementCounters(sessionToken, ipAddress);
    
    return true;
  }
  
  checkGlobalLimit() {
    if (Date.now() > this.globalCounter.resetAt) {
      this.globalCounter = { count: 0, resetAt: Date.now() + RATE_LIMITS.GLOBAL.windowMs };
      return true;
    }
    
    return this.globalCounter.count < RATE_LIMITS.GLOBAL.maxRequests;
  }
  
  checkSessionLimit(sessionToken) {
    const counter = this.sessionCounters.get(sessionToken);
    
    if (!counter) return true;
    
    if (Date.now() > counter.resetAt) {
      this.sessionCounters.delete(sessionToken);
      return true;
    }
    
    return counter.count < RATE_LIMITS.PER_SESSION.maxRequests;
  }
  
  checkIPLimit(ipAddress) {
    const counter = this.ipCounters.get(ipAddress);
    
    if (!counter) return true;
    
    if (Date.now() > counter.resetAt) {
      this.ipCounters.delete(ipAddress);
      return true;
    }
    
    return counter.count < RATE_LIMITS.PER_IP.maxRequests;
  }
  
  incrementCounters(sessionToken, ipAddress) {
    // Increment session counter
    const sessionCounter = this.sessionCounters.get(sessionToken) || {
      count: 0,
      resetAt: Date.now() + RATE_LIMITS.PER_SESSION.windowMs
    };
    sessionCounter.count++;
    this.sessionCounters.set(sessionToken, sessionCounter);
    
    // Increment IP counter
    const ipCounter = this.ipCounters.get(ipAddress) || {
      count: 0,
      resetAt: Date.now() + RATE_LIMITS.PER_IP.windowMs
    };
    ipCounter.count++;
    this.ipCounters.set(ipAddress, ipCounter);
    
    // Increment global counter
    if (Date.now() > this.globalCounter.resetAt) {
      this.globalCounter = { count: 1, resetAt: Date.now() + RATE_LIMITS.GLOBAL.windowMs };
    } else {
      this.globalCounter.count++;
    }
  }
  
  // Cleanup old counters (run periodically)
  cleanup() {
    const now = Date.now();
    
    // Clean session counters
    for (const [token, counter] of this.sessionCounters.entries()) {
      if (now > counter.resetAt) {
        this.sessionCounters.delete(token);
      }
    }
    
    // Clean IP counters
    for (const [ip, counter] of this.ipCounters.entries()) {
      if (now > counter.resetAt) {
        this.ipCounters.delete(ip);
      }
    }
  }
}

// Singleton instance
const rateLimiter = new RateLimiter();

// Cleanup every 5 minutes
setInterval(() => rateLimiter.cleanup(), 5 * 60 * 1000);

// Express middleware
export function rateLimitMiddleware(req, res, next) {
  // Skip rate limiting if disabled
  if (process.env.RATE_LIMIT_ENABLED === 'false') {
    return next();
  }

  try {
    const sessionToken = req.sessionToken || 'anonymous';
    const ipAddress = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || 'unknown';
    
    rateLimiter.checkLimit(sessionToken, ipAddress);
    next();
  } catch (error) {
    next(error);
  }
}

export default rateLimiter;

