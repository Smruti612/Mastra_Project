import { Client } from "pg";
import dotenv from "dotenv";

// since .env is inside GenRAG/
dotenv.config({ path: "./.env" });

async function main() {
  console.log("ENV connection string:", process.env.POSTGRES_CONNECTION_STRING); // debug

  const client = new Client({
    connectionString: process.env.POSTGRES_CONNECTION_STRING,
  });

  try {
    await client.connect();
    const res = await client.query("SELECT 1;");
    console.log("✅ Connected! Result:", res.rows);
  } catch (err) {
    console.error("❌ Connection failed:", err);
  } finally {
    await client.end();
  }
}

main();




