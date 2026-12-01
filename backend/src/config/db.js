const mongoose = require("mongoose");
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
/**
 * Connect to MongoDB.
 * NOTE: the claim flow uses multi-document transactions, which need a replica set
 * (MongoDB Atlas works out of the box; for local MongoDB start it as a replica set).
 */
const connectDB = async () => {
  const uri =
    process.env.MONGO_URI || "mongodb://localhost:27017/veloop-rewards";
  try {
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
