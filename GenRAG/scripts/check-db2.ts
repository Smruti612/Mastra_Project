import pkg from "pg";
const { Client } = pkg;

const client = new Client({
  connectionString: process.env.POSTGRES_CONNECTION_STRING!,
});
await client.connect();

try {
  const res = await client.query("SELECT '[-1,1]'::vector as test;");
  console.log("Vector test query result:", res.rows);
} catch (err) {
  console.error("Vector type not available in DB:", err);
}
await client.end();
