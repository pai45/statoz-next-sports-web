import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fixStaticPrefetch } from "../../scripts/fix-static-prefetch.mjs";

test("player export keeps one copy of each Windows segment at the browser URL", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "statoz-player-export-"));
  try {
    for (const route of ["players/cricket/253802", "leagues/ipl/players/253802"]) {
      const source = path.join(root, route, "__next.group", "players", "$d$playerId", "__PAGE__.txt");
      const target = path.join(root, route, "__next.group.players.$d$playerId.__PAGE__.txt");
      await fs.mkdir(path.dirname(source), { recursive: true });
      await fs.writeFile(source, "profile");
      assert.equal(await fixStaticPrefetch(root), 1);
      assert.equal(await fs.readFile(target, "utf8"), "profile");
      await assert.rejects(fs.stat(source), { code: "ENOENT" });
      assert.equal(await fixStaticPrefetch(root), 0);
    }
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

