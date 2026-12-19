// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { StrictMode, createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TournamentTvViewer from "@/components/TournamentTvViewer";

const STREAM_ID = "S".repeat(32);
const VIEWER_TOKEN = "V".repeat(43);
const STREAM_PATH = `/api/tournament-tv/streams/${STREAM_ID}`;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createViewerResponse() {
  const now = Date.now();
  return {
    snapshot: {
      schemaVersion: 1,
      capturedAt: now,
      tournament: { name: "First connection", status: "running" },
      timer: { isPaused: true, remainingSecondsAtCapture: 60 },
      currentLevel: null,
      nextLevel: null,
      participants: [],
      stats: {
        activePlayers: 0,
        registeredPlayers: 0,
        averageStack: null,
        averageStackInBigBlinds: null,
      },
      revision: 1,
      publishedAt: now,
      serverDeadlineAt: null,
    },
    serverNow: now,
    lastHeartbeatAt: now,
    connectionStatus: "online" as const,
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(window.history.state, "", "/");
});

describe("TournamentTvViewer initial connection", () => {
  it("keeps the viewer token until the claim succeeds under React Strict Mode", async () => {
    window.history.replaceState(
      window.history.state,
      "",
      `/tournaments/tv?id=${STREAM_ID}#${VIEWER_TOKEN}`,
    );

    let resolveClaim!: (response: Response) => void;
    const claimResponse = new Promise<Response>((resolve) => {
      resolveClaim = resolve;
    });
    let claimRequests = 0;
    let snapshotRequests = 0;
    let viewerClaimed = false;

    const fetchMock = vi.fn(
      async (input: RequestInfo | URL): Promise<Response> => {
        const url = String(input);

        if (url === `${STREAM_PATH}/claim`) {
          claimRequests += 1;
          const response = await claimResponse;
          viewerClaimed = response.ok;
          return response;
        }

        if (url === STREAM_PATH) {
          snapshotRequests += 1;
          if (!viewerClaimed) {
            return jsonResponse({ error: "unauthorized" }, 401);
          }
          return jsonResponse(createViewerResponse());
        }

        throw new Error(`Unexpected request: ${url}`);
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      createElement(
        StrictMode,
        null,
        createElement(TournamentTvViewer, { streamId: STREAM_ID }),
      ),
    );

    await waitFor(() => expect(claimRequests).toBe(2));
    expect(snapshotRequests).toBe(0);
    expect(window.location.hash).toBe(`#${VIEWER_TOKEN}`);

    resolveClaim(jsonResponse({ status: "claimed" }));

    const tournamentName = await screen.findByTestId(
      "tournament-tv-name",
    );
    expect(tournamentName.textContent).toBe("First connection");
    expect(window.location.hash).toBe("");
    expect(snapshotRequests).toBe(1);
  });
});
