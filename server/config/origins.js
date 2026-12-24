// The website addresses allowed to call this API (CORS).
// CLIENT_URL can hold one address or several, separated by commas:
//   CLIENT_URL=https://my-app.vercel.app,http://localhost:5173
// A slash at the end is removed, because browsers send addresses without it.
export const getAllowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
