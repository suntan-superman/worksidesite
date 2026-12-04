import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AnalyticsConsent from "./Analytics";
import { CONSENT_STORAGE_KEY } from "../analytics";

describe("AnalyticsConsent", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.getElementById("workside-google-tag")?.remove();
  });

  test("starts with analytics denied and offers a persistent preference control", () => {
    render(<MemoryRouter initialEntries={["/"]}><AnalyticsConsent /></MemoryRouter>);
    expect(screen.getByRole("region", { name: "Analytics privacy choice" })).toBeTruthy();
    expect(document.getElementById("workside-google-tag")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reject analytics" }));
    expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY))).toEqual({ analytics: false, advertising: false });
    expect(screen.getByRole("button", { name: "Privacy choices" })).toBeTruthy();
  });

  test("allows analytics consent to be withdrawn", () => {
    render(<MemoryRouter initialEntries={["/"]}><AnalyticsConsent /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Allow analytics" }));
    expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY))).toEqual({ analytics: true, advertising: false });
    fireEvent.click(screen.getByRole("button", { name: "Privacy choices" }));
    const analyticsChoice = screen.getByRole("checkbox", { name: "Allow analytics" });
    expect(analyticsChoice.checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Reject optional tracking" }));
    expect(JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY))).toEqual({ analytics: false, advertising: false });
  });

  test("does not show consent controls or initialize on administration routes", () => {
    render(<MemoryRouter initialEntries={["/admin/content"]}><AnalyticsConsent /></MemoryRouter>);
    expect(screen.queryByRole("region", { name: "Analytics privacy choice" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Privacy choices" })).toBeNull();
    expect(document.getElementById("workside-google-tag")).toBeNull();
  });
});
