require("dotenv").config();
import crypto from "crypto";
import express, { NextFunction, Request, Response } from "express";
export const app = express();
app.set("trust proxy", 1);
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { ErrorMiddleware } from "./middleware/error";
import userRouter from "./routes/user.route";
import courseRouter from "./routes/course.route";
import orderRouter from "./routes/order.route";
import notificationRouter from "./routes/notification.route";
import analyticsRouter from "./routes/analytics.route";
import layoutRouter from "./routes/layout.route";
import sessionRouter from "./routes/session.route";
import superAdminRouter from "./routes/superAdmin.route";
import { rateLimit } from "express-rate-limit";

// security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// body parser
app.use(express.json({ limit: "15mb" }));

// cookie parser
app.use(cookieParser());

// correlation id propagation
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
app.use((req: Request, res: Response, next: NextFunction) => {
  const incoming = req.headers["x-request-id"] as string | undefined;
  const correlationId =
    incoming && incoming.length <= 64 && UUID_RE.test(incoming)
      ? incoming
      : crypto.randomUUID();
  req.correlationId = correlationId;
  res.setHeader("x-request-id", correlationId);
  next();
});

// cors => cross origin resource sharing
const allowedOrigins = process.env.ORIGIN
  ? process.env.ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : ["http://localhost:3000", "http://localhost:8081"];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// general api requests limit
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

app.use(limiter);

// routes
app.use(
  "/api/v1",
  userRouter,
  orderRouter,
  courseRouter,
  notificationRouter,
  analyticsRouter,
  layoutRouter,
  sessionRouter,
  superAdminRouter
);

// testing api
app.get("/test", (req: Request, res: Response, next: NextFunction) => {
  res.status(200).json({
    success: true,
    message: "API is working",
  });
});

// unknown route
app.use((req: Request, res: Response, next: NextFunction) => {
  const err = new Error(`Route ${req.originalUrl} not found`) as any;
  err.statusCode = 404;
  next(err);
});

// middleware calls
app.use(ErrorMiddleware);
