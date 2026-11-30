
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";
import TokenBlacklist from "../models/TokenBlacklist.js";

// Protect private routes
const protect = async (req, res, next) => {
  try {
    // 1. Check JWT secret
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration error"
      });
    }

    // 2. Check Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !/^Bearer\s+\S+$/i.test(authHeader)) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, valid Bearer token required"
      });
    }

    const token = authHeader.split(/\s+/)[1];

    // 3. Verify JWT signature and expiration
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    // 4. Validate decoded user ID
    if (
      !decoded ||
      typeof decoded !== "object" ||
      !mongoose.isValidObjectId(decoded.id)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    // 5. Check token blacklist
    const blacklistedToken = await TokenBlacklist.exists({ token });

    if (blacklistedToken) {
      return res.status(401).json({
        success: false,
        message: "Token has been revoked. Please login again."
      });
    }

    // 6. Find user in database
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User no longer exists"
      });
    }

    // 7. Attach authenticated user
    req.user = user;

    return next();

  } catch (error) {
    // Invalid or expired JWT
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, token invalid or expired"
      });
    }

    // Database or unexpected errors
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication service error"
    });
  }
};

export default protect;
