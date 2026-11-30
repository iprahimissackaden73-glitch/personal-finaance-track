
import mongoose from "mongoose";

import Budget from "../models/Budget.js";

import Category from "../models/Category.js";

import Transaction from "../models/Transaction.js";



// Allowed budget periods

const allowedPeriods = ["weekly", "monthly", "yearly"];



// Validate MongoDB ObjectId

const isValidId = (id) => {
  return mongoose.isValidObjectId(id);
};



// Validate date values

const isValidDate = (date) => {
  return (
    typeof date === "string" &&
    date.trim() !== "" &&
    !Number.isNaN(Date.parse(date))
  );
};



// Validate budget amount

const isValidAmount = (amount) => {
  return (
    amount !== null &&
    amount !== undefined &&
    amount !== "" &&
    Number.isFinite(Number(amount)) &&
    Number(amount) > 0
  );
};



// Validate expense category ownership

const findExpenseCategory = async (categoryId, userId) => {

  if (!isValidId(categoryId)) {
    return null;
  }

  return Category.findOne({
    _id: categoryId,
    $or: [
      { user: userId },
      { isDefault: true }
    ],
    type: "expense"
  });

};





// @desc Create a new budget

// @route POST /budgets

// @access Private



const createBudget = async (req, res) => {

  try {

    const {
      name,
      amount,
      category,
      period = "monthly",
      startDate,
      endDate
    } = req.body;



    // Reject unknown fields

    const allowedFields = [
      "name",
      "amount",
      "category",
      "period",
      "startDate",
      "endDate"
    ];

    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid fields provided",
        fields: invalidFields
      });
    }



    // Validate required fields

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      amount === undefined ||
      amount === null ||
      !category ||
      !startDate ||
      !endDate
    ) {

      return res.status(400).json({

        success: false,

        message: "Please provide all required fields. Budget name cannot exceed 100 characters"

      });

    }



    // Validate amount

    const budgetAmount = Number(amount);



    if (!isValidAmount(amount)) {

      return res.status(400).json({

        success: false,

        message: "Budget amount must be greater than zero"

      });

    }



    // Validate period

    if (!allowedPeriods.includes(period)) {

      return res.status(400).json({

        success: false,

        message: "Period must be weekly, monthly or yearly"

      });

    }



    // Validate category

    if (!isValidId(category)) {

      return res.status(400).json({

        success: false,

        message: "Invalid category ID"

      });

    }



    const selectedCategory = await findExpenseCategory(

      category,

      req.user._id

    );



    if (!selectedCategory) {

      return res.status(404).json({

        success: false,

        message: "Expense category not found"

      });

    }



    // Validate dates

    if (!isValidDate(startDate) || !isValidDate(endDate)) {

      return res.status(400).json({

        success: false,

        message: "Please provide valid dates"

      });

    }



    const start = new Date(startDate);

    const end = new Date(endDate);



    if (start > end) {

      return res.status(400).json({

        success: false,

        message: "Start date cannot be after end date"

      });

    }



    // Create budget

    const budget = await Budget.create({

      name: name.trim(),

      amount: budgetAmount,

      category: selectedCategory._id,

      period,

      startDate: start,

      endDate: end,

      user: req.user._id

    });



    return res.status(201).json({

      success: true,

      message: "Budget created successfully",

      budget

    });



  } catch (error) {

    if (error.code === 11000) {

      return res.status(409).json({

        success: false,

        message: "A budget already exists for this category, period and start date"

      });

    }



    if (error.name === "ValidationError" || error.name === "CastError") {

      return res.status(400).json({

        success: false,

        message: error.message

      });

    }



    console.error("Create Budget Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to create budget"

    });

  }

};





// @desc Get all user budgets

// @route GET /budgets

// @access Private



const getBudgets = async (req, res) => {

  try {

    const budgets = await Budget.find({

      user: req.user._id

    })

      .populate("category", "name type")

      .sort({ createdAt: -1 });



    return res.status(200).json({

      success: true,

      count: budgets.length,

      budgets

    });



  } catch (error) {

    console.error("Get Budgets Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to retrieve budgets"

    });

  }

};





// @desc Get single budget

// @route GET /budgets/:id

// @access Private



const getBudgetById = async (req, res) => {

  try {

    const { id } = req.params;



    if (!isValidId(id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid budget ID"

      });

    }



    const budget = await Budget.findOne({

      _id: id,

      user: req.user._id

    }).populate("category", "name type");



    if (!budget) {

      return res.status(404).json({

        success: false,

        message: "Budget not found"

      });

    }



    return res.status(200).json({

      success: true,

      budget

    });



  } catch (error) {

    console.error("Get Budget Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to retrieve budget"

    });

  }

};





// @desc Update budget

// @route PUT /budgets/:id

// @access Private



const updateBudget = async (req, res) => {

  try {

    const { id } = req.params;



    // Validate budget ID

    if (!isValidId(id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid budget ID"

      });

    }



    // Find user's budget

    const budget = await Budget.findOne({

      _id: id,

      user: req.user._id

    });



    if (!budget) {

      return res.status(404).json({

        success: false,

        message: "Budget not found"

      });

    }



    // Only allow these fields to be updated

    const allowedFields = [

      "name",

      "amount",

      "category",

      "period",

      "startDate",

      "endDate"

    ];



    // Reject unknown fields

    const invalidFields = Object.keys(req.body).filter(

      (field) => !allowedFields.includes(field)

    );



    if (invalidFields.length > 0) {

      return res.status(400).json({

        success: false,

        message: "Invalid fields provided",

        fields: invalidFields

      });

    }



    // Reject empty update body

    if (Object.keys(req.body).length === 0) {

      return res.status(400).json({

        success: false,

        message: "Please provide at least one field to update"

      });

    }



    // Validate name

    if (req.body.name !== undefined) {

      if (

        typeof req.body.name !== "string" ||

        !req.body.name.trim()

      ) {

        return res.status(400).json({

          success: false,

          message: "Budget name cannot be empty"

        });

      }



      if (req.body.name.trim().length > 100) {

        return res.status(400).json({

          success: false,

          message: "Budget name cannot exceed 100 characters"

        });

      }



      budget.name = req.body.name.trim();

    }



    // Validate amount

    if (req.body.amount !== undefined) {

      const budgetAmount = Number(req.body.amount);



      if (!isValidAmount(req.body.amount)) {

        return res.status(400).json({

          success: false,

          message: "Budget amount must be greater than zero"

        });

      }



      budget.amount = budgetAmount;

    }



    // Validate period

    if (req.body.period !== undefined) {

      if (!allowedPeriods.includes(req.body.period)) {

        return res.status(400).json({

          success: false,

          message: "Period must be weekly, monthly or yearly"

        });

      }



      budget.period = req.body.period;

    }



    // Validate category

    if (req.body.category !== undefined) {

      if (!isValidId(req.body.category)) {

        return res.status(400).json({

          success: false,

          message: "Invalid category ID"

        });

      }



      const selectedCategory = await findExpenseCategory(

        req.body.category,

        req.user._id

      );



      if (!selectedCategory) {

        return res.status(400).json({

          success: false,

          message: "Invalid expense category"

        });

      }



      budget.category = selectedCategory._id;

    }



    // Validate start date

    if (req.body.startDate !== undefined) {

      if (!isValidDate(req.body.startDate)) {

        return res.status(400).json({

          success: false,

          message: "Invalid start date"

        });

      }



      budget.startDate = new Date(req.body.startDate);

    }



    // Validate end date

    if (req.body.endDate !== undefined) {

      if (!isValidDate(req.body.endDate)) {

        return res.status(400).json({

          success: false,

          message: "Invalid end date"

        });

      }



      budget.endDate = new Date(req.body.endDate);

    }



    // Validate final date range

    if (budget.startDate > budget.endDate) {

      return res.status(400).json({

        success: false,

        message: "Start date cannot be after end date"

      });

    }



    await budget.save();



    return res.status(200).json({

      success: true,

      message: "Budget updated successfully",

      budget

    });



  } catch (error) {

    if (error.code === 11000) {

      return res.status(409).json({

        success: false,

        message: "A budget already exists for this category, period and start date"

      });

    }



    if (error.name === "ValidationError" || error.name === "CastError") {

      return res.status(400).json({

        success: false,

        message: error.message

      });

    }



    console.error("Update Budget Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to update budget"

    });

  }

};





// @desc Delete budget

// @route DELETE /budgets/:id

// @access Private



const deleteBudget = async (req, res) => {

  try {

    const { id } = req.params;



    // Validate budget ID

    if (!isValidId(id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid budget ID"

      });

    }



    const budget = await Budget.findOneAndDelete({

      _id: id,

      user: req.user._id

    });



    if (!budget) {

      return res.status(404).json({

        success: false,

        message: "Budget not found"

      });

    }



    return res.status(200).json({

      success: true,

      message: "Budget deleted successfully"

    });



  } catch (error) {

    console.error("Delete Budget Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to delete budget"

    });

  }

};





// @desc Get budget spending progress

// @route GET /budgets/:id/progress

// @access Private



const getBudgetProgress = async (req, res) => {

  try {

    const { id } = req.params;



    // Validate budget ID

    if (!isValidId(id)) {

      return res.status(400).json({

        success: false,

        message: "Invalid budget ID"

      });

    }



    // Find budget belonging to logged-in user

    const budget = await Budget.findOne({

      _id: id,

      user: req.user._id

    }).populate("category", "name type");



    if (!budget) {

      return res.status(404).json({

        success: false,

        message: "Budget not found"

      });

    }



    // Check if budget category still exists

    if (!budget.category) {

      return res.status(409).json({

        success: false,

        message: "Budget category no longer exists"

      });

    }



    // Calculate expenses within budget date range

    const result = await Transaction.aggregate([

      {

        $match: {

          user: req.user._id,

          category: budget.category._id,

          type: "expense",

          date: {

            $gte: budget.startDate,

            $lte: budget.endDate

          }

        }

      },

      {

        $group: {

          _id: null,

          totalSpent: { $sum: "$amount" }

        }

      }

    ]);



    const totalSpent = result.length > 0

      ? result[0].totalSpent

      : 0;



    const remaining = budget.amount - totalSpent;



    const usagePercentage = Number(

      ((totalSpent / budget.amount) * 100).toFixed(2)

    );



    let status = "within_budget";

    let alert = null;



    if (usagePercentage >= 100) {

      status = "exceeded";

      alert = {

        level: "danger",

        message: "You have exceeded your budget limit!"

      };

    } else if (usagePercentage >= 80) {

      status = "warning";

      alert = {

        level: "warning",

        message: "You have used 80% or more of your budget!"

      };

    }



    return res.status(200).json({

      success: true,

      progress: {

        budget: budget.name,

        category: budget.category.name,

        budgetAmount: budget.amount,

        totalSpent,

        remaining,

        usagePercentage,

        status,

        alert

      }

    });



  } catch (error) {

    console.error("Budget Progress Error:", error);



    return res.status(500).json({

      success: false,

      message: "Failed to retrieve budget progress"

    });

  }

};











// Export budget controllers

export {

  createBudget,

  getBudgets,

  getBudgetById,

  updateBudget,

  deleteBudget,

  getBudgetProgress

};
