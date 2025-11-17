import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectMongoDB } from "./config/connectMongoDB.js";

dotenv.config();
const app = express();
app.use(cors());

app.get("/", (req, res) => {
  res.json({
    message: "Hello from  backend",
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`server started at http://localhost:${PORT}`);
  connectMongoDB();
});
