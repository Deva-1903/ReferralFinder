import OpenAI from "openai";

/**
 * AI Provider abstraction.
 * Currently uses OpenAI, but can be swapped for other providers.
 */

let openaiInstance: OpenAI | null = null;

export function getAIClient(): OpenAI {
  if (!openaiInstance) {
    openaiInstance = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || "",
    });
  }
  return openaiInstance;
}

export interface AICompletionOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export async function aiComplete(opts: AICompletionOptions): Promise<string> {
  const client = getAIClient();
  const response = await client.chat.completions.create({
    model: opts.model ?? "gpt-4o-mini",
    temperature: opts.temperature ?? 0.3,
    max_tokens: opts.maxTokens ?? 2000,
    messages: [
      { role: "system", content: opts.systemPrompt },
      { role: "user", content: opts.userPrompt },
    ],
  });
  return response.choices[0]?.message?.content || "";
}

/**
 * Parse JSON from AI response (handles markdown code blocks).
 */
export function parseAIJSON<T>(text: string): T {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = jsonMatch ? jsonMatch[1]!.trim() : text.trim();
  return JSON.parse(raw) as T;
}
