const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

/**
 * Load environment variables from backend/.env (independent of process.cwd)
 * and Render's Secret Files path (/etc/secrets/.env) when present, without
 * overriding variables already injected by the hosting platform.
 */
function loadEnv() {
  const candidates = [
    path.resolve(__dirname, "..", ".env"),
    "/etc/secrets/.env",
  ];

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }
}

module.exports = loadEnv;
