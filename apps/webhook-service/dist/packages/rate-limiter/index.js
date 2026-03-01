"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const redis = new ioredis_1.default(REDIS_URL);
class RateLimiter {
    /**
     * Checks if a session is allowed to send message (20 msg / minute)
     */
    static async canSend(sessionId) {
        const key = `ratelimit:session:${sessionId}`;
        const limit = 20;
        const windowSeconds = 60;
        try {
            const current = await redis.incr(key);
            if (current === 1) {
                await redis.expire(key, windowSeconds);
            }
            if (current > limit) {
                return false;
            }
            return true;
        }
        catch (err) {
            console.error('[RateLimiter] Redis error:', err);
            return true; // Fallback to allow if Redis is down
        }
    }
    /**
     * Gets current sliding window count for monitoring
     */
    static async getStatus(sessionId) {
        const count = await redis.get(`ratelimit:session:${sessionId}`);
        return parseInt(count || '0');
    }
}
exports.RateLimiter = RateLimiter;
