import { describe, expect, it } from "vitest";
import {
  createTournamentTvCapabilityToken,
  createTournamentTvRateLimitBucketHash,
  createTournamentTvStreamId,
  hashTournamentTvCapabilityToken,
} from "@/lib/tournamentTvSecurity";

describe("tournament TV security helpers", () => {
  it("generates URL-safe stream IDs and 256-bit capability tokens", () => {
    const streamId = createTournamentTvStreamId();
    const ownerToken = createTournamentTvCapabilityToken();
    const viewerToken = createTournamentTvCapabilityToken();

    expect(streamId).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(ownerToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(viewerToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(viewerToken).not.toBe(ownerToken);
  });

  it("stores only a SHA-256 hash of a capability token", () => {
    const token = createTournamentTvCapabilityToken();
    const tokenHash = hashTournamentTvCapabilityToken(token);

    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenHash).not.toBe(token);
    expect(hashTournamentTvCapabilityToken(token)).toBe(tokenHash);
  });

  it("rejects malformed capability tokens", () => {
    expect(() => hashTournamentTvCapabilityToken("short")).toThrow(
      "Tournament TV capability token is invalid.",
    );
  });

  it("creates distinct opaque rate-limit buckets by scope and identity", () => {
    const createBucket = createTournamentTvRateLimitBucketHash(
      "create",
      "192.0.2.10",
    );
    const sameCreateBucket = createTournamentTvRateLimitBucketHash(
      "create",
      "192.0.2.10",
    );
    const claimBucket = createTournamentTvRateLimitBucketHash(
      "claim",
      "192.0.2.10",
    );
    const otherIpBucket = createTournamentTvRateLimitBucketHash(
      "create",
      "192.0.2.11",
    );

    expect(createBucket).toMatch(/^[a-f0-9]{64}$/);
    expect(createBucket).toBe(sameCreateBucket);
    expect(createBucket).not.toBe(claimBucket);
    expect(createBucket).not.toBe(otherIpBucket);
    expect(createBucket).not.toContain("192.0.2.10");
  });

  it("rejects empty or oversized rate-limit identities", () => {
    expect(() =>
      createTournamentTvRateLimitBucketHash("create", "   "),
    ).toThrow("Tournament TV rate-limit identity is invalid.");
    expect(() =>
      createTournamentTvRateLimitBucketHash("claim", "x".repeat(257)),
    ).toThrow("Tournament TV rate-limit identity is invalid.");
  });
});
