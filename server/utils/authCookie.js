const COOKIE_NAME = "token";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const getCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ONE_DAY_MS
});

const setAuthCookie = (res, token) => {
    res.cookie(COOKIE_NAME, token, getCookieOptions());
};

const clearAuthCookie = (res) => {
    const { maxAge, ...clearOpts } = getCookieOptions();
    res.clearCookie(COOKIE_NAME, clearOpts);
};

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };