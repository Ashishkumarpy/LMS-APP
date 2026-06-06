import { Redis } from "ioredis";
require("dotenv").config();

const redisClient = () => {
  try {
    const redisUrl = process.env.REDIS_URL;
    const redis = redisUrl
      ? new Redis(redisUrl, {
          maxRetriesPerRequest: 3,
          retryStrategy(times: number) {
            return Math.min(times * 50, 2000);
          },
        })
      : new Redis({
          host: process.env.REDIS_HOST?.replace(/^https?:\/\//, ""),
          port: parseInt(process.env.REDIS_PORT || "6379", 10),
          username: process.env.REDIS_USERNAME || "default",
          password: process.env.REDIS_PASSWORD,
          tls: {}, // Enable TLS without additional options
          enableReadyCheck: true,
          maxRetriesPerRequest: 3,
          retryStrategy(times: number) {
            return Math.min(times * 50, 2000);
          },
        });

    redis.on("connect", () => {
      console.log("Redis connected successfully");
    });

    redis.on("error", (error) => {
      console.error("Redis connection error:", error.message);
    });

    // Test the connection
    redis
      .ping()
      .then(() => {
        console.log("Redis PING successful");
      })
      .catch((err) => {
        console.error("Redis PING failed:", err);
      });

    return redis;
  } catch (error) {
    console.error("Redis client initialization error:", error);
    throw error;
  }
};

export const redis = redisClient();
