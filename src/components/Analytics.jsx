import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  disableGoogleAnalytics,
  initializeGoogleAnalytics,
  isExcludedAnalyticsPath,
  preserveContactAttributionAndCleanQuery,
  readAnalyticsConsent,
  saveAnalyticsConsent,
  trackEvent,
  trackPageView,
} from "../analytics";

function placementFor(anchor) {
  if (anchor.closest(".main-nav, .desktop-nav, .site-header")) return "navigation";
  if (anchor.closest(".services-cta")) return "services";
  if (anchor.closest(".project-next, .project-public-links")) return "portfolio";
  if (anchor.closest(".home-cta")) return "homepage";
  return "content";
}

export function AnalyticsRuntime({ analyticsConsent }) {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (!analyticsConsent || isExcludedAnalyticsPath()) return undefined;
    preserveContactAttributionAndCleanQuery();
    if (!initializeGoogleAnalytics()) return undefined;
    trackPageView(pathname);

    const onClick = (event) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      let destination;
      try { destination = new URL(anchor.href, window.location.origin); } catch { return; }
      if (destination.origin === window.location.origin && destination.pathname.replace(/\/$/, "") === "/contact") {
        trackEvent("contact_cta_click", {
          page_path: pathname,
          cta_placement: placementFor(anchor),
        });
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [analyticsConsent, pathname, search]);

  return null;
}

export default function AnalyticsConsent() {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(readAnalyticsConsent);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState(Boolean(readAnalyticsConsent()?.analytics));

  useEffect(() => {
    if (isExcludedAnalyticsPath(pathname) || !consent?.analytics) disableGoogleAnalytics();
  }, [consent, pathname]);

  if (isExcludedAnalyticsPath(pathname)) return null;

  const choose = (analytics) => {
    const next = saveAnalyticsConsent(analytics);
    setConsent(next);
    setPreferencesOpen(false);
  };

  const openPreferences = () => {
    setDraftAnalytics(Boolean(consent?.analytics));
    setPreferencesOpen(true);
  };

  return <>
    {consent === null && !preferencesOpen && <section className="analytics-consent" aria-label="Analytics privacy choice">
      <div><strong>Your privacy choices</strong><p>Optional analytics stay off unless you allow them. Advertising tracking is not enabled.</p></div>
      <div className="analytics-consent-actions">
        <button type="button" onClick={() => choose(false)}>Reject analytics</button>
        <button type="button" className="analytics-consent-primary" onClick={() => choose(true)}>Allow analytics</button>
      </div>
      <button type="button" className="analytics-consent-manage" onClick={openPreferences}>Privacy choices</button>
    </section>}
    {(consent !== null || preferencesOpen) && <button type="button" className="analytics-privacy-link" onClick={openPreferences}>Privacy choices</button>}
    {preferencesOpen && <div className="analytics-preferences-backdrop">
      <section className="analytics-preferences" role="dialog" aria-modal="true" aria-labelledby="analytics-preferences-title">
        <h2 id="analytics-preferences-title">Privacy choices</h2>
        <p>Choose whether this site may use Google Analytics to understand public website visits. Advertising measurement is not enabled.</p>
        <label><input type="checkbox" checked={draftAnalytics} onChange={(event) => setDraftAnalytics(event.target.checked)} /> Allow analytics</label>
        <div className="analytics-consent-actions">
          <button type="button" onClick={() => choose(false)}>Reject optional tracking</button>
          <button type="button" className="analytics-consent-primary" onClick={() => choose(draftAnalytics)}>Save choices</button>
        </div>
        <button type="button" className="analytics-preferences-close" onClick={() => { setPreferencesOpen(false); setDraftAnalytics(Boolean(consent?.analytics)); }}>Close</button>
      </section>
    </div>}
    <AnalyticsRuntime analyticsConsent={Boolean(consent?.analytics)} />
  </>;
}
