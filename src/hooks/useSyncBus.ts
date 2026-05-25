"use client";

import { useEffect } from "react";
import { pusherClient } from "@/lib/pusher-bus";

export function useSyncBus(eventNames: string[], onEvent: (event: any) => void) {
  useEffect(() => {
    const channel = pusherClient.subscribe("taskforge-sync");

    eventNames.forEach((eventName) => {
      channel.bind(eventName, (data: any) => {
        onEvent({ type: eventName, data });
      });
    });

    return () => {
      eventNames.forEach((eventName) => {
        channel.unbind(eventName);
      });
      pusherClient.unsubscribe("taskforge-sync");
    };
  }, [eventNames, onEvent]);
}
