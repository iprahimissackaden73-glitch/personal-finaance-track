
import mongoose from "mongoose";

// Define Blacklisted Token Schema
const tokenBlacklistSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      select: false
    },

    expiresAt: {
      type: Date,
      required: true,
      expires: 0
    }
  },
  {
    timestamps: true
  }
);

// Create TokenBlacklist Model
const TokenBlacklist = mongoose.model(
  "TokenBlacklist",
  tokenBlacklistSchema
);

export default TokenBlacklist;
