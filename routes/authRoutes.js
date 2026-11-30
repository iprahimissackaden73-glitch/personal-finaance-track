
import express from "express";

import {
  registerUser,
  loginUser,
  profile,
  logoutUser
} from "../controllers/authController.js";

import protect from "../middleware/protect.js";
import validate from "../middleware/validate.js";

import {
  registerSchema,
  loginSchema
} from "../middleware/authValidation.js";

import loginLimiter from "../middleware/loginLimiter.js";
import registerLimiter from "../middleware/registerLimiter.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and account access
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ahmed Ali
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ahmed@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Invalid input or missing fields
 *       409:
 *         description: Email already exists
 *       429:
 *         description: Too many registration attempts
 *       500:
 *         description: Internal server error
 */
router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  registerUser
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ahmed@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123
 *     responses:
 *       200:
 *         description: Login successful, returns JWT token
 *       400:
 *         description: Missing or invalid input
 *       401:
 *         description: Invalid email or password
 *       429:
 *         description: Too many login attempts
 *       500:
 *         description: Internal server error
 */
router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  loginUser
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout authenticated user
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful, token revoked
 *       401:
 *         description: Unauthorized or invalid token
 *       500:
 *         description: Internal server error
 */
router.post("/logout", protect, logoutUser);

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Get logged-in user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get("/profile", protect, profile);

export default router;
