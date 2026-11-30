
import mongoose from "mongoose";
import Category from "../models/Category.js";
import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";

const allowedFields = ["name", "type", "description"];

const validTypes = ["income", "expense"];

// Check ObjectId
const isValidId = (id) => mongoose.isValidObjectId(id);

// Centralized error handler
const handleCategoryError = (res, error, message) => {
  console.error(message, error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Category already exists"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  return res.status(500).json({
    success: false,
    message
  });
};

// Check unknown fields
const getUnknownFields = (body) => {
  return Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );
};


// @desc Create a new category
// @route POST /categories
// @access Private
const createCategory = async (req, res) => {
  try {
    const unknownFields = getUnknownFields(req.body);

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unknown fields: ${unknownFields.join(", ")}`
      });
    }

    const { name, type, description } = req.body;

    if (name === undefined || type === undefined) {
      return res.status(400).json({
        success: false,
        message: "Category name and type are required"
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Category name must be between 1 and 50 characters"
      });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be income or expense"
      });
    }

    if (
      description !== undefined &&
      (
        typeof description !== "string" ||
        description.length > 200
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string with maximum 200 characters"
      });
    }

    const normalizedName = name.trim().toLowerCase();

    const existingCategory = await Category.findOne({
      name: normalizedName,
      type,
      user: req.user._id
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category already exists"
      });
    }

    const category = await Category.create({
      name: normalizedName,
      type,
      description: description?.trim() || "",
      user: req.user._id,
      isDefault: false
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category
    });

  } catch (error) {
    return handleCategoryError(
      res,
      error,
      "Failed to create category"
    );
  }
};


// @desc Get all user and default categories
// @route GET /categories
// @access Private
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      $or: [
        { user: req.user._id },
        { isDefault: true }
      ]
    }).sort({ type: 1, name: 1 });

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories
    });

  } catch (error) {
    return handleCategoryError(
      res,
      error,
      "Failed to retrieve categories"
    );
  }
};


// @desc Get single category
// @route GET /categories/:id
// @access Private
const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    const category = await Category.findOne({
      _id: id,
      $or: [
        { user: req.user._id },
        { isDefault: true }
      ]
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    return res.status(200).json({
      success: true,
      category
    });

  } catch (error) {
    return handleCategoryError(
      res,
      error,
      "Failed to retrieve category"
    );
  }
};


// @desc Update category
// @route PUT /categories/:id
// @access Private
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    const unknownFields = getUnknownFields(req.body);

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unknown fields: ${unknownFields.join(", ")}`
      });
    }

    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No update fields provided"
      });
    }

    const category = await Category.findOne({
      _id: id,
      user: req.user._id,
      isDefault: false
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found or cannot be updated"
      });
    }

    const { name, type, description } = req.body;

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 50
      ) {
        return res.status(400).json({
          success: false,
          message: "Category name must be between 1 and 50 characters"
        });
      }

      category.name = name.trim().toLowerCase();
    }

    if (type !== undefined) {
      if (!validTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Type must be income or expense"
        });
      }

      // Do not change category type if existing records use it
      if (type !== category.type) {
      
        const [transactionExists, budgetExists] = await Promise.all([
  Transaction.exists({
    category: category._id,
    user: req.user._id
  }),
  Budget.exists({
    category: category._id,
    user: req.user._id
  })
]);
        if (transactionExists || budgetExists) {
          return res.status(409).json({
            success: false,
            message: "Cannot change category type because transactions or budgets are using this category"
          });
        }
      }

      category.type = type;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 200
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must be a string with maximum 200 characters"
        });
      }

      category.description = description.trim();
    }

    const existingCategory = await Category.findOne({
      _id: { $ne: category._id },
      name: category.name,
      type: category.type,
      user: req.user._id
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "Category already exists"
      });
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category
    });

  } catch (error) {
    return handleCategoryError(
      res,
      error,
      "Failed to update category"
    );
  }
};


// @desc Delete category
// @route DELETE /categories/:id
// @access Private
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    const category = await Category.findOne({
      _id: id,
      user: req.user._id,
      isDefault: false
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found or cannot be deleted"
      });
    }

    // Check whether transactions or budgets use this category
const [transactionExists, budgetExists] = await Promise.all([
  Transaction.exists({
    category: category._id,
    user: req.user._id
  }),
  Budget.exists({
    category: category._id,
    user: req.user._id
  })
]);
    if (transactionExists || budgetExists) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete category because transactions or budgets are using it"
      });
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully"
    });

  } catch (error) {
    return handleCategoryError(
      res,
      error,
      "Failed to delete category"
    );
  }
};


export {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory
};
