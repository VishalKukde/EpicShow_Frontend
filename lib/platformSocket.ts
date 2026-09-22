import { io } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Public namespace carrying platform settings.
 *
 * Unauthenticated, because the announcement banner has to reach logged-out
 * visitors as well.
 */
export const platformSocket = io(`${SOCKET_URL}/platform`, {
  transports: ["websocket"],
  autoConnect: false,
  withCredentials: true,
  reconnection: true,
  reconnectionAttempts: 20,
});
