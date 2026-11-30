
import mongoose from "mongoose";

import Transaction from "../models/Transaction.js";
import Category from "../models/Category.js";
import checkBudgetNotifications from "../utils/checkBudgetNotifications.js";

// Allowed fields for creating and updating transactions
const allowedFields = [
  "title",
  "amount",
  "type",
  "category",
  "description",
  "date"
];

// Validate transaction ID
const isValidId = (id) => mongoose.isValidObjectId(id);

// Validate date
const isValidDate = (date) => {
  return (
    typeof date === "string" &&
    date.trim() !== "" &&
    !Number.isNaN(Date.parse(date))
  );
};

// Validate amount
const isValidAmount = (amount) => {
  return (
    amount !== null &&
    amount !== "" &&
    Number.isFinite(Number(amount)) &&
    Number(amount) > 0
  );
};

// Validate category ownership and type
const findValidCategory = async (categoryId, userId, type) => {
  return Category.findOne({
    _id: categoryId,
    type,
    $or: [
      { user: userId },
      { isDefault: true }
    ]
  });
};

// Centralized error handler
const handleTransactionError = (res, error, message) => {
  console.error(message, error);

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


// @desc Create a new transaction
// @route POST /transactions
// @access Private
const createTransaction = async (req, res) => {
  try {
    const unknownFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unknown fields: ${unknownFields.join(", ")}`
      });
    }

    const {
      title,
      amount,
      type,
      category,
      description,
      date
    } = req.body;

    if (
      title === undefined ||
      amount === undefined ||
      type === undefined ||
      category === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, amount, type and category are required"
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Title must be between 1 and 100 characters"
      });
    }

    if (!isValidAmount(amount)) {
      return res.status(400).json({
        success: false,
        message: "Amount must be a valid number greater than zero"
      });
    }

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be income or expense"
      });
    }

    if (!isValidId(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    if (
      description !== undefined &&
      (
        typeof description !== "string" ||
        description.length > 500
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string with maximum 500 characters"
      });
    }

    if (date !== undefined && !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction date"
      });
    }

    const categoryExists = await findValidCategory(
      category,
      req.user._id,
      type
    );

    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: "Category not found or category type does not match"
      });
    }

    const transaction = await Transaction.create({
      title: title.trim(),
      amount: Number(amount),
      type,
      category,
      description: description?.trim() || "",
      ...(date !== undefined && { date }),
      user: req.user._id
    });

    // Check budget notifications after creating transaction
    await checkBudgetNotifications(req.user._id);

    return res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      transaction
    });

  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Failed to create transaction"
    );
  }
};


// @desc Get all user transactions
// @route GET /transactions
// @access Private
const getTransactions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      type,
      category,
      startDate,
      endDate,
      sort = "newest"
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values. Page must be at least 1 and limit must be between 1 and 100."
      });
    }

    if (
      type !== undefined &&
      !["income", "expense"].includes(type)
    ) {
      return res.status(400).json({
        success: false,
        message: "Type must be income or expense"
      });
    }

    if (category !== undefined && !isValidId(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    if (
      startDate !== undefined &&
      !isValidDate(startDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid start date"
      });
    }

    if (
      endDate !== undefined &&
      !isValidDate(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid end date"
      });
    }

    if (
      startDate &&
      endDate &&
      new Date(startDate) > new Date(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date"
      });
    }

    if (!["newest", "oldest"].includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Sort must be newest or oldest"
      });
    }

    const filter = {
      user: req.user._id
    };

    if (type) filter.type = type;
    if (category) filter.category = category;

    if (startDate || endDate) {
      filter.date = {};

      if (startDate) {
        filter.date.$gte = new Date(startDate);
      }

      if (endDate) {
        filter.date.$lte = new Date(endDate);
      }
    }

    const total = await Transaction.countDocuments(filter);

    const transactions = await Transaction.find(filter)
      .populate("category", "name type")
      .sort({ date: sort === "newest" ? -1 : 1 })
      .skip((pageNumber - 1) * limitNumber)
      .limit(limitNumber);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page: pageNumber,
      pages: Math.ceil(total / limitNumber),
      transactions
    });

  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Failed to retrieve transactions"
    );
  }
};


// @desc Get a single transaction
// @route GET /transactions/:id
// @access Private
const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const transaction = await Transaction.findOne({
      _id: id,
      user: req.user._id
    }).populate("category", "name type");

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    return res.status(200).json({
      success: true,
      transaction
    });

  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Failed to retrieve transaction"
    );
  }
};


// @desc Update a transaction
// @route PUT /transactions/:id
// @access Private
const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const unknownFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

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

    const transaction = await Transaction.findOne({
      _id: id,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    const {
      title,
      amount,
      type,
      category,
      description,
      date
    } = req.body;

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Title must be between 1 and 100 characters"
        });
      }

      transaction.title = title.trim();
    }

    if (amount !== undefined) {
      if (!isValidAmount(amount)) {
        return res.status(400).json({
          success: false,
          message: "Amount must be a valid number greater than zero"
        });
      }

      transaction.amount = Number(amount);
    }

    if (type !== undefined) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Type must be income or expense"
        });
      }

      transaction.type = type;
    }

    if (category !== undefined) {
      if (!isValidId(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID"
        });
      }

      transaction.category = category;
    }

    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        description.length > 500
      ) {
        return res.status(400).json({
          success: false,
          message: "Description must be a string with maximum 500 characters"
        });
      }

      transaction.description = description.trim();
    }

    if (date !== undefined) {
      if (!isValidDate(date)) {
        return res.status(400).json({
          success: false,
          message: "Invalid transaction date"
        });
      }

      transaction.date = date;
    }

    // Validate the final category and transaction type together
    const categoryExists = await findValidCategory(
      transaction.category,
      req.user._id,
      transaction.type
    );

    if (!categoryExists) {
      return res.status(400).json({
        success: false,
        message: "Category not found or category type does not match"
      });
    }

    await transaction.save();

    // Recalculate budget notifications after updating transaction
    await checkBudgetNotifications(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Transaction updated successfully",
      transaction
    });

  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Failed to update transaction"
    );
  }
};


// @desc Delete a transaction
// @route DELETE /transactions/:id
// @access Private
const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID"
      });
    }

    const transaction = await Transaction.findOne({
      _id: id,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    await transaction.deleteOne();

    // Recalculate budget notifications after deleting transaction
    await checkBudgetNotifications(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Transaction deleted successfully"
    });

  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Failed to delete transaction"
    );
  }
};


export {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction
};
