
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

// Generate JWT authentication token
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new Error("Invalid user ID");
  }

  return jwt.sign(
    { id: userId.toString() },
    process.env.JWT_SECRET,
    {
      expiresIn: "12d",
      algorithm: "HS256"
    }
  );
};

export default generateToken;
