
import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";
import Notification from "../models/Notification.js";

// Check budget usage and create notifications
const checkBudgetNotifications = async (userId) => {
  try {
    // Get all budgets belonging to this user
    const budgets = await Budget.find({
      user: userId
    });

    for (const budget of budgets) {
      // Calculate total expenses for this budget
      const result = await Transaction.aggregate([
        {
          $match: {
            user: budget.user,
            category: budget.category,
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
            totalExpenses: { $sum: "$amount" }
          }
        }
      ]);

      const totalExpenses = result[0]?.totalExpenses || 0;

      const percentage = (totalExpenses / budget.amount) * 100;

      // Check notification thresholds
      const thresholds = [
        {
          value: 80,
          title: "Budget Almost Reached",
          message: `You have used ${percentage.toFixed(1)}% of your ${budget.name} budget.`
        },
        {
          value: 100,
          title: "Budget Limit Reached",
          message: `You have reached or exceeded your ${budget.name} budget limit.`
        }
      ];

      for (const threshold of thresholds) {
        if (percentage >= threshold.value) {
          // Create notification only once per threshold
          await Notification.updateOne(
            {
              user: userId,
              budget: budget._id,
              threshold: threshold.value
            },
            {
              $setOnInsert: {
                user: userId,
                budget: budget._id,
                threshold: threshold.value,
                title: threshold.title,
                message: threshold.message
              }
            },
            {
              upsert: true,
              setDefaultsOnInsert: true
            }
          );
        }
      }
    }
  } catch (error) {
    // Do not fail transaction creation if notification checking fails
    console.error(
      "❌ Budget notification check failed:",
      error.message
    );
  }
};

export default checkBudgetNotifications;
