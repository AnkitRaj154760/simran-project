export interface ServerlessReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ServerlessRes {
  status(code: number): ServerlessRes;
  json(payload: unknown): void;
  setHeader(name: string, value: string): void;
  end(): void;
}

export function extractApiKeyHeader(req: ServerlessReq): string | undefined {
  const raw = req.headers['x-gemini-api-key'];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}
