"use client";

import { useSyncExternalStore } from "react";
import {
  type ConsentChoice,
  type ConsentState,
  analyticsCookieExpiries,
  consentUpdate,
  isAnalyticsCookie,
  parseConsent,
  serializeConsent,
} from "@/lib/consent";

type ConsentSnapshot = ConsentState | "pending";

const listeners = new Set<() => void>();

let channel: BroadcastChannel | undefined;
let lastChoice: ConsentState | undefined;

function syncChoice() {
  const choice = parseConsent(document.cookie);
  if (choice !== lastChoice) applyChoice(choice);
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener("focus", syncChoice);
    window.addEventListener("pageshow", syncChoice);
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("cmssy-consent");
      channel.addEventListener("message", syncChoice);
    }
    // A choice can change between the inline script and hydration, or
    // while no component is subscribed. Apply it before caching it.
    applyChoice(parseConsent(document.cookie));
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("focus", syncChoice);
      window.removeEventListener("pageshow", syncChoice);
      channel?.close();
      channel = undefined;
    }
  };
}

function readConsent(): ConsentSnapshot {
  return parseConsent(document.cookie);
}

function pendingConsent(): ConsentSnapshot {
  return "pending";
}

declare global {
  interface Window {
    gtag?: (...command: [string, string, Record<string, string>]) => void;
  }
}

export function useConsent(): ConsentSnapshot {
  return useSyncExternalStore(subscribe, readConsent, pendingConsent);
}

function clearAnalyticsStorage() {
  try {
    for (const key of Object.keys(localStorage).filter(isAnalyticsCookie)) {
      localStorage.removeItem(key);
    }
  } catch {
    return;
  }
}

export function setConsent(choice: ConsentChoice) {
  document.cookie = serializeConsent(choice, location.protocol === "https:");
  applyChoice(parseConsent(document.cookie));
  channel?.postMessage("changed");
}

function applyChoice(choice: ConsentState) {
  lastChoice = choice;
  // Unmounting the React component does not unload the Google tag.
  const measurement = process.env.NEXT_PUBLIC_GA_ID?.trim();
  if (measurement) {
    Reflect.set(window, `ga-disable-${measurement}`, choice !== "granted");
  }
  if (choice !== "granted") {
    for (const expiry of analyticsCookieExpiries(
      document.cookie,
      location.hostname,
    )) {
      document.cookie = expiry;
    }
    clearAnalyticsStorage();
  }
  window.gtag?.("consent", "update", consentUpdate(choice));
  for (const listener of listeners) listener();
}
