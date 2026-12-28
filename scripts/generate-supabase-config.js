const fs = require("fs");
const path = require("path");

if (process.env.VERCEL !== "1") {
  console.log("Skipping Vercel Supabase config generation outside Vercel.");
  process.exit(0);
}

const url = String(process.env.SUPABASE_URL || "").trim();
const anonKey = String(process.env.SUPABASE_ANON_KEY || "").trim();

if (!url || !anonKey) {
  throw new Error("Set SUPABASE_URL and SUPABASE_ANON_KEY in Vercel Environment Variables.");
}

const config = {
  SUPABASE_URL: url,
  SUPABASE_ANON_KEY: anonKey,
  AUTO_PULL_ON_LOAD: false,
  AUTO_PUSH_PROCTOR: true,
};

const configPath = path.join(__dirname, "..", "js", "supabase-config.js");
const source = `window.CBT_SUPABASE_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
fs.writeFileSync(configPath, source, "utf8");
console.log("Generated public Supabase config for this Vercel deployment.");
