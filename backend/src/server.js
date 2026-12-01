require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { ensureDefaults } = require("./services/bootstrap.service");

const PORT = process.env.PORT || 5000;

// Connect to DB first, make sure streak config/rewards exist, then start the server
connectDB()
  .then(ensureDefaults)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  });
