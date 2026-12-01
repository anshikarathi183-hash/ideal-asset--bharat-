const mongoose = require("mongoose");

let listenersAttached = false;

/**
 * Resolve MongoDB connection string from supported environment variable names
 * and strip accidental prefixes, whitespace, or wrapping quotes.
 */
function resolveMongoUri() {
  const raw =
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    process.env.MONGO_URL ||
    process.env.DATABASE_URL ||
    "";

  return raw
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .replace(/^(?:MONGO_URI|MONGODB_URI|MONGO_URL|DATABASE_URL)\s*=\s*/i, "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

/**
 * Connect to MongoDB Atlas using MONGO_URI and attach lifecycle listeners once.
 */
async function connectDatabase() {
  const mongoUri = resolveMongoUri();
  if (!mongoUri) {
    throw new Error(
      "MONGO_URI environment variable is required. Set MONGO_URI in Render Dashboard -> Environment -> Environment Variables (or in backend/.env locally)."
    );
  }

  if (/\/\/[^@]*<[^>]+>[^@]*@/.test(mongoUri)) {
    throw new Error(
      "MONGO_URI still contains a placeholder like <password> or <db_password>. Replace it with your actual MongoDB Atlas database user password."
    );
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

  try {
    await mongoose.connect(mongoUri, connectOptions);
  } catch (error) {
    if (/bad auth|authentication failed/i.test(error.message || "")) {
      error.message =
        "bad auth : authentication failed — MongoDB Atlas rejected the username or password in MONGO_URI. Verify the Render Environment variable value matches your working Atlas user/password (URL-encode special characters like @ : / ? # % if present) and has no quotes or extra spaces.";
    }
    throw error;
  }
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
