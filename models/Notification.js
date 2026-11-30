import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    budget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Budget",
      required: true
    },

    threshold: {
      type: Number,
      enum: [80, 100],
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    },

    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// Prevent duplicate alerts for the same budget threshold
notificationSchema.index(
  { user: 1, budget: 1, threshold: 1 },
  { unique: true }
);

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;