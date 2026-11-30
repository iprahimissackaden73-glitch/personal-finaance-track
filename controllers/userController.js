
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Budget from "../models/Budget.js";
import Category from "../models/Category.js";

// Shared input validation
const isValidBody = (body) => {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body)
  );
};

// Email validation
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// @desc    Get user profile
// @route   GET /users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error("Get user profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve user profile"
    });
  }
};


// @desc    Update user profile
// @route   PUT /users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    if (!isValidBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body"
      });
    }

    // Only allow name and email
    const allowedFields = ["name", "email"];

    const unknownFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${unknownFields.join(", ")}`
      });
    }

    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update"
      });
    }

    const { name, email } = req.body;

    // Validate name
    if (name !== undefined) {
      if (typeof name !== "string") {
        return res.status(400).json({
          success: false,
          message: "Name must be a string"
        });
      }

      if (name.trim().length < 2 || name.trim().length > 50) {
        return res.status(400).json({
          success: false,
          message: "Name must be between 2 and 50 characters"
        });
      }
    }

    // Validate email
    if (email !== undefined) {
      if (typeof email !== "string") {
        return res.status(400).json({
          success: false,
          message: "Email must be a string"
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!isValidEmail(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address"
        });
      }
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Update name
    if (name !== undefined) {
      user.name = name.trim();
    }

    // Update email
    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id }
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already registered"
        });
      }

      user.email = normalizedEmail;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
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

    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile"
    });
  }
};


// @desc    Change user password
// @route   PUT /users/change-password
// @access  Private
const changePassword = async (req, res) => {
  try {
    if (!isValidBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body"
      });
    }

    const allowedFields = ["currentPassword", "newPassword"];

    const unknownFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${unknownFields.join(", ")}`
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide current and new password"
      });
    }

    if (newPassword.length < 8 || newPassword.length > 64) {
      return res.status(400).json({
        success: false,
        message: "New password must be between 8 and 64 characters"
      });
    }

    // Find user and include password
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    // Prevent reusing the current password
    const isSamePassword = await user.comparePassword(newPassword);

    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password"
      });
    }

    // Save triggers bcrypt hashing in User model
    user.password = newPassword;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please login again."
    });

  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to change password"
    });
  }
};


// @desc    Delete user account and related financial data
// @route   DELETE /users/account
// @access  Private
const deleteUserAccount = async (req, res) => {
  try {
    if (!isValidBody(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body"
      });
    }

    const allowedFields = ["password"];

    const unknownFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${unknownFields.join(", ")}`
      });
    }

    const { password } = req.body;

    if (typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide your password"
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Verify password before deleting account
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password"
      });
    }

    // Delete user's financial data
    await Transaction.deleteMany({
      user: user._id
    });

    await Budget.deleteMany({
      user: user._id
    });

    // Delete only user's custom categories
    // Keep default categories
    await Category.deleteMany({
      user: user._id,
      isDefault: false
    });

    // Delete user account
    await User.findByIdAndDelete(user._id);

    return res.status(200).json({
      success: true,
      message: "Account and related financial data deleted successfully"
    });

  } catch (error) {
    console.error("Delete account error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete account"
    });
  }
};


export {
  getUserProfile,
  updateUserProfile,
  changePassword,
  deleteUserAccount
};
