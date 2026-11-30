
import Notification from "../models/Notification.js";

// @desc    Get all user notifications
// @route   GET /notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      user: req.user._id
    })
      .populate("budget", "name amount period")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notifications.length,
      notifications
    });

  } catch (error) {
    console.error("Get Notifications Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications"
    });
  }
};


 // @desc    Get unread notifications count
// @route   GET /notifications/unread-count
// @access  Private
const getUnreadNotificationsCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user._id,
      isRead: false
    });

    return res.status(200).json({
      success: true,
      unreadCount: count
    });

  } catch (error) {
    console.error("Unread Notifications Count Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve unread notifications count"
    });
  }
};


 // @desc    Mark a notification as read
// @route   PATCH /notifications/:id/read
// @access  Private
const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    notification.isRead = true;

    await notification.save();

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification
    });

  } catch (error) {
    console.error("Mark Notification As Read Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification"
    });
  }
};


 // @desc    Mark all user notifications as read
// @route   PATCH /notifications/read-all
// @access  Private
const markAllNotificationsAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      {
        user: req.user._id,
        isRead: false
      },
      {
        $set: { isRead: true }
      }
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      modifiedCount: result.modifiedCount
    });

  } catch (error) {
    console.error("Mark All Notifications Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications"
    });
  }
};


 // @desc    Delete a notification
// @route   DELETE /notifications/:id
// @access  Private
const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully"
    });

  } catch (error) {
    console.error("Delete Notification Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notification"
    });
  }
};



export { getNotifications ,getUnreadNotificationsCount, markNotificationAsRead,
markAllNotificationsAsRead,
  deleteNotification
};
