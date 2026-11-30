
import mongoose from "mongoose";

// Define Category Schema
const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      maxlength: [50, "Category name cannot exceed 50 characters"]
    },

    type: {
      type: String,
      required: [true, "Category type is required"],
      enum: {
        values: ["income", "expense"],
        message: "Category type must be income or expense"
      }
    },

    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description cannot exceed 200 characters"],
      default: ""
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    isDefault: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate category names per user and type
categorySchema.index(
  { name: 1, type: 1, user: 1 },
  { unique: true }
);

// Create Category Model
const Category = mongoose.model("Category", categorySchema);

export default Category;
