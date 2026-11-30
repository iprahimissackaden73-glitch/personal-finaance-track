
import express from "express";
import protect from "../middleware/protect.js";

import {
  getFinancialSummary,
  getMonthlyReport,
  getYearlyReport,
  getCategoryReport,
  getRecentTransactions,
  getCustomDateReport
} from "../controllers/reportController.js";

const router = express.Router();

// All report routes require authentication
router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Financial reporting endpoints
 */

/**
 * @swagger
 * /reports/summary:
 *   get:
 *     summary: Get total income, expenses and balance
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Financial summary retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/summary", getFinancialSummary);

/**
 * @swagger
 * /reports/monthly:
 *   get:
 *     summary: Get monthly financial report
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         required: false
 *         description: Year between 2000 and 2100. Defaults to current year.
 *         schema:
 *           type: integer
 *           minimum: 2000
 *           maximum: 2100
 *           example: 2026
 *     responses:
 *       200:
 *         description: Monthly report retrieved successfully
 *       400:
 *         description: Invalid year
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/monthly", getMonthlyReport);

/**
 * @swagger
 * /reports/yearly:
 *   get:
 *     summary: Get yearly financial reports
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Yearly reports retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/yearly", getYearlyReport);

/**
 * @swagger
 * /reports/categories:
 *   get:
 *     summary: Get financial report grouped by category
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Category report retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/categories", getCategoryReport);

/**
 * @swagger
 * /reports/recent:
 *   get:
 *     summary: Get recent transactions
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Number of recent transactions. Defaults to 5.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 5
 *           example: 10
 *     responses:
 *       200:
 *         description: Recent transactions retrieved successfully
 *       400:
 *         description: Invalid limit
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/recent", getRecentTransactions);

/**
 * @swagger
 * /reports/custom:
 *   get:
 *     summary: Get financial report within a custom date range
 *     tags: [Reports]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         description: Start date in YYYY-MM-DD format
 *         schema:
 *           type: string
 *           format: date
 *           example: "2026-01-01"
 *       - in: query
 *         name: endDate
 *         required: true
 *         description: End date in YYYY-MM-DD format
 *         schema:
 *           type: string
 *           format: date
 *           example: "2026-11-30"
 *     responses:
 *       200:
 *         description: Custom date report retrieved successfully
 *       400:
 *         description: Missing or invalid dates
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/custom", getCustomDateReport);

export default router;
