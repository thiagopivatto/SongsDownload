import { describe, expect, it } from "vitest";
import { licenseAllowsDownload } from "@/modules/acquisition/license";

describe("acquisition licenses", () => {
  it("allows Creative Commons and public domain licenses", () => {
    expect(licenseAllowsDownload("https://creativecommons.org/licenses/by/4.0/")).toBe(true);
    expect(licenseAllowsDownload("https://creativecommons.org/publicdomain/zero/1.0/")).toBe(true);
  });

  it("rejects missing or restrictive licenses", () => {
    expect(licenseAllowsDownload(null)).toBe(false);
    expect(licenseAllowsDownload("https://example.com/all-rights-reserved")).toBe(false);
    expect(licenseAllowsDownload("https://creativecommons.org/licenses/by-nc-nd/4.0/")).toBe(false);
    expect(licenseAllowsDownload("https://creativecommons.org/licenses/by-nc/4.0/")).toBe(false);
  });
});
