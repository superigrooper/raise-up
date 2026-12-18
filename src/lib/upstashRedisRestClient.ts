export type UpstashRedisCommandPart = string | number;

export type UpstashRedisFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export class UpstashRedisError extends Error {
  readonly statusCode: number | null;

  constructor(message: string, statusCode: number | null = null) {
    super(message);
    this.name = "UpstashRedisError";
    this.statusCode = statusCode;
  }
}

export interface UpstashRedisRestClientOptions {
  url: string;
  token: string;
  fetcher?: UpstashRedisFetch;
  timeoutMs?: number;
}

/**
 * Minimal server-side Upstash REST client.
 *
 * The URL and bearer token are read by server code only. Commands are sent as
 * JSON arrays using Redis protocol order, which also supports EVAL scripts.
 */
export class UpstashRedisRestClient {
  private readonly url: string;
  private readonly token: string;
  private readonly fetcher: UpstashRedisFetch;
  private readonly timeoutMs: number;

  constructor(options: UpstashRedisRestClientOptions) {
    const normalizedToken = options.token.trim();
    if (!normalizedToken) {
      throw new UpstashRedisError("Upstash Redis token is not configured.");
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(options.url);
    } catch {
      throw new UpstashRedisError("Upstash Redis URL is invalid.");
    }

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      throw new UpstashRedisError(
        "Upstash Redis URL must be a clean HTTPS endpoint.",
      );
    }

    this.url = parsedUrl.toString().replace(/\/$/, "");
    this.token = normalizedToken;
    this.fetcher = options.fetcher ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 3_000;

    if (
      !Number.isSafeInteger(this.timeoutMs) ||
      this.timeoutMs < 250 ||
      this.timeoutMs > 15_000
    ) {
      throw new UpstashRedisError("Upstash Redis timeout is out of range.");
    }
  }

  static fromEnv(
    options: Omit<UpstashRedisRestClientOptions, "url" | "token"> = {},
  ): UpstashRedisRestClient {
    const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
    const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    const marketplaceUrl = process.env.KV_REST_API_URL?.trim();
    const marketplaceToken = process.env.KV_REST_API_TOKEN?.trim();

    const credentials =
      upstashUrl && upstashToken
        ? { url: upstashUrl, token: upstashToken }
        : marketplaceUrl && marketplaceToken
          ? { url: marketplaceUrl, token: marketplaceToken }
          : null;

    if (!credentials) {
      throw new UpstashRedisError(
        "Upstash Redis is not configured on the server.",
      );
    }

    return new UpstashRedisRestClient({ ...options, ...credentials });
  }

  async command<Result = unknown>(
    parts: readonly UpstashRedisCommandPart[],
  ): Promise<Result> {
    if (
      parts.length === 0 ||
      !parts.every((part) => {
        if (typeof part === "number") return Number.isFinite(part);
        return typeof part === "string";
      })
    ) {
      throw new UpstashRedisError("Redis command arguments are invalid.");
    }

    let response: Response;
    try {
      response = await this.fetcher(this.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(parts),
        cache: "no-store",
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new UpstashRedisError("Upstash Redis request failed.");
    }

    if (!response.ok) {
      throw new UpstashRedisError(
        "Upstash Redis returned an unsuccessful response.",
        response.status,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new UpstashRedisError("Upstash Redis response was not valid JSON.");
    }

    if (typeof payload !== "object" || payload === null) {
      throw new UpstashRedisError("Upstash Redis response shape is invalid.");
    }

    if ("error" in payload) {
      throw new UpstashRedisError("Upstash Redis rejected the command.");
    }

    if (!("result" in payload)) {
      throw new UpstashRedisError("Upstash Redis response shape is invalid.");
    }

    return payload.result as Result;
  }
}
