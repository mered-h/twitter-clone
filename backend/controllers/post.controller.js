import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";
import { v2 as cloudinary } from "cloudinary";
import { populate } from "dotenv";

export const createPost = async (req, res) => {
  const userId = req.user._id;
  const { text } = req.body;
  let { image } = req.body;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    if (!text && !image) {
      return res.status(400).json({
        error: "post can not be empty, provide either a text or an image",
      });
    }

    if (image) {
      await cloudinary.uploader.upload(image, (error, result) => {
        if (error) {
          console.log(error);
        } else {
          image = result.secure_url;
        }
      });
    }

    const newPost = new Post({
      text,
      image,
      user: user._id,
    });

    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    console.log("error in createPost ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const deletePost = async (req, res) => {
  const { id } = req.params;
  try {
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ error: "post not found" });
    }

    if (!post.user.equals(req.user._id)) {
      return res
        .status(401)
        .json({ error: "you are not authorized to delete this post" });
    }

    if (post.image) {
      await cloudinary.uploader.destroy(
        user.profileImg.split("/").pop().split(".")[0]
      );
    }

    await Post.findByIdAndDelete(id);

    res.status(200).json({ message: "post deleted sucessfully" });
  } catch (error) {
    console.log("error in deletePost");
    res.status(500).json({ error: "internal error" });
  }
};

export const commentOnPost = async (req, res) => {
  const { id } = req.params;
  const { text } = req.body;
  try {
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ error: "post not found" });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    if (!text) {
      return res.status(400).json({ error: "comment can not be empty" });
    }

    const newComment = {
      text,
      user: user._id,
    };

    post.comments.push(newComment);
    await post.save();

    res.status(201).json(post);
  } catch (error) {
    console.log("error in commentOnPost ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const likeUnlikePost = async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }
    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ error: "post not found" });
    }

    const userLikedPost = post.likes.includes(user._id);

    if (userLikedPost) {
      await Post.updateOne({ _id: post._id }, { $pull: { likes: user._id } });
      await User.updateOne(
        { _id: user._id },
        { $pull: { likedPosts: post._id } }
      );
      const updatedLikes = post.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
      res.status(200).json(updatedLikes);
    } else {
      post.likes.push(user._id);
      await User.updateOne(
        { _id: user._id },
        { $push: { likedPosts: post._id } }
      );

      await post.save();

      const notification = new Notification({
        from: user._id,
        to: post.user,
        type: "like",
      });
      await notification.save();
      const updatedLikes = post.likes;
      res.status(200).json(updatedLikes);
    }
  } catch (error) {
    console.log("error in likeUnlikePost ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate({ path: "user", select: "-password" })
      .populate({ path: "comments.user", select: "-password" });

    if (posts.length === 0) {
      return res.status(200).json([]);
    }
    res.status(200).json(posts);
  } catch (error) {
    console.log("error in getAllPosts ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const getLikedPosts = async (req, res) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    const likedPosts = await Post.find({ _id: { $in: user.likedPosts } })
      .populate({
        path: "user",
        select: "-password",
      })
      .populate({
        path: "comments.user",
        select: "-password",
      });

    res.status(200).json(likedPosts);
  } catch (error) {
    console.log("error in getLikedPosts ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const getFollowingPosts = async (req, res) => {
  const userId = req.user._id;
  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    const following = user.following;

    const feedPosts = await Post.find({ user: { $in: following } })
      .sort({
        createdAt: -1,
      })
      .populate({
        path: "user",
        select: "-password",
      })
      .populate({
        path: "comments.user",
        select: "-password",
      });

    res.status(200).json(feedPosts);
  } catch (error) {
    console.log("error in getFollowingPosts ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};

export const getUserPosts = async (req, res) => {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(404).json({ error: "user not found" });
    }

    const posts = await Post.find({ user: user._id })
      .sort({ createdAt: -1 })
      .populate({ path: "user", select: "-password" })
      .populate({ path: "comments.user", select: "-password" });

    res.status(200).json(posts);
  } catch (error) {
    console.log("error in getFollowingPosts ", error.message);
    res.status(500).json({ error: "internal error" });
  }
};
