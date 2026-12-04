export const MEASUREMENT_ID = "G-DMKDYECFBL";
export const CONSENT_STORAGE_KEY = "workside-analytics-consent-v1";
const CONTACT_ATTRIBUTION_KEY = "workside-contact-attribution-v1";

const ADMIN_PATH = /^\/admin(?:\/|$)/i;
const PRIVATE_PATHS = new Set(["/registration"]);
const PRODUCT_DOMAINS = {
  anyryde: ["anyryde.com"],
  sageset: ["apps.apple.com"],
  "merxus-ai": ["merxus.ai"],
  radiusiq: ["radiusiq.ai"],
  "galageaux-arcade": ["apps.apple.com"],
  sellmykernhome: ["sellmykernhome.com"],
};

let initialized = false;
let lastPagePath = null;

export function isProductionAnalyticsDomain(hostname = window.location.hostname, protocol = window.location.protocol) {
  return protocol === "https:" && ["worksidesoftware.com", "www.worksidesoftware.com"].includes(String(hostname).toLowerCase());
}

export function isExcludedAnalyticsPath(pathname = window.location.pathname) {
  return ADMIN_PATH.test(pathname) || PRIVATE_PATHS.has(pathname);
}

export function readAnalyticsConsent() {
  try {
    const value = JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) || "null");
    return value && typeof value.analytics === "boolean" ? { analytics: value.analytics } : null;
  } catch {
    return null;
  }
}

export function saveAnalyticsConsent(analytics) {
  const consent = { analytics: Boolean(analytics), advertising: false };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Analytics can still follow this visit's in-memory choice if storage is unavailable.
  }
  return consent;
}

export function preserveContactAttributionAndCleanQuery() {
  const search = window.location.search;
  if (!search) return;
  const params = new URLSearchParams(search);
  const attribution = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign"].map((key) => [key, params.get(key) || ""]));
  try {
    window.sessionStorage.setItem(CONTACT_ATTRIBUTION_KEY, JSON.stringify(attribution));
  } catch {
    // The address bar is still cleaned; the contact form can fall back to its current query if storage is unavailable.
  }
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.hash}`);
}

export function readContactAttribution(search = window.location.search) {
  const current = new URLSearchParams(search);
  let stored = {};
  try {
    stored = JSON.parse(window.sessionStorage.getItem(CONTACT_ATTRIBUTION_KEY) || "{}");
  } catch {
    stored = {};
  }
  return {
    utmSource: current.get("utm_source") || stored.utm_source || "",
    utmMedium: current.get("utm_medium") || stored.utm_medium || "",
    utmCampaign: current.get("utm_campaign") || stored.utm_campaign || "",
  };
}

function publicPagePath(pathname) {
  if (typeof pathname !== "string" || isExcludedAnalyticsPath(pathname)) return null;
  const path = pathname.split(/[?#]/, 1)[0];
  return /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?\/?$/i.test(path) ? path : null;
}

export function initializeGoogleAnalytics() {
  if (!isProductionAnalyticsDomain() || isExcludedAnalyticsPath()) return false;
  window["ga-disable-" + MEASUREMENT_ID] = false;
  if (initialized && typeof window.gtag === "function") return true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  const currentPath = publicPagePath(window.location.pathname) || "/";
  window.gtag("config", MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: `${window.location.origin}${currentPath}`,
    page_referrer: safeReferrer(),
  });

  const scriptId = "workside-google-tag";
  if (!document.getElementById(scriptId)) {
    const script = document.createElement("script");
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.appendChild(script);
  }
  initialized = true;
  window["ga-disable-" + MEASUREMENT_ID] = false;
  return true;
}

export function disableGoogleAnalytics() {
  window["ga-disable-" + MEASUREMENT_ID] = true;
  const names = new Set(["_ga", "_gid", "_gat"]);
  document.cookie.split(";").forEach((cookie) => {
    const name = cookie.split("=", 1)[0].trim();
    if (name.startsWith("_ga_")) names.add(name);
  });
  names.forEach((name) => {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.worksidesoftware.com; SameSite=Lax`;
  });
}

export function trackPageView(pathname) {
  const pagePath = publicPagePath(pathname);
  if (!pagePath || pagePath === lastPagePath || !isProductionAnalyticsDomain() || window["ga-disable-" + MEASUREMENT_ID] || typeof window.gtag !== "function") return false;
  lastPagePath = pagePath;
  window.gtag("event", "page_view", {
    page_path: pagePath,
    page_location: `${window.location.origin}${pagePath}`,
    page_referrer: safeReferrer(),
  });
  return true;
}

function safeReferrer() {
  try {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    return referrer ? referrer.origin : "";
  } catch {
    return "";
  }
}

const EVENT_PARAMETERS = {
  contact_cta_click: ["page_path", "cta_placement"],
  generate_lead: ["form"],
  portfolio_view: ["project_slug"],
  product_link_click: ["project_slug", "destination_domain"],
};

export function trackEvent(eventName, parameters = {}) {
  const allowed = EVENT_PARAMETERS[eventName];
  if (!allowed || !isProductionAnalyticsDomain() || isExcludedAnalyticsPath() || window["ga-disable-" + MEASUREMENT_ID] || typeof window.gtag !== "function") return false;
  const safeParameters = {};
  allowed.forEach((key) => {
    const value = parameters[key];
    const validValue = key === "destination_domain" ? /^[a-z0-9.-]+$/i.test(value || "") : /^[a-z0-9/_-]+$/i.test(value || "");
    if (typeof value === "string" && value.length <= 100 && validValue) safeParameters[key] = value;
  });
  if (eventName === "generate_lead" && safeParameters.form !== "project_inquiry") return false;
  if (eventName === "portfolio_view" && !/^[a-z0-9-]{1,80}$/.test(safeParameters.project_slug || "")) return false;
  if (eventName === "product_link_click") {
    const domains = PRODUCT_DOMAINS[safeParameters.project_slug];
    if (!domains || !domains.includes(safeParameters.destination_domain)) return false;
  }
  if (eventName === "contact_cta_click") {
    const pagePath = publicPagePath(safeParameters.page_path);
    if (!pagePath || !["navigation", "homepage", "services", "portfolio", "content"].includes(safeParameters.cta_placement)) return false;
  }
  window.gtag("event", eventName, safeParameters);
  return true;
}

export function trackProductLink(projectSlug, href) {
  if (!/^[a-z0-9-]{1,80}$/.test(projectSlug || "")) return false;
  let url;
  try { url = new URL(href, window.location.origin); } catch { return false; }
  if (url.protocol !== "https:") return false;
  return trackEvent("product_link_click", { project_slug: projectSlug, destination_domain: url.hostname.toLowerCase() });
}

export function isNewInquiryAccepted(status, result) {
  return status === 201 && result?.ok === true && result?.duplicate !== true;
}
