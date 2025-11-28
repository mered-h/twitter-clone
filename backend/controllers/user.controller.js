import Notification from "../models/notification.model.js";
import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";

export const getUserProfile = async (req, res) => {
  const { username } = req.params;
  try {
    const user = await User.findOne({ username }).select("-password");
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    res.status(200).json(user);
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

export const updateProfile = async (req, res) => {
  const { fullName, email, username, currentPassword, newPassword, bio, link } =
    req.body;

  let { profileImg, coverImg } = req.body;
  const userId = req.user._id;

  try {
    let user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    const userExists = await User.findOne({ username });
    if (userExists) {
      if (!userExists._id.equals(userId)) {
        return res.status(400).json({ error: "username is taken" });
      }
    }

    if (username < 6) {
      return res
        .status(400)
        .json({ error: "username must be at least 6 characters long" });
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "invalid email address" });
      }
    }

    const emailExists = await User.findOne({ email });
    if (emailExists) {
      if (!emailExists._id.equals(userId)) {
        return res.status(400).json({ error: "email is taken" });
      }
    }
    if (
      (!newPassword && currentPassword) ||
      (!currentPassword && newPassword)
    ) {
      return res
        .status(400)
        .json({ error: "please provide both old and new password" });
    }
    if (newPassword && currentPassword) {
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ error: "current password is incorrect" });
      }
      if (newPassword.length < 8) {
        return res
          .status(400)
          .json({ error: "password must be at least 8 characters long" });
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
    }

    if (profileImg) {
      if (user.profileImg) {
        await cloudinary.uploader.destroy(
          user.profileImg.split("/").pop().split(".")[0]
        );
      }
      const uploadedResponse = await cloudinary.uploader.upload(profileImg);
      profileImg = uploadedResponse.secure_url;
    }

    if (coverImg) {
      if (user.coverImg) {
        await cloudinary.uploader.destroy(
          user.coverImg.split("/").pop().split(".")[0]
        );
      }
      const uploadedResponse = await cloudinary.uploader.upload(coverImg);
      coverImg = uploadedResponse.secure_url;
    }

    user.fullName = fullName || user.fullName;
    user.username = username || user.username;
    user.email = email || user.email;
    user.bio = bio || user.bio;
    user.link = link || user.link;
    user.profileImg = profileImg || user.profileImg;
    user.coverImg = coverImg || user.coverImg;

    user = await user.save();
    user.password = null;

    res.status(200).json(user);
  } catch (error) {
    console.log("error in updateProfile ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};
