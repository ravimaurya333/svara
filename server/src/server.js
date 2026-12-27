import dotenv from "dotenv";
import app from "./app.js";
import { connectDB } from "./config/db.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log("Connected to MongoDB Atlas");

    app.listen(PORT, () => {
      console.log(`SVARA API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start SVARA API:", error.message);
    process.exit(1);
  }
}

startServer();
