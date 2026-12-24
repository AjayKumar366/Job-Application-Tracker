const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

process.env.TOKEN_ENCRYPTION_KEY = crypto.randomBytes(32).toString("hex");
process.env.JWT_SECRET = "test-jwt-secret-for-unit-tests";

const { encryptToken, decryptToken } = require("../utils/tokenCrypto");
const { COOKIE_NAME, setAuthCookie, clearAuthCookie } = require("../utils/authCookie");
const authMiddleware = require("../middleware/auth");

test("tokenCrypto encrypts and decrypts tokens with unique IVs", () => {
  const original = "ya29.sample-google-access-token";
  const first = encryptToken(original);
  const second = encryptToken(original);

  assert.ok(first.startsWith("enc:v1:"));
  assert.notEqual(first, second, "Each encryption should use a fresh IV");
  assert.equal(decryptToken(first), original);
  assert.equal(decryptToken(second), original);
  assert.equal(encryptToken(""), "");
  assert.equal(decryptToken(""), "");
});

test("tokenCrypto rejects plaintext and tampered ciphertext", () => {
  assert.throws(() => decryptToken("plain-unencrypted-token"), /UNENCRYPTED_OR_LEGACY_TOKEN/);

  const encrypted = encryptToken("secret-refresh-token");
  const parts = encrypted.split(":");
  parts[4] = parts[4].slice(0, -2) + (parts[4].endsWith("00") ? "ff" : "00");
  assert.throws(() => decryptToken(parts.join(":")));
});

test("authCookie sets HttpOnly, SameSite=Lax, and toggles Secure by NODE_ENV", () => {
  const originalEnv = process.env.NODE_ENV;
  const calls = [];
  const res = {
    cookie: (name, value, opts) => calls.push({ type: "set", name, value, opts }),
    clearCookie: (name, opts) => calls.push({ type: "clear", name, opts })
  };

  try {
    process.env.NODE_ENV = "production";
    setAuthCookie(res, "jwt-123");
    assert.equal(calls[0].name, COOKIE_NAME);
    assert.equal(calls[0].opts.httpOnly, true);
    assert.equal(calls[0].opts.secure, true);
    assert.equal(calls[0].opts.sameSite, "lax");

    clearAuthCookie(res);
    assert.equal(calls[1].type, "clear");
    assert.equal(calls[1].name, COOKIE_NAME);
    assert.equal(calls[1].opts.httpOnly, true);
    assert.equal("maxAge" in calls[1].opts, false);
  } finally {
    process.env.NODE_ENV = originalEnv;
  }
});

test("auth middleware rejects missing or invalid tokens and accepts valid HttpOnly cookies", () => {
  const makeRes = () => ({
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  });

  // Missing token
  let nextCalled = false;
  const resMissing = makeRes();
  authMiddleware({ cookies: {}, headers: {} }, resMissing, () => {
    nextCalled = true;
  });
  assert.equal(resMissing.statusCode, 401);
  assert.equal(nextCalled, false);

  // Invalid token
  const resInvalid = makeRes();
  authMiddleware({ cookies: { token: "bad.jwt.value" }, headers: {} }, resInvalid, () => {
    nextCalled = true;
  });
  assert.equal(resInvalid.statusCode, 401);
  assert.equal(nextCalled, false);

  // Valid cookie token
  const validJwt = jwt.sign({ id: "user-42" }, process.env.JWT_SECRET);
  const reqValid = { cookies: { token: validJwt }, headers: {} };
  const resValid = makeRes();
  authMiddleware(reqValid, resValid, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(reqValid.user.id, "user-42");
});