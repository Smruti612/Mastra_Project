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

    // check current database + schema + search path
    const res = await client.query(`
      SELECT current_database() AS db,
             current_schema()   AS schema,
             current_user       AS user,
             current_setting('search_path') AS search_path;
    `);

    console.log("✅ Connected! Context:", res.rows[0]);
  } catch (err) {
    console.error("❌ Connection failed:", err);
  } finally {
    await client.end();
  }
}

main();