import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ContactWorkside from "./ContactWorkside";

const mockTrackEvent = jest.fn();

jest.mock("../analytics", () => ({
  isNewInquiryAccepted: (status, result) => status === 201 && result?.ok === true && result?.duplicate !== true,
  readContactAttribution: () => ({ utmSource: "", utmMedium: "", utmCampaign: "" }),
  trackEvent: (...args) => mockTrackEvent(...args),
}));

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Test Person" } });
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "person@example.test" } });
  fireEvent.change(screen.getByLabelText("Project type"), { target: { value: "web-application" } });
  fireEvent.change(screen.getByLabelText("What would you like to build or improve?"), { target: { value: "A test inquiry" } });
  fireEvent.click(screen.getByRole("button", { name: /Send project inquiry/ }));
}

describe("ContactWorkside analytics lead boundary", () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    global.fetch = jest.fn();
  });

  afterEach(() => jest.restoreAllMocks());

  test("tracks a newly accepted contact inquiry without form details", async () => {
    global.fetch.mockResolvedValue({ status: 201, ok: true, json: async () => ({ ok: true }) });
    render(<ContactWorkside />);
    fillAndSubmit();
    await screen.findByRole("status");
    await waitFor(() => expect(mockTrackEvent).toHaveBeenCalledWith("generate_lead", { form: "project_inquiry" }));
    expect(JSON.stringify(mockTrackEvent.mock.calls)).not.toContain("person@example.test");
    expect(JSON.stringify(mockTrackEvent.mock.calls)).not.toContain("Test Person");
  });

  test.each([
    [200, { ok: true, duplicate: true }],
    [202, { ok: true }],
    [500, { ok: false, error: "Unavailable" }],
  ])("does not count non-new or failed submissions (%s)", async (status, body) => {
    global.fetch.mockResolvedValue({ status, ok: status < 400, json: async () => body });
    render(<ContactWorkside />);
    fillAndSubmit();
    if (status < 400) await screen.findByRole("status");
    else await screen.findByRole("alert");
    expect(mockTrackEvent).not.toHaveBeenCalled();
  });
});
