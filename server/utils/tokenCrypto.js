const crypto = require("crypto");

const PREFIX = "enc:v1";
const ALGORITHM = "aes-256-gcm";

const getKey = () => {
    const raw = process.env.TOKEN_ENCRYPTION_KEY || "";
    if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
        throw new Error(
            "TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes). Generate one with: openssl rand -hex 32"
        );
    }
    return Buffer.from(raw, "hex");
};

const encryptToken = (plaintext) => {
    if (!plaintext) return "";
    const key = getKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${PREFIX}:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

const decryptToken = (stored) => {
    if (!stored) return "";
    if (!stored.startsWith(`${PREFIX}:`)) {
        throw new Error("UNENCRYPTED_OR_LEGACY_TOKEN");
    }

    const parts = stored.split(":");
    if (parts.length !== 5) {
        throw new Error("INVALID_ENCRYPTED_TOKEN_FORMAT");
    }

    const [, , ivHex, tagHex, dataHex] = parts;
    const key = getKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataHex, "hex")),
        decipher.final()
    ]);

    return decrypted.toString("utf8");
};

module.exports = { encryptToken, decryptToken };