import { spawnSync } from "node:child_process";

const gitCheck = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});

if (gitCheck.status !== 0 || gitCheck.stdout.trim() !== "true") {
  process.exit(0);
}

const setup = spawnSync("git", ["config", "core.hooksPath", ".githooks"], {
  stdio: "inherit",
});

if (setup.status !== 0) {
  process.exit(setup.status ?? 1);
}

console.log("Git hooks enabled (.githooks).");
