
import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";

// ===============================
// VALIDATION HELPERS
// ===============================

const isValidYear = (year) => {
  return (
    typeof year === "string" &&
    /^\d{4}$/.test(year) &&
    Number(year) >= 2000 &&
    Number(year) <= 2100
  );
};

// Accept only YYYY-MM-DD and reject impossible dates.
const parseDateOnly = (value) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
};

const getUserObjectId = (req) => {
  if (!mongoose.isValidObjectId(req.user?._id)) {
    return null;
  }

  return new mongoose.Types.ObjectId(req.user._id);
};

// ===============================
// FINANCIAL SUMMARY
// ===============================

// @desc Get financial summary
// @route GET /reports/summary
// @access Private

const getFinancialSummary = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const result = await Transaction.aggregate([
      {
        $match: {
          user: userId
        }
      },
      {
        $group: {
          _id: null,

          totalIncome: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, "$amount", 0]
            }
          },

          totalExpenses: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0]
            }
          },

          totalTransactions: {
            $sum: 1
          }
        }
      }
    ]);

    const summary = result[0] || {
      totalIncome: 0,
      totalExpenses: 0,
      totalTransactions: 0
    };

    summary.balance = summary.totalIncome - summary.totalExpenses;
    delete summary._id;

    return res.status(200).json({
      success: true,
      summary
    });

  } catch (error) {
    console.error("Financial summary error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve financial summary"
    });
  }
};


// ===============================
// MONTHLY REPORT
// ===============================

// @desc Get monthly financial report
// @route GET /reports/monthly
// @access Private

const getMonthlyReport = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const requestedYear = req.query.year;

    if (
      requestedYear !== undefined &&
      !isValidYear(requestedYear)
    ) {
      return res.status(400).json({
        success: false,
        message: "Year must be a valid year between 2000 and 2100"
      });
    }

    const year = requestedYear
      ? Number(requestedYear)
      : new Date().getFullYear();

    const result = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          date: {
            $gte: new Date(Date.UTC(year, 0, 1)),
            $lt: new Date(Date.UTC(year + 1, 0, 1))
          }
        }
      },
      {
        $group: {
          _id: { $month: "$date" },

          totalIncome: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, "$amount", 0]
            }
          },

          totalExpenses: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0]
            }
          },

          totalTransactions: {
            $sum: 1
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    const months = Array.from({ length: 12 }, (_, index) => {
      const monthNumber = index + 1;

      const data = result.find(
        item => item._id === monthNumber
      );

      const income = data?.totalIncome || 0;
      const expenses = data?.totalExpenses || 0;

      return {
        month: monthNumber,
        totalIncome: income,
        totalExpenses: expenses,
        balance: income - expenses,
        totalTransactions: data?.totalTransactions || 0
      };
    });

    return res.status(200).json({
      success: true,
      year,
      months
    });

  } catch (error) {
    console.error("Monthly report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve monthly report"
    });
  }
};


// ===============================
// YEARLY REPORT
// ===============================

// @desc Get yearly financial report
// @route GET /reports/yearly
// @access Private

const getYearlyReport = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const reports = await Transaction.aggregate([
      {
        $match: {
          user: userId
        }
      },
      {
        $group: {
          _id: { $year: "$date" },

          totalIncome: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, "$amount", 0]
            }
          },

          totalExpenses: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0]
            }
          },

          totalTransactions: {
            $sum: 1
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    const yearlyReports = reports.map(item => ({
      year: item._id,
      totalIncome: item.totalIncome,
      totalExpenses: item.totalExpenses,
      balance: item.totalIncome - item.totalExpenses,
      totalTransactions: item.totalTransactions
    }));

    return res.status(200).json({
      success: true,
      count: yearlyReports.length,
      reports: yearlyReports
    });

  } catch (error) {
    console.error("Yearly report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve yearly report"
    });
  }
};


// ===============================
// CATEGORY REPORT
// ===============================

// @desc Get financial report by category
// @route GET /reports/categories
// @access Private

const getCategoryReport = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const reports = await Transaction.aggregate([
      {
        $match: {
          user: userId
        }
      },
      {
        $group: {
          _id: {
            category: "$category",
            type: "$type"
          },
          totalAmount: {
            $sum: "$amount"
          },
          totalTransactions: {
            $sum: 1
          }
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id.category",
          foreignField: "_id",
          as: "category"
        }
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 0,
          categoryId: "$_id.category",
          categoryName: {
            $ifNull: ["$category.name", "Uncategorized"]
          },
          type: "$_id.type",
          totalAmount: 1,
          totalTransactions: 1
        }
      },
      {
        $sort: { totalAmount: -1 }
      }
    ]);

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports
    });

  } catch (error) {
    console.error("Category report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve category report"
    });
  }
};


// ===============================
// RECENT TRANSACTIONS
// ===============================

// @desc Get recent transactions
// @route GET /reports/recent
// @access Private

const getRecentTransactions = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const requestedLimit = req.query.limit ?? "5";

    if (
      typeof requestedLimit !== "string" ||
      !/^\d+$/.test(requestedLimit) ||
      Number(requestedLimit) < 1 ||
      Number(requestedLimit) > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Limit must be a number between 1 and 50"
      });
    }

    const limit = Number(requestedLimit);

    const transactions = await Transaction.find({
      user: userId
    })
      .populate("category", "name type")
      .sort({ date: -1, createdAt: -1 })
      .limit(limit);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      transactions
    });

  } catch (error) {
    console.error("Recent transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve recent transactions"
    });
  }
};


// ===============================
// CUSTOM DATE REPORT
// ===============================

// @desc Get financial report within a custom date range
// @route GET /reports/custom
// @access Private

const getCustomDateReport = async (req, res) => {
  try {
    const userId = getUserObjectId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid user authentication"
      });
    }

    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Start date and end date are required"
      });
    }

    const start = parseDateOnly(startDate);
    const end = parseDateOnly(endDate);

    if (!start || !end) {
      return res.status(400).json({
        success: false,
        message: "Dates must use a valid YYYY-MM-DD format"
      });
    }

    if (start > end) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date"
      });
    }

    // Exclusive end date includes the entire selected end day.
    const endExclusive = new Date(end);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);

    const result = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          date: {
            $gte: start,
            $lt: endExclusive
          }
        }
      },
      {
        $group: {
          _id: null,

          totalIncome: {
            $sum: {
              $cond: [{ $eq: ["$type", "income"] }, "$amount", 0]
            }
          },

          totalExpenses: {
            $sum: {
              $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0]
            }
          },

          totalTransactions: {
            $sum: 1
          }
        }
      }
    ]);

    const report = result[0] || {
      totalIncome: 0,
      totalExpenses: 0,
      totalTransactions: 0
    };

    report.balance = report.totalIncome - report.totalExpenses;
    delete report._id;

    return res.status(200).json({
      success: true,
      startDate,
      endDate,
      report
    });

  } catch (error) {
    console.error("Custom date report error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve custom date report"
    });
  }
};


// ===============================
// EXPORTS
// ===============================

export {
  getFinancialSummary,
  getMonthlyReport,
  getYearlyReport,
  getCategoryReport,
  getRecentTransactions,
  getCustomDateReport
};
