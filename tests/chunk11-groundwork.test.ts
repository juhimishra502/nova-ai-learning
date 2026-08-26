import { describe, it, expect } from "vitest";
import {
  getDataMode,
  isCloudMode,
  isCloudConfigured,
  assertCloudConfigured,
  DataModeConfigError,
  DEFAULT_DATA_MODE,
  type PublicEnv,
} from "@/lib/config/dataMode";
import { createRepository } from "@/lib/persistence";
import { LocalNovaRepository } from "@/lib/persistence/LocalNovaRepository";
import { SupabaseNovaRepository, CloudModeUnavailableError } from "@/lib/persistence/SupabaseNovaRepository";
import type { StorageLike } from "@/lib/data/storage";
import { initialAppState, STORAGE_KEY } from "@/lib/data/schema";

const CONFIGURED: PublicEnv = {
  NEXT_PUBLIC_NOVA_DATA_MODE: "supabase",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pk_local_example",
};

function memStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}
const throwingStorage: StorageLike = {
  getItem: () => null,
  setItem: () => {
    throw new Error("quota exceeded");
  },
  removeItem: () => {},
};

// ---- data mode ------------------------------------------------------------

describe("dataMode config", () => {
  it("defaults to local when unset or empty", () => {
    expect(getDataMode({})).toBe(DEFAULT_DATA_MODE);
    expect(getDataMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "" })).toBe("local");
    expect(getDataMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "  " })).toBe("local");
  });
  it("passes through the two valid modes", () => {
    expect(getDataMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "local" })).toBe("local");
    expect(getDataMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "supabase" })).toBe("supabase");
  });
  it("throws a clear error on an unknown mode (never guesses)", () => {
    expect(() => getDataMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "cloud" })).toThrow(DataModeConfigError);
  });
  it("isCloudMode reflects the configured mode", () => {
    expect(isCloudMode({ NEXT_PUBLIC_NOVA_DATA_MODE: "supabase" })).toBe(true);
    expect(isCloudMode({})).toBe(false);
  });
  it("isCloudConfigured requires both public Supabase vars", () => {
    expect(isCloudConfigured(CONFIGURED)).toBe(true);
    expect(isCloudConfigured({ NEXT_PUBLIC_SUPABASE_URL: "x" })).toBe(false);
    expect(isCloudConfigured({})).toBe(false);
  });
  it("assertCloudConfigured lists missing vars and never leaks secret values", () => {
    let msg = "";
    try {
      assertCloudConfigured({ NEXT_PUBLIC_NOVA_DATA_MODE: "supabase" });
    } catch (e) {
      msg = (e as Error).message;
    }
    expect(msg).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(msg).toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    // The key value is never echoed back.
    expect(msg).not.toContain("pk_local_example");
    // With both present, it does not throw.
    expect(() => assertCloudConfigured(CONFIGURED)).not.toThrow();
  });
});

// ---- repository selection -------------------------------------------------

describe("repository selection", () => {
  it("selects the local adapter in local mode", () => {
    const repo = createRepository({ env: {}, storage: memStorage() });
    expect(repo).toBeInstanceOf(LocalNovaRepository);
    expect(repo.kind).toBe("local");
  });
  it("selects the cloud adapter when supabase mode is configured", () => {
    const repo = createRepository({ env: CONFIGURED, storage: memStorage() });
    expect(repo).toBeInstanceOf(SupabaseNovaRepository);
    expect(repo.kind).toBe("supabase");
  });
  it("refuses to fall back to local when supabase mode is unconfigured", () => {
    expect(() =>
      createRepository({ env: { NEXT_PUBLIC_NOVA_DATA_MODE: "supabase" }, storage: memStorage() }),
    ).toThrow(DataModeConfigError);
  });
});

// ---- local adapter --------------------------------------------------------

describe("LocalNovaRepository", () => {
  it("returns a safe initial state when storage is empty", async () => {
    const repo = new LocalNovaRepository(memStorage());
    const state = await repo.load();
    expect(state.schemaVersion).toBe(initialAppState().schemaVersion);
    expect(state.learners).toEqual([]);
  });
  it("round-trips saved state", async () => {
    const storage = memStorage();
    const repo = new LocalNovaRepository(storage);
    const state = { ...initialAppState(), activeLearnerId: "abc" };
    const res = await repo.save(state);
    expect(res.ok).toBe(true);
    expect(storage.getItem(STORAGE_KEY)).toBeTruthy();
    const loaded = await repo.load();
    expect(loaded.activeLearnerId).toBe("abc");
  });
  it("reports a save failure instead of throwing or claiming success", async () => {
    const repo = new LocalNovaRepository(throwingStorage);
    const res = await repo.save(initialAppState());
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });
  it("clear removes persisted state", async () => {
    const storage = memStorage();
    const repo = new LocalNovaRepository(storage);
    await repo.save(initialAppState());
    await repo.clear();
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
});

// ---- cloud adapter placeholder -------------------------------------------

describe("SupabaseNovaRepository placeholder fails loudly", () => {
  it("load throws a clear cloud-unavailable error", async () => {
    await expect(new SupabaseNovaRepository().load()).rejects.toBeInstanceOf(CloudModeUnavailableError);
  });
  it("save never claims success and never falls back", async () => {
    const res = await new SupabaseNovaRepository().save(initialAppState());
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/not available in this build/i);
  });
  it("clear throws a clear cloud-unavailable error", async () => {
    await expect(new SupabaseNovaRepository().clear()).rejects.toBeInstanceOf(CloudModeUnavailableError);
  });
});
