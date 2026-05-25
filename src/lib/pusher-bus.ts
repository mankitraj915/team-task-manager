import PusherServer from "pusher";
import PusherClient from "pusher-js";

export const pusherServer = typeof window === 'undefined' ? new PusherServer({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS: true,
}) : null as any;

export const pusherClient = typeof window !== 'undefined' ? new PusherClient(
  process.env.NEXT_PUBLIC_PUSHER_KEY || "placeholder",
  {
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "mt1",
  }
) : null as any;
