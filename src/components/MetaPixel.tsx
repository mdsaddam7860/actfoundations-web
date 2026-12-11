"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getTrackingConfig } from "@/lib/api";
import { useConsent } from "@/lib/consent";

export function MetaPixel() {
  const consent = useConsent();
  const pathname = usePathname();

  const [pixelReady, setPixelReady] = useState(false);
  const lastPath = useRef<string | null>(null);

  // Initialize Meta Pixel only after consent is granted
  useEffect(() => {
    if (consent !== "granted") {
      setPixelReady(false);
      return;
    }

    if (window.fbq) {
      setPixelReady(true);
      return;
    }

    let cancelled = false;

    getTrackingConfig()
      .then(({ metaPixelId }) => {
        if (cancelled || !metaPixelId || window.fbq) return;

        /* eslint-disable @typescript-eslint/no-explicit-any */
        const fbq: any = function (...args: unknown[]) {
          fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args);
        };

        window.fbq = fbq;
        window._fbq = fbq;
        fbq.push = fbq;
        fbq.loaded = true;
        fbq.version = "2.0";
        fbq.queue = [];

        const script = document.createElement("script");
        script.async = true;
        script.src = "https://connect.facebook.net/en_US/fbevents.js";

        document.head.appendChild(script);

        fbq("init", metaPixelId);
        fbq("consent", "grant");
        fbq("track", "PageView");

        lastPath.current = pathname;
        setPixelReady(true);
      })
      .catch(() => {
        // Tracking must never break the application
      });

    return () => {
      cancelled = true;
    };
  }, [consent]);

  // Handle consent withdrawal and re-granting
  useEffect(() => {
    if (!window.fbq) return;

    if (consent === "denied") {
      window.fbq("consent", "revoke");
      setPixelReady(false);
      lastPath.current = null;
      return;
    }

    if (consent === "granted") {
      window.fbq("consent", "grant");
      setPixelReady(true);
    }
  }, [consent]);

  // Track Next.js client-side navigation
  useEffect(() => {
    if (consent !== "granted" || !pixelReady || !window.fbq || !pathname) {
      return;
    }

    // Initial PageView is sent during initialization
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }

    // Avoid duplicate PageViews
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      window.fbq("track", "PageView");
    }
  }, [pathname, pixelReady, consent]);

  return null;
}
