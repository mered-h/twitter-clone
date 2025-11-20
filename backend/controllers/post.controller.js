import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import { v2 as cloudinary } from "cloudinary";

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
      const uploadedResponse = await cloudinary.uploader.upload(image);
      image = uploadedResponse.secure_url;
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
