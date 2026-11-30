
import express from "express";
import protect from "../middleware/protect.js";

import {
  createBudget,
  getBudgets,
  getBudgetById,
  updateBudget,
  deleteBudget,
  getBudgetProgress
} from "../controllers/budgetController.js";

const router = express.Router();

// All budget routes require authentication
router.use(protect);

/**
 * @swagger
 * tags:
 *   name: Budgets
 *   description: Budget management endpoints
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Budget:
 *       type: object
 *       required:
 *         - name
 *         - amount
 *         - category
 *         - period
 *         - startDate
 *         - endDate
 *       properties:
 *         _id:
 *           type: string
 *         name:
 *           type: string
 *           example: Monthly Food Budget
 *         amount:
 *           type: number
 *           example: 500
 *         category:
 *           type: string
 *           example: 65a123456789abcdef123456
 *         period:
 *           type: string
 *           enum: [weekly, monthly, yearly]
 *           example: monthly
 *         startDate:
 *           type: string
 *           format: date
 *           example: "2026-11-01"
 *         endDate:
 *           type: string
 *           format: date
 *           example: "2026-11-30"
 */

/**
 * @swagger
 * /budgets:
 *   post:
 *     summary: Create a new budget
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Budget'
 *     responses:
 *       201:
 *         description: Budget created successfully
 *       400:
 *         description: Invalid budget data
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Budget already exists
 */
router.post("/", createBudget);

/**
 * @swagger
 * /budgets:
 *   get:
 *     summary: Get all user budgets
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Budgets retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/", getBudgets);

/**
 * @swagger
 * /budgets/{id}:
 *   get:
 *     summary: Get a single budget
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget retrieved successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Unauthorized
 */
router.get("/:id", getBudgetById);

/**
 * @swagger
 * /budgets/{id}:
 *   put:
 *     summary: Update a budget
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Budget'
 *     responses:
 *       200:
 *         description: Budget updated successfully
 *       400:
 *         description: Invalid budget data
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Unauthorized
 */
router.put("/:id", updateBudget);

/**
 * @swagger
 * /budgets/{id}:
 *   delete:
 *     summary: Delete a budget
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget deleted successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Unauthorized
 */
router.delete("/:id", deleteBudget);

/**
 * @swagger
 * /budgets/{id}/progress:
 *   get:
 *     summary: Get budget spending progress
 *     tags: [Budgets]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Budget progress retrieved successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Unauthorized
 */
router.get("/:id/progress", getBudgetProgress);

export default router;
