import { describe, expect, test } from "bun:test";
import { wfRunDir, wfTmpBase, wfUserId, wfWatchDir } from "./tmp.ts";

describe("tmp portable", () => {
  test("wfTmpBase uses tmpdir on linux", () => {
    const base = wfTmpBase();
    expect(base).toContain("wf");
  });
  test("wfUserId returns non-empty", () => {
    expect(wfUserId().length).toBeGreaterThan(0);
  });
  test("wfRunDir is isolated per user and name", () => {
    const a = wfRunDir("projA");
    const b = wfRunDir("projB");
    expect(a).not.toEqual(b);
    expect(a).toContain("projA");
    expect(a).toContain(wfUserId());
  });
  test("wfWatchDir distinct from run", () => {
    expect(wfWatchDir("x")).not.toEqual(wfRunDir("x"));
  });
});
