// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import React from "react";
import { buildCsp, securityHeaders, REQUIRED_CSP_DIRECTIVES, REQUIRED_HEADERS } from "@/lib/security/headers";
import { detectPii } from "@/lib/security/piiWarn";
import { buildBackup, parseBackup, restoreWithRollback, deleteAllNovaData, novaStorageKeys } from "@/lib/backup/backup";
import { buildLearnerExport } from "@/lib/parent/export";
import { toPilotCsv, buildPilotExport } from "@/lib/pilot/pilotExport";
import { buildLearnerFeedback } from "@/lib/pilot/feedback";
import { appReducer } from "@/lib/data/reducer";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";
import { createLearnerProfile } from "@/lib/data/factories";
import type { AppState, ParentProfile } from "@/lib/data/types";

const parent: ParentProfile = { id: "p1", displayName: "Parent", learnerIds: ["a", "b"], pinHash: "PINHASH-XYZ", pinSalt: "PINSALT-XYZ", createdAt: "t", updatedAt: "t" };
function twoLearnerState(): AppState {
  return {
    ...initialAppState(),
    parents: [parent],
    learners: [
      createLearnerProfile({ id: "a", displayName: "Ada", age: 13, schoolClass: "Y8", parentId: "p1" }),
      createLearnerProfile({ id: "b", displayName: "Bo", age: 16, schoolClass: "Y11", parentId: "p1" }),
    ],
    activeLearnerId: "a",
  };
}

function fakeStorage(seed: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(seed));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  } as unknown as Storage;
}

describe("security: safe rendering", () => {
  it("script-like learner text renders as text and executes nothing", () => {
    const evil = "<script>window.__x=1</script><img src=x onerror=alert(1)>";
    const { container } = render(React.createElement("div", null, evil));
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<script>");
    expect((window as unknown as Record<string, unknown>).__x).toBeUndefined();
  });
});

describe("security: CSP + headers", () => {
  it("production CSP has all required directives and no unsafe-eval", () => {
    const csp = buildCsp(false);
    for (const d of REQUIRED_CSP_DIRECTIVES) expect(csp).toContain(d);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain("unsafe-eval");
  });
  it("dev CSP allows unsafe-eval (only for the dev server)", () => {
    expect(buildCsp(true)).toContain("unsafe-eval");
  });
  it("required security headers are present", () => {
    const keys = securityHeaders(false).map((h) => h.key);
    for (const h of REQUIRED_HEADERS) expect(keys).toContain(h);
    expect(securityHeaders(false).find((h) => h.key === "Permissions-Policy")!.value).toContain("camera=()");
  });
});

describe("security: exports exclude secrets", () => {
  it("learner JSON export excludes the Parent PIN", () => {
    const s = twoLearnerState();
    const exp = buildLearnerExport(s, parent, s.learners[0])!;
    const blob = JSON.stringify(exp);
    expect(blob).not.toContain("PINHASH-XYZ");
    expect(blob).not.toContain("PINSALT-XYZ");
  });
  it("backup strips the Parent PIN", () => {
    const s = twoLearnerState();
    const backup = buildBackup(s);
    const blob = JSON.stringify(backup);
    expect(blob).not.toContain("PINHASH-XYZ");
    expect(blob).not.toContain("PINSALT-XYZ");
    expect(backup.state.parents[0]).not.toHaveProperty("pinHash");
  });
  it("cross-profile export isolation", () => {
    const s = twoLearnerState();
    const exp = buildLearnerExport(s, parent, s.learners[0])!;
    expect(JSON.stringify(exp)).not.toContain("Bo");
  });
  it("CSV neutralizes formula injection", () => {
    const s = twoLearnerState();
    s.pilotFeedback = [
      buildLearnerFeedback({ learnerId: "a", missionId: "frostclaw", creationId: "c0", presentationBand: "discovery", supportLevel: "standard", response: { enjoyment: 4, clearInstructions: 4, feltLikeMine: 4, helpAmount: "about-right", thinkingEffort: "about-right", wouldContinue: "yes", comment: "=cmd()" } })!,
    ];
    s.artifacts = [{ id: "c0", learnerId: "a", missionId: "frostclaw", title: "T", createdAt: "t", frostclaw: {} } as unknown as AppState["artifacts"][number]];
    const csv = toPilotCsv(buildPilotExport(s, parent, { includeComments: true }));
    expect(csv).toContain("'=cmd()");
    expect(csv).not.toMatch(/,=cmd/);
  });
});

describe("security: full deletion", () => {
  it("removes every Nova key and preserves unrelated keys", () => {
    const storage = fakeStorage({ [STORAGE_KEY]: "{}", "nova.parent.session.v1": "{}", "nova.other": "x", "unrelated.site": "keep" });
    const removed = deleteAllNovaData(storage);
    expect(removed).toContain(STORAGE_KEY);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(storage.getItem("nova.other")).toBeNull();
    expect(storage.getItem("unrelated.site")).toBe("keep");
  });
  it("novaStorageKeys only lists nova.* keys", () => {
    const storage = fakeStorage({ "nova.a": "1", "other": "2" });
    expect(novaStorageKeys(storage).every((k) => k.startsWith("nova."))).toBe(true);
  });
});

describe("security: backup import safety", () => {
  const good = () => JSON.stringify(buildBackup(twoLearnerState()));
  it("accepts a valid current backup", () => {
    expect(parseBackup(good()).ok).toBe(true);
  });
  it("rejects non-JSON", () => {
    expect(parseBackup("not json").ok).toBe(false);
  });
  it("rejects prototype-pollution keys", () => {
    const evil = '{"backupVersion":1,"state":{"__proto__":{"x":1}}}';
    const r = parseBackup(evil);
    expect(r.ok).toBe(false);
  });
  it("rejects an unknown future backup version", () => {
    const future = JSON.stringify({ ...JSON.parse(good()), backupVersion: 999 });
    expect(parseBackup(future).ok).toBe(false);
  });
  it("rejects an oversized file", () => {
    expect(parseBackup("x".repeat(6 * 1024 * 1024)).ok).toBe(false);
  });
  it("restore rolls back to the current state on an invalid backup", () => {
    const current = twoLearnerState();
    const r = restoreWithRollback(current, "garbage");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.rolledBack).toBe(true);
      expect(r.state).toBe(current);
    }
  });
  it("restore applies a valid backup", () => {
    const current = initialAppState();
    const r = restoreWithRollback(current, good());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state.learners.length).toBe(2);
  });
});

describe("security: PII detection is on-device and conservative", () => {
  it("flags email, phone, and secret patterns", () => {
    expect(detectPii("write me at sam@example.com")).toContain("email");
    expect(detectPii("call 0712 345 6789 later")).toContain("phone");
    expect(detectPii("password: hunter2xy")).toContain("secret");
  });
  it("does not flag ordinary creative writing", () => {
    for (const ok of [
      "My creature has 3 spikes and glows at night.",
      "In the year 2026 the frostpaw traveled far.",
      "I tested it and changed the color to warm-glow.",
      "The market opens at 8 and closes at 9.",
    ]) {
      expect(detectPii(ok)).toEqual([]);
    }
  });
});

describe("security: reducer isolation still holds", () => {
  it("deleting one learner leaves the other intact", () => {
    const s = appReducer(twoLearnerState(), { type: "DELETE_LEARNER", learnerId: "a" });
    expect(s.learners.map((l) => l.id)).toEqual(["b"]);
  });
});
