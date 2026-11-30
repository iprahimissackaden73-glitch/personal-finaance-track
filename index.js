
import "dotenv/config";

import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import multer from "multer";

import connectDB from "./config/db.js";
import swaggerSpec from "./config/swagger.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

const app = express();

// Trust reverse proxy in production
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// 1. Security headers
app.use(helmet());

// 2. HTTP request logging
app.use(
  morgan(
    process.env.NODE_ENV === "production"
      ? "combined"
      : "dev"
  )
);

// 3. CORS configuration
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE"
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization"
  ]
};

app.use(cors(corsOptions));

// 4. Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

app.use(apiLimiter);

// 5. Request body limits
app.use(express.json({
  limit: "10kb"
}));

app.use(express.urlencoded({
  extended: true,
  limit: "10kb"
}));

// 6. API Routes
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/categories", categoryRoutes);
app.use("/transactions", transactionRoutes);
app.use("/reports", reportRoutes);
app.use("/budgets", budgetRoutes);
app.use("/notifications", notificationRoutes);

// Image Upload Routes
app.use("/uploads", uploadRoutes);

// 7. Swagger Documentation
app.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

// 8. Home route
app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Personal Finance Tracker API is running!",
    database:
      mongoose.connection.readyState === 1
        ? "Connected"
        : "Disconnected"
  });
});

// 9. Not Found middleware
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// 10. Global Error Handler
app.use((error, req, res, next) => {
  console.error("❌ Server Error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  // Multer errors
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Image size must not exceed 5MB"
        : error.message;

    return res.status(400).json({
      success: false,
      message
    });
  }

  // Invalid image format
  if (
    error.message ===
    "Only JPG, PNG and WEBP images are allowed"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  const statusCode =
    error.status || error.statusCode || 500;

  const safeStatusCode =
    statusCode >= 400 && statusCode < 600
      ? statusCode
      : 500;

  return res.status(safeStatusCode).json({
    success: false,

    message:
      error.message === "Not allowed by CORS"
        ? "Origin not allowed by CORS"
        : safeStatusCode >= 400 && safeStatusCode < 500
          ? error.message
          : "Internal server error"
  });
});

// 11. Connect MongoDB before starting server
await connectDB();

// 12. Start server
const PORT = process.env.PORT || 310;

app.listen(PORT, () => {
  console.log("=================================");
  console.log("🚀 Personal Finance Tracker API");
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || "production"}`);

  console.log(
    `📚 Swagger Docs: ${
      process.env.API_URL || `http://localhost:${PORT}`
    }/docs`
  );
});
