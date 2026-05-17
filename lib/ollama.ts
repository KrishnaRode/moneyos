// Local Ollama integration. Falls back to mock when unavailable.

const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

export interface OllamaGenerateOptions {
  prompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  system?: string;
  stream?: boolean;
}

export async function isOllamaAvailable(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function ollamaListModels(): Promise<string[]> {
  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`);
    if (!res.ok) return [];
    const json = await res.json();
    return (json.models || []).map((m: any) => m.name);
  } catch {
    return [];
  }
}

export async function ollamaGenerate(opts: OllamaGenerateOptions): Promise<string> {
  const body = {
    model: opts.model || OLLAMA_MODEL,
    prompt: opts.prompt,
    system: opts.system,
    stream: false,
    options: {
      temperature: opts.temperature ?? 0.4,
      num_predict: opts.maxTokens ?? 800,
    },
  };
  const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error ${res.status}: ${text}`);
  }
  const json = await res.json();
  return (json.response || "").trim();
}

export async function* ollamaGenerateStream(opts: OllamaGenerateOptions): AsyncGenerator<string> {
  const body = {
    model: opts.model || OLLAMA_MODEL,
    prompt: opts.prompt,
    system: opts.system,
    stream: true,
    options: {
      temperature: opts.temperature ?? 0.4,
      num_predict: opts.maxTokens ?? 800,
    },
  };
  const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.body) throw new Error("Ollama stream missing body");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.response) yield obj.response;
      } catch {
        /* ignore non-JSON */
      }
    }
  }
}

export { OLLAMA_HOST, OLLAMA_MODEL };
