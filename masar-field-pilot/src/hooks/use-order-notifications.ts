import { useEffect } from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/api";

type NotificationPayload = {
  id?: number;
  title?: string;
  body?: string | null;
  type?: string | null;
  data?: {
    orderId?: number | string;
    keetaOrderId?: number | string;
    pickupAddress?: string;
    dropoffAddress?: string;
  } | null;
};

const orderRefreshEventName = "masar:orders-refresh";

const getSocketUrl = () => API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const playOrderAlert = () => {
  try {
    const AudioContextCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextCtor) return;

    const audioContext = new AudioContextCtor();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(740, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(920, audioContext.currentTime + 0.12);
    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.28);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch {
    // Browsers may block audio until the first user interaction.
  }
};

const isOrderNotification = (notification: NotificationPayload) => notification.type === "new_order" || Boolean(notification.data?.orderId);

const showOrderToast = (notification: NotificationPayload) => {
  toast(notification.title || "New order", {
    description: notification.body || "A new order was assigned.",
    action: notification.data?.orderId
      ? {
          label: "Open",
          onClick: () => {
            window.location.assign(`/orders/${notification.data?.orderId}`);
          },
        }
      : undefined,
  });
};

export function useOrderNotifications(token: string | null) {
  useEffect(() => {
    if (!token || typeof window === "undefined") {
      return undefined;
    }

    const socket: Socket = io(getSocketUrl(), {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    const seenNotificationKeys = new Set<string>();

    const handleNotification = (notification: NotificationPayload = {}) => {
      if (!isOrderNotification(notification)) {
        return;
      }

      const key = String(notification.id ?? notification.data?.orderId ?? `${notification.title}:${notification.body}`);
      if (seenNotificationKeys.has(key)) {
        return;
      }
      seenNotificationKeys.add(key);

      showOrderToast(notification);
      playOrderAlert();
      window.dispatchEvent(new CustomEvent(orderRefreshEventName, { detail: notification }));
    };

    socket.on("new_notification", handleNotification);
    socket.on("new_order", handleNotification);

    return () => {
      socket.off("new_notification", handleNotification);
      socket.off("new_order", handleNotification);
      socket.disconnect();
    };
  }, [token]);
}

export { orderRefreshEventName };
