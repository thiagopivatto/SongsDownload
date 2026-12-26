import { describe, expect, it } from "vitest";
import { fail, ok } from "@/lib/api";

describe("API envelope", () => {
  it("returns a success payload", () => {
    const response = ok({ status: "ok" }, "req_1");
    expect(response.success).toBe(true);
    expect(response.data).toEqual({ status: "ok" });
    expect(response.error).toBeNull();
    expect(response.meta.requestId).toBe("req_1");
  });

  it("returns a classified error payload", () => {
    const response = fail(
      {
        code: "AUTHENTICATION",
        message: "Sign in required",
        diagnosticId: "diag_1",
      },
      "req_2",
    );
    expect(response.success).toBe(false);
    expect(response.data).toBeNull();
    expect(response.error?.code).toBe("AUTHENTICATION");
  });
});
