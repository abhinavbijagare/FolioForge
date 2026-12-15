import "server-only";
import { z, type ZodType } from "zod";
import { getEnv } from "@/lib/env";

export interface JsonRequest<T> {
  system: string;
  user: string;
  schemaName: string;
  schema: ZodType<T>;
  temperature?: number;
}

/** Provider abstraction: add Anthropic, Gemini, etc. by implementing this interface. */
export interface AiProvider {
  readonly name: string;
  generateJson<T>(request: JsonRequest<T>): Promise<T>;
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    public kind: "auth" | "rate_limit" | "network" | "invalid_output" | "unknown",
  ) {
    super(message);
  }
}

class OpenAiProvider implements AiProvider {
  readonly name = "openai";
  constructor(
    private apiKey: string,
    private model: string,
  ) {}

  async generateJson<T>({ system, user, schemaName, schema, temperature = 0.3 }: JsonRequest<T>): Promise<T> {
    const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
    delete jsonSchema.$schema;

    let res: Response;
    try {
      res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model,
          temperature,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          response_format: { type: "json_schema", json_schema: { name: schemaName, strict: true, schema: jsonSchema } },
        }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      throw new AiProviderError("Could not reach the AI provider.", "network");
    }
    if (res.status === 401) throw new AiProviderError("The AI provider rejected the configured API key.", "auth");
    if (res.status === 429) throw new AiProviderError("The AI provider rate limit or quota was reached.", "rate_limit");
    if (!res.ok) throw new AiProviderError(`The AI provider returned an error (${res.status}).`, "unknown");

    const payload = (await res.json()) as { choices?: Array<{ message?: { content?: string | null; refusal?: string | null } }> };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) throw new AiProviderError("The AI provider returned an empty response.", "invalid_output");
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new AiProviderError("The AI provider returned malformed JSON.", "invalid_output");
    }
    const result = schema.safeParse(parsed);
    if (!result.success) throw new AiProviderError("The AI output did not match the required schema.", "invalid_output");
    return result.data;
  }
}

/** Returns the configured provider, or null when no API key is set (callers must fall back and say so). */
export function getAiProvider(): AiProvider | null {
  const env = getEnv();
  return env.OPENAI_API_KEY ? new OpenAiProvider(env.OPENAI_API_KEY, env.OPENAI_MODEL) : null;
}
