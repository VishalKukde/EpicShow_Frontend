import { io, type Socket } from "socket.io-client";
import { getToken } from "@/lib/tokenStore";

let instance: Socket | null = null;

/**
 * One authenticated socket for live food-order updates (`food:status`, `org:food:*`).
 * Created on first use. The token is read on every (re)connect attempt, so a refreshed
 * session is picked up without a page reload.
 */
export function getFoodSocket(): Socket {
  if (!instance) {
    instance = io(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000", {
      auth: (cb) => cb({ token: getToken() || "" }),
      transports: ["websocket"],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 20,
    });
  }
  return instance;
}
