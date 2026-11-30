
import imagekit from "../config/imagekit.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";

// Helper: Delete old image from ImageKit
const deleteOldImage = async (fileId) => {
  if (!fileId) return;

  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    console.error("Old image deletion failed:", error.message);
  }
};

// Helper: Upload image to ImageKit
const uploadToImageKit = async (file, folder) => {
  return await imagekit.upload({
    file: file.buffer,
    fileName: `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
    folder,
  });
};

// @desc Upload profile picture
// @route POST /api/uploads/profile
// @access Private
export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const uploadedImage = await uploadToImageKit(
      req.file,
      "/personal-finance/profiles"
    );

    const oldFileId = user.profileImage?.fileId;

    user.profileImage = {
      url: uploadedImage.url,
      fileId: uploadedImage.fileId,
    };

    await user.save();

    await deleteOldImage(oldFileId);

    return res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully",
      profileImage: user.profileImage,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Profile image upload failed",
      error: error.message,
    });
  }
};

// @desc Upload transaction receipt
// @route POST /api/uploads/transactions/:transactionId/receipt
// @access Private
export const uploadTransactionReceipt = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a receipt image",
      });
    }

    const transaction = await Transaction.findOne({
      _id: req.params.transactionId,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    const uploadedImage = await uploadToImageKit(
      req.file,
      "/personal-finance/receipts"
    );

    const oldFileId = transaction.receipt?.fileId;

    transaction.receipt = {
      url: uploadedImage.url,
      fileId: uploadedImage.fileId,
    };

    await transaction.save();

    await deleteOldImage(oldFileId);

    return res.status(200).json({
      success: true,
      message: "Transaction receipt uploaded successfully",
      receipt: transaction.receipt,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Receipt upload failed",
      error: error.message,
    });
  }
};

// @desc Delete transaction receipt
// @route DELETE /api/uploads/transactions/:transactionId/receipt
// @access Private
export const deleteTransactionReceipt = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.transactionId,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    if (!transaction.receipt?.fileId) {
      return res.status(404).json({
        success: false,
        message: "No receipt image found",
      });
    }

    const fileId = transaction.receipt.fileId;

    await imagekit.deleteFile(fileId);

    transaction.receipt = undefined;

    await transaction.save();

    return res.status(200).json({
      success: true,
      message: "Transaction receipt deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Receipt deletion failed",
      error: error.message,
    });
  }
};

