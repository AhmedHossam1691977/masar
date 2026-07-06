import { useEffect } from "react";
import { trackingApi } from "@/lib/api";
import type { AuthUser } from "@/lib/auth-context";

const trackingIntervalMs = 5000;
const trackableRoles = new Set(["representative"]);

type GeolocationPayload = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  speed?: number | null;
  recordedAt: string;
};

const getCurrentPosition = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 3000,
      timeout: 10000,
    });
  });

const toPayload = (position: GeolocationPosition): GeolocationPayload => ({
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
  accuracy: position.coords.accuracy ?? null,
  speed: position.coords.speed ?? null,
  recordedAt: new Date(position.timestamp).toISOString(),
});

export function useContinuousTracking(user: AuthUser | null, token: string | null) {
  useEffect(() => {
    if (!token || !user || !trackableRoles.has(String(user.role).toLowerCase()) || typeof navigator === "undefined" || !navigator.geolocation) {
      return undefined;
    }

    let stopped = false;
    let sending = false;

    const sendLocation = async () => {
      if (stopped || sending || document.visibilityState === "hidden") {
        return;
      }

      sending = true;
      try {
        const position = await getCurrentPosition();
        if (!stopped) {
          await trackingApi.submitLocation(toPayload(position));
        }
      } catch {
        // Location permission/network failures should not break the app shell.
      } finally {
        sending = false;
      }
    };

    void sendLocation();
    const intervalId = window.setInterval(sendLocation, trackingIntervalMs);

    return () => {
      stopped = true;
      window.clearInterval(intervalId);
    };
  }, [token, user?.id, user?.role]);
}
