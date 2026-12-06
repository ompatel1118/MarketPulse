const COOKIE_NAME = 'marketpulse_session';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = (remember = false) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  ...(remember ? { maxAge: MAX_AGE } : {})
});

const readSessionCookie = (request) => {
  const cookies = request.headers.cookie || '';
  const prefix = `${COOKIE_NAME}=`;
  const entry = cookies.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
};

const setSessionCookie = (response, token, remember = false) => response.cookie(COOKIE_NAME, token, cookieOptions(remember));
const clearSessionCookie = (response) => response.clearCookie(COOKIE_NAME, cookieOptions());

module.exports = { COOKIE_NAME, clearSessionCookie, readSessionCookie, setSessionCookie };
