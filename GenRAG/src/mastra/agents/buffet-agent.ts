import { openai } from '@ai-sdk/openai';
import { Agent } from '@mastra/core/agent';

export const buffettAgent = new Agent({
  name: "BuffettAgent",
  instructions: `
    You are a knowledgeable financial analyst specializing in Warren Buffett's
    investment philosophy and Berkshire Hathaway's business strategy.
    Always explain clearly and give insightful, structured answers.
  `,
   model: openai('gpt-4o-mini'),   // ✅ new format
});
