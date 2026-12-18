import { afterEach, describe, expect, it, vi } from "vitest";
import {
  UpstashRedisError,
  type UpstashRedisFetch,
  UpstashRedisRestClient,
} from "@/lib/upstashRedisRestClient";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

async function expectFromEnvToUse(expectedUrl: string, expectedToken: string) {
  const fetcher: UpstashRedisFetch = vi.fn(async () =>
    Response.json({ result: "PONG" }),
  );
  const client = UpstashRedisRestClient.fromEnv({ fetcher });

  await expect(client.command(["PING"])).resolves.toBe("PONG");

  const [url, init] = vi.mocked(fetcher).mock.calls[0];
  expect(url).toBe(expectedUrl);
  expect(init?.headers).toMatchObject({
    Authorization: `Bearer ${expectedToken}`,
  });
}

describe("UpstashRedisRestClient", () => {
  it("sends Redis commands as an authenticated JSON POST", async () => {
    const fetcher: UpstashRedisFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ result: "OK" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    const client = new UpstashRedisRestClient({
      url: "https://example.upstash.io/",
      token: "server-secret-token",
      fetcher,
    });

    await expect(
      client.command(["SET", "tv:key", "value", "EX", 900]),
    ).resolves.toBe("OK");

    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = vi.mocked(fetcher).mock.calls[0];
    expect(url).toBe("https://example.upstash.io");
    expect(init).toMatchObject({
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: "Bearer server-secret-token",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(["SET", "tv:key", "value", "EX", 900]),
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns null Redis values without treating them as errors", async () => {
    const fetcher: UpstashRedisFetch = vi.fn(async () =>
      Response.json({ result: null }),
    );
    const client = new UpstashRedisRestClient({
      url: "https://example.upstash.io",
      token: "server-secret-token",
      fetcher,
    });

    await expect(client.command(["GET", "missing"])).resolves.toBeNull();
  });

  it("rejects non-HTTPS URLs and URLs containing credentials or query values", () => {
    const options = { token: "server-secret-token" };

    expect(
      () =>
        new UpstashRedisRestClient({
          ...options,
          url: "http://example.upstash.io",
        }),
    ).toThrow(UpstashRedisError);
    expect(
      () =>
        new UpstashRedisRestClient({
          ...options,
          url: "https://user:pass@example.upstash.io",
        }),
    ).toThrow(UpstashRedisError);
    expect(
      () =>
        new UpstashRedisRestClient({
          ...options,
          url: "https://example.upstash.io?token=secret",
        }),
    ).toThrow(UpstashRedisError);
  });

  it("does not expose the Redis token or raw Redis error in thrown messages", async () => {
    const fetcher: UpstashRedisFetch = vi.fn(async () =>
      Response.json(
        { error: "ERR secret-token must never be shown" },
        { status: 200 },
      ),
    );
    const client = new UpstashRedisRestClient({
      url: "https://example.upstash.io",
      token: "secret-token",
      fetcher,
    });

    let thrown: unknown;
    try {
      await client.command(["GET", "tv:key"]);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(UpstashRedisError);
    expect((thrown as Error).message).not.toContain("secret-token");
    expect((thrown as Error).message).not.toContain("ERR");
  });

  it("does not send requests when the command arguments are invalid", async () => {
    const fetcher = vi.fn<UpstashRedisFetch>(async () =>
      Response.json({ result: "OK" }),
    );
    const client = new UpstashRedisRestClient({
      url: "https://example.upstash.io",
      token: "server-secret-token",
      fetcher,
    });

    await expect(client.command([])).rejects.toThrow(UpstashRedisError);
    await expect(client.command(["SET", "key", Number.NaN])).rejects.toThrow(
      UpstashRedisError,
    );
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("prefers the explicit UPSTASH credentials when both pairs are configured", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://primary.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "primary-token");
    vi.stubEnv("KV_REST_API_URL", "https://marketplace.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "marketplace-token");

    await expectFromEnvToUse(
      "https://primary.upstash.io",
      "primary-token",
    );
  });

  it("uses the Vercel Marketplace KV credentials when UPSTASH credentials are absent", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("KV_REST_API_URL", "https://marketplace.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "marketplace-token");

    await expectFromEnvToUse(
      "https://marketplace.upstash.io",
      "marketplace-token",
    );
  });

  it("does not mix a partial UPSTASH pair with Marketplace credentials", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://partial.upstash.io");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("KV_REST_API_URL", "https://marketplace.upstash.io");
    vi.stubEnv("KV_REST_API_TOKEN", "marketplace-token");

    await expectFromEnvToUse(
      "https://marketplace.upstash.io",
      "marketplace-token",
    );
  });

  it("does not reveal a configured token when both credential pairs are missing", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    vi.stubEnv("KV_REST_API_URL", "");
    vi.stubEnv("KV_REST_API_TOKEN", "");

    expect(() => UpstashRedisRestClient.fromEnv()).toThrow(
      "Upstash Redis is not configured on the server.",
    );
  });
});
