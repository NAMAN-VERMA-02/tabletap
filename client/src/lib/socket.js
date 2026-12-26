import { io } from 'socket.io-client';
import api from './api';

// Dev: same origin (Vite proxies /socket.io). Production: straight to the API server,
// because the frontend host can't proxy websockets.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined;

/**
 * Staff sockets fetch a short-lived token before every (re)connect so the server can put
 * them in their restaurant's room. Diner sockets connect anonymously.
 */
export function connectSocket({ staff = false, onUnauthorized } = {}) {
  return io(SOCKET_URL, {
    withCredentials: true,
    ...(staff && {
      auth: (cb) =>
        api
          .get('/auth/socket-token', { timeout: 10000 })
          .then(({ data }) => cb({ staff: true, token: data.token }))
          .catch((err) => {
            if (err.response?.status === 401) onUnauthorized?.();
            cb({ staff: true });
          }),
    }),
  });
}
