import { describe, it, expect, vi } from "vitest";

// Capture the redirect target instead of throwing Next's internal error.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

import ChildSetupRedirect from "@/app/setup/child/page";
import { redirect } from "next/navigation";

describe("route compatibility", () => {
  it("13. /setup/child redirects to /setup/learner", () => {
    expect(() => ChildSetupRedirect()).toThrow(/REDIRECT:\/setup\/learner/);
    expect(redirect).toHaveBeenCalledWith("/setup/learner");
  });
});
