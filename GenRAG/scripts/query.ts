import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PgVector } from "@mastra/pg";
import OpenAI from 'openai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function main() {
    const INDEX_NAME = "berkshire_letters";
    
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY!,
    });

    const pg = new PgVector({
        connectionString: process.env.POSTGRES_CONNECTION_STRING!,
    });

    const query = "What is Warren Buffett's investment philosophy?";
    
    // Use OpenAI SDK directly for embeddings
    const response = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: query,
    });

    const embedding = response.data[0].embedding;

    const results = await pg.query({
        indexName: INDEX_NAME,
        queryVector: embedding,
        topK: 5,
    });

    console.log("Top 5 results from PGVector:");
    results.forEach((res, idx) => {
        console.log(`\n[${idx + 1}] score=${res.score}`);
        console.log("source:", res.metadata?.source, "chunkIndex:", res.metadata?.chunkIndex);
        console.log("preview:", res.metadata?.preview);
    });
}

main().catch(console.error);