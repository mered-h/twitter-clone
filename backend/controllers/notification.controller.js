import Notification from "../models/notification.model.js";

export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const notifications = await Notification.find({ to: userId }).populate({
      path: "form",
      select: "username profile",
    });
    await Notification.updateMany({ to: userId }, { read: true });
    res.status(200).json(notifications);
  } catch (error) {
    console.log("error in getNotifications ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const deleteNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    await Notification.deleteMany({ to: userId });
    res.status(200).json({ message: "notifications deleted succesfully" });
  } catch (error) {
    console.log("error in deleteNotification ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ error: "notification not found" });
    }
    if (!notification.to.equals(userId)) {
      return res
        .status(403)
        .json({ error: "you are not allowed to delete this notification" });
    }

    await Notification.findByIdAndDelete(id);
    res.status(200).json({ message: "notification deleted succesfully" });
  } catch (error) {
    console.log("error in deleteNotification ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};
