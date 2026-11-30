const mongoose = require("mongoose");

let listenersAttached = false;

/**
 * Connect to MongoDB Atlas using MONGO_URI and attach lifecycle listeners once.
 */
async function connectDatabase() {
  const mongoUri = (process.env.MONGO_URI || "").trim();
  if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is required");
  }

  if (!listenersAttached) {
    mongoose.connection.on("connected", () => {
      console.log("MongoDB connected successfully");
    });

    mongoose.connection.on("error", (error) => {
      console.error("MongoDB connection error:", error.message);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected");
    });

    listenersAttached = true;
  }

  const hasDbInUri = /mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/.test(mongoUri);
  const isProd = process.env.NODE_ENV === "production";
  const connectOptions = {
    serverSelectionTimeoutMS: isProd ? 30000 : 5000,
    connectTimeoutMS: isProd ? 30000 : 10000,
    socketTimeoutMS: isProd ? 45000 : 20000,
    ...(hasDbInUri ? {} : { dbName: process.env.MONGO_DB_NAME || "idealasset_bharat" }),
  };

  await mongoose.connect(mongoUri, connectOptions);
}

async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
  }
}

module.exports = {
  connectDatabase,
  closeDatabase,
};
