import crypto from "node:crypto";
import type { VaultKeyStore } from "./VaultKeyStore.ts";

export interface EncryptInput {
    plainPassword: string;
    userId: string;
    passwordId: string;
    keyVersion?: number;
}

export interface DecryptInput {
    encryptedPassword: string;
    userId: string;
    passwordId: string;
    stringEncryptionMethod: string;
    keyVersion: number;
}

export class VaultCipherService {
    private static readonly METHOD = "AES-256-GCM";
    private static readonly IV_BYTES = 12;

    constructor(private readonly keyStore: VaultKeyStore) {}

    public encryptPassword(input: EncryptInput) {
        const keyVersion = input.keyVersion ?? this.keyStore.activeVersion;
        const key = this.keyStore.getKey(keyVersion);
        const iv = crypto.randomBytes(VaultCipherService.IV_BYTES);
        const aad = Buffer.from(`${input.userId}:${input.passwordId}:${keyVersion}`);

        const cipher = crypto.createCipheriv(
            VaultCipherService.METHOD,
            key,
            iv
        ) as crypto.CipherGCM;

        cipher.setAAD(aad);

        const encrypted = Buffer.concat([
            cipher.update(input.plainPassword, "utf8"),
            cipher.final(),
        ]);
        const authTag = cipher.getAuthTag();

        return {
            encryptedPassword: `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`,
            stringEncryptionMethod: VaultCipherService.METHOD,
            keyVersion,
        };
    }

    public decryptPassword(input: DecryptInput): string {
        if (input.stringEncryptionMethod !== VaultCipherService.METHOD) {
            throw new Error(`Unsupported method: ${input.stringEncryptionMethod}`);
        }

        const [ivB64, authTagB64, cipherB64] = input.encryptedPassword.split(":");
        if (!ivB64 || !authTagB64 || !cipherB64) {
            throw new Error("Invalid encrypted payload format");
        }

        const iv = Buffer.from(ivB64, "base64");
        const authTag = Buffer.from(authTagB64, "base64");
        const ciphertext = Buffer.from(cipherB64, "base64");

        const key = this.keyStore.getKey(input.keyVersion);
        const aad = Buffer.from(`${input.userId}:${input.passwordId}:${input.keyVersion}`);

        const decipher = crypto.createDecipheriv(
            VaultCipherService.METHOD,
            key,
            iv
        ) as crypto.DecipherGCM;

        decipher.setAAD(aad);
        decipher.setAuthTag(authTag);

        const decrypted = Buffer.concat([
            decipher.update(ciphertext),
            decipher.final(),
        ]);

        return decrypted.toString("utf8");
    }

}