import {
  CONSENT_STORAGE_KEY,
  isExcludedAnalyticsPath,
  isNewInquiryAccepted,
  isProductionAnalyticsDomain,
  preserveContactAttributionAndCleanQuery,
  readContactAttribution,
  readAnalyticsConsent,
  saveAnalyticsConsent,
} from "./analytics";

describe("Workside analytics safeguards", () => {
  beforeEach(() => window.localStorage.clear());

  test("analytics remains off until a stored visitor choice allows it", () => {
    expect(readAnalyticsConsent()).toBeNull();
    expect(saveAnalyticsConsent(false)).toEqual({ analytics: false, advertising: false });
    expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY))).toEqual({ analytics: false, advertising: false });
    expect(readAnalyticsConsent()).toEqual({ analytics: false });
    expect(saveAnalyticsConsent(true)).toEqual({ analytics: true, advertising: false });
    expect(readAnalyticsConsent()).toEqual({ analytics: true });
  });

  test("production collection is limited to the approved HTTPS hostnames", () => {
    expect(isProductionAnalyticsDomain("worksidesoftware.com", "https:")).toBe(true);
    expect(isProductionAnalyticsDomain("www.worksidesoftware.com", "https:")).toBe(true);
    expect(isProductionAnalyticsDomain("localhost", "http:")).toBe(false);
    expect(isProductionAnalyticsDomain("preview.worksidesoftware.com", "https:")).toBe(false);
    expect(isProductionAnalyticsDomain("worksidesoftware.com", "http:")).toBe(false);
  });

  test("administration and registration paths are excluded", () => {
    expect(isExcludedAnalyticsPath("/admin/content")).toBe(true);
    expect(isExcludedAnalyticsPath("/admin/content/projects")).toBe(true);
    expect(isExcludedAnalyticsPath("/registration")).toBe(true);
    expect(isExcludedAnalyticsPath("/work/merxus-ai")).toBe(false);
  });

  test("only a newly accepted contact inquiry qualifies as a lead", () => {
    expect(isNewInquiryAccepted(201, { ok: true })).toBe(true);
    expect(isNewInquiryAccepted(200, { ok: true, duplicate: true })).toBe(false);
    expect(isNewInquiryAccepted(202, { ok: true })).toBe(false);
    expect(isNewInquiryAccepted(400, { ok: false })).toBe(false);
    expect(isNewInquiryAccepted(201, { ok: false })).toBe(false);
  });

  test("removes page query data for analytics while preserving contact UTM attribution locally", () => {
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/?utm_source=search-campaign&utm_medium=organic&email=private%40example.test");
    preserveContactAttributionAndCleanQuery();
    expect(window.location.search).toBe("");
    expect(readContactAttribution()).toEqual({ utmSource: "search-campaign", utmMedium: "organic", utmCampaign: "" });
    expect(window.sessionStorage.getItem("workside-contact-attribution-v1")).not.toContain("private@example.test");
  });
});
