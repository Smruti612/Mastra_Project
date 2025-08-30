import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  console.log("Testing key:", process.env.OPENAI_API_KEY?.slice(0, 12));

  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  try {
    const res = await client.models.list();
    console.log("✅ Key works! Got models:", res.data.slice(0, 3).map(m => m.id));
  } catch (err: any) {
    console.error("❌ Key test failed:", err.message);
  }
}

main();
