import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// dotenv.config({path: path.resolve(process.cwd(), ".env")});
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { PgVector } from "@mastra/pg";

import OpenAI from "openai";
import { MDocument } from "@mastra/rag";

const DATA_DIR = path.resolve(__dirname, "../data/letters");
console.log("Absolute path to PDF directory:", DATA_DIR);
console.log("Directory exists:", fs.existsSync(DATA_DIR));
const INDEX_NAME = "berkshire_letters";

// async function extractTextFromPDF(filePath: string){
//     const buffer = fs.readFileSync(filePath);
//     const data = await pdfParse(buffer);
//     return data.text as string;
// }
async function extractTextFromPDF(filePath: string) {
  try {
    const absolutePath = path.resolve(filePath);
    console.log("Processing PDF at:", absolutePath);

    if (!fs.existsSync(absolutePath)) {
      throw new Error(`File not found: ${absolutePath}`);
    }

    const buffer = fs.readFileSync(absolutePath);
    console.log("Buffer size:", buffer.length);

    const data = await pdfParse(buffer);

    if (!data.text) {
      throw new Error("No text content extracted from PDF");
    }

    return data.text;
  } catch (error) {
    console.error(`Error parsing PDF ${filePath}:`, error);
    throw error;
  }
}

async function main() {
  if (!process.env.POSTGRES_CONNECTION_STRING) {
    console.error("POSTGRES_CONNECTION_STRING is not set in .env file");
    process.exit(1);
  }
  if (!process.env.OPENAI_API_KEY) {
    console.error("Missing OPENAI_API_KEY in env.file");
    process.exit(1);
  }

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.toLowerCase().endsWith(".pdf"));
  if (files.length === 0) {
    console.error("No PDF files found in data/letters", files);
    process.exit(1);
  }

  const chunkTexts: string[] = [];
  const chunkMetas: any[] = [];

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file);
    const buffer = fs.readFileSync(filePath);
    console.log("Parsing:", filePath, "buffer size:", buffer.length);
    const text = await extractTextFromPDF(filePath);

    const doc = MDocument.fromText(text, { source: file });

    const chunks = await doc.chunk({
      strategy: "recursive",
      maxSize: 1000,
      overlap: 200,
    });

    (chunks || []).forEach((chunk, idx) => {
      chunkTexts.push(chunk.text);
      chunkMetas.push({
        source: file,
        chunkIndex: idx,
        preview: chunk.text.slice(0, 200),
      });
    });
    console.log(` -> produced ${(chunks || []).length} chunks from ${file}`);
  }
  console.log("Total chunks to embed:", chunkTexts.length);

  //creating embeddings
  // const {embeddings} = await embedMany({
  //     model:"openai/text-embedding-3-small",
  //     values: chunkTexts,
  // });

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const embeddings: number[][] = [];
  for (let i = 0; i < chunkTexts.length; i += 100) {
    const batch = chunkTexts.slice(i, i + 100);
    const response = await openai.embeddings.create({
      input: batch,
      model: "text-embedding-3-small",
    });
    embeddings.push(
      ...response.data.map((item: { embedding: number[] }) => item.embedding)
    );
    console.log(
      `Processed ${embeddings.length}/${chunkTexts.length} embeddings`
    );
  }
  console.log("Got embeddings:", embeddings.length);

  //Init PgVector and create index if not exists
  const pg = new PgVector({
    connectionString: process.env.POSTGRES_CONNECTION_STRING!,
  });

  await pg.createIndex({
    indexName: INDEX_NAME,
    dimension: 1536,
  });

  await pg.upsert({
    indexName: INDEX_NAME,
    vectors: embeddings,
    metadata: chunkMetas,
  });

  console.log("Upsert complete to index:", INDEX_NAME);
  console.log("DONE Now,smruti");
}

main().catch((err) => {
  console.error("Error in ingestion:", err);
  process.exit(1);
});
