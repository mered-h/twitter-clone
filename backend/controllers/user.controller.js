import Notification from "../models/notification.model.js";
import User from "../models/user.model.js";

export const getUserProfile = async (req, res) => {
  const { username } = req.params;
  try {
    const user = await User.findOne({ username }).select("-password");
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    res.status(200).json({ user });
  } catch (error) {
    console.log("error in getUserProfile ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const followUnfollow = async (req, res) => {
  try {
    if (req.params.id === req.user._id) {
      return res
        .status(400)
        .json({ error: "you can't follow/unfollow yourself" });
    }

    const currentUser = await User.findById(req.user._id).select("-password");
    const targetUser = await User.findById(req.params.id).select("-password");

    if (!currentUser || !targetUser) {
      return res.status(400).json({ error: "user not found" });
    }

    const isfollowing = currentUser.following.includes(req.params.id);
    if (isfollowing) {
      await User.findByIdAndUpdate(currentUser._id, {
        $pull: { following: targetUser._id },
      });
      await User.findByIdAndUpdate(targetUser._id, {
        $pull: { followers: currentUser._id },
      });
      res.status(200).json({ message: "user unfollowed successfully" });
    } else {
      await User.findByIdAndUpdate(currentUser._id, {
        $push: { following: targetUser._id },
      });

      await User.findByIdAndUpdate(targetUser._id, {
        $push: { followers: currentUser._id },
      });

      const newNotification = new Notification({
        from: currentUser._id,
        to: targetUser._id,
        type: "follow",
      });

      await newNotification.save();

      res.status(200).json({ message: "user followed successfully" });
    }
  } catch (error) {
    console.log("error in followUnfollow ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const getSuggestedUsers = async (req, res) => {
  try {
    const userId = req.user._id;
    const usersFollowedByMe = await User.findById(userId).select("following");
    const users = await User.aggregate([
      {
        $match: {
          _id: { $ne: userId },
        },
      },
      { $sample: { size: 10 } },
    ]);

    const filteredUsers = users.filter(
      (user) => !usersFollowedByMe.following.includes(user._id)
    );
    const suggestedUsers = filteredUsers.slice(0, 4);
    suggestedUsers.forEach((user) => (user.password = null));
    res.status(200).json(suggestedUsers);
  } catch (error) {
    console.log("error in getSuggestedUsers ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};
