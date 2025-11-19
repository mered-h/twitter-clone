import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";

import {
  getUserProfile,
  followUnfollow,
} from "../controllers/user.controller.js";

const router = express.Router();

router.get("/profile/:username", protectRoute, getUserProfile);
router.post("/follow/:id", protectRoute, followUnfollow);

export default router;
