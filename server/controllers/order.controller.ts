import { NextFunction, Request, Response } from "express";
import { CatchAsyncError } from "../middleware/catchAsyncErrors";
import ErrorHandler from "../utils/ErrorHandler";
import OrderModel, { IOrder } from "../models/order.Model";
import userModel from "../models/user.model";
import CourseModel, { ICourse } from "../models/course.model";
import path from "path";
import ejs from "ejs";
import sendMail from "../utils/sendMail";
import NotificationModel from "../models/notification.Model";
import { redis } from "../utils/redis";
import { getTenantFilter } from "../middleware/auth";
import { recordAuditLog } from "../utils/auditLogger";
require("dotenv").config();
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

async function verifyAndFulfillOrder(
  req: Request,
  res: Response,
  next: NextFunction,
  channel: "web" | "mobile"
) {
  const { courseId, payment_info } = req.body as IOrder;
  if (!courseId) {
    return next(new ErrorHandler("courseId is required", 400));
  }

  const user = await userModel.findById(req.user?._id);
  if (!user) {
    return next(new ErrorHandler("User not found", 404));
  }

  const courseExistInUser = user.courses.some(
    (course: any) => String(course.courseId || course._id) === String(courseId)
  );
  if (courseExistInUser) {
    return next(new ErrorHandler("You have already purchased this course", 400));
  }

  const course: ICourse | null = await CourseModel.findById(courseId);
  if (!course) {
    return next(new ErrorHandler("Course not found", 404));
  }

  let verifiedPaymentIntentId: string | undefined;

  if (course.price > 0) {
    const paymentIntentId = payment_info && (payment_info as any).id;
    if (!paymentIntentId) {
      return next(
        new ErrorHandler("Valid Stripe payment_info.id is required", 400)
      );
    }

    const existingOrder = await OrderModel.findOne({ paymentIntentId });
    if (existingOrder) {
      return next(
        new ErrorHandler("Payment intent has already been used", 409)
      );
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const expectedAmount = Math.round(course.price * 100);
    if (
      paymentIntent.status !== "succeeded" ||
      (paymentIntent.amount_received ?? paymentIntent.amount) < expectedAmount
    ) {
      await recordAuditLog({
        req,
        tenantId: course.tenantId ? String(course.tenantId) : null,
        action: "order.payment_verification_failed",
        resource: "order",
        resourceId: String(course._id),
        status: "denied",
        metadata: { channel, paymentIntentId, status: paymentIntent.status },
      });
      return next(new ErrorHandler("Payment not authorized or insufficient!", 400));
    }

    verifiedPaymentIntentId = paymentIntentId;
  }

  const tenantId = course.tenantId || user.tenantId || null;

  const order = await OrderModel.create({
    tenantId,
    courseId: String(course._id),
    userId: String(user._id),
    paymentIntentId: verifiedPaymentIntentId,
    amount: course.price,
    currency: "GBP",
    payment_info: payment_info || {},
  });

  const mailData = {
    order: {
      _id: String(course._id).slice(0, 6),
      name: course.name,
      price: course.price,
      date: new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    },
  };

  try {
    await ejs.renderFile(
      path.join(__dirname, "../mails/order-confirmation.ejs"),
      { order: mailData }
    );
    await sendMail({
      email: user.email,
      subject: "Order Confirmation",
      template: "order-confirmation.ejs",
      data: mailData,
    });
  } catch (error: any) {
    console.error("Order email send failed:", error?.message);
  }

  user.courses.push({ courseId: String(course._id) });
  await user.save();
  await redis.set(String(user._id), JSON.stringify(user.toJSON()), "EX", 604800);

  await NotificationModel.create({
    tenantId,
    user: String(user._id),
    title: "New Order",
    message: `You have a new order from ${course.name}`,
  });

  course.purchased = (course.purchased || 0) + 1;
  await course.save();

  await recordAuditLog({
    req,
    tenantId: tenantId ? String(tenantId) : null,
    action: "order.created",
    resource: "order",
    resourceId: String(order._id),
    status: "success",
    metadata: { channel, courseId: String(course._id), amount: course.price },
  });

  res.status(201).json({
    success: true,
    order,
  });
}

// create order (web)
export const createOrder = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await verifyAndFulfillOrder(req, res, next, "web");
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// create order (mobile) — now enforces full Stripe verification
export const createMobileOrder = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await verifyAndFulfillOrder(req, res, next, "mobile");
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// get All orders --- tenant-scoped for admin, global for super_admin
export const getAllOrders = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filter = getTenantFilter(req);
      const orders = await OrderModel.find(filter).sort({ createdAt: -1 });
      res.status(200).json({
        success: true,
        orders,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);

// send stripe publishable key
export const sendStripePublishableKey = CatchAsyncError(
  async (req: Request, res: Response) => {
    res.status(200).json({
      publishablekey: process.env.STRIPE_PUBLISHABLE_KEY,
    });
  }
);

// new payment — computes amount server-side when courseId/courseIds provided
export const newPayment = CatchAsyncError(
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let amountInMinorUnits: number | null = null;

      if (req.body.courseId) {
        const course = await CourseModel.findById(req.body.courseId);
        if (!course) {
          return next(new ErrorHandler("Course not found", 404));
        }
        amountInMinorUnits = Math.round(course.price * 100);
      } else if (Array.isArray(req.body.courseIds) && req.body.courseIds.length > 0) {
        const courses = await CourseModel.find({
          _id: { $in: req.body.courseIds },
        });
        const total = courses.reduce((sum, c) => sum + (c.price || 0), 0);
        amountInMinorUnits = Math.round(total * 100);
      } else if (typeof req.body.amount === "number" && req.body.amount > 0) {
        amountInMinorUnits = Math.round(req.body.amount);
      }

      if (!amountInMinorUnits || amountInMinorUnits <= 0) {
        return next(new ErrorHandler("Invalid payment amount", 400));
      }

      const myPayment = await stripe.paymentIntents.create({
        amount: amountInMinorUnits,
        currency: "GBP",
        metadata: {
          company: "E-Learning",
          userId: String(req.user?._id || ""),
        },
        automatic_payment_methods: {
          enabled: true,
        },
      });

      res.status(201).json({
        success: true,
        client_secret: myPayment.client_secret,
      });
    } catch (error: any) {
      return next(new ErrorHandler(error.message, 500));
    }
  }
);
