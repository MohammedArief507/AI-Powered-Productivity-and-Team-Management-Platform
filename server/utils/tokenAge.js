// A login token says when it was created ("iat", in seconds).
// If the password was changed after that moment, the token is stale and must not be accepted.
export const isTokenStale = (user, decoded) =>
  Boolean(user.passwordChangedAt) && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000);
