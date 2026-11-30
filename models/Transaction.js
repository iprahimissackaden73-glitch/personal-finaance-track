
import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    // Transaction title
    title: {
      type: String,
      required: [true, "Transaction title is required"],
      trim: true,
      maxlength: 100,
    },

    // Transaction amount
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },

    // Transaction type
    type: {
      type: String,
      required: true,
      enum: ["income", "expense"],
    },

    // Transaction category
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    // Transaction description
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // Transaction date
    date: {
      type: Date,
      default: Date.now,
    },

    // Transaction owner
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Transaction receipt image
    receipt: {
      url: {
        type: String,
        default: null,
      },
      fileId: {
        type: String,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

const Transaction = mongoose.model(
  "Transaction",
  transactionSchema
);

export default Transaction;
