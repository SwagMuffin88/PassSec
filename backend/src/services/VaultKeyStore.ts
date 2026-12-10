export class VaultKeyStore {
    private readonly keys = new Map<number, Buffer>();
    public readonly activeVersion: number;

    constructor(keysByVersion: Record<number, string>, activeVersion = 1) {
        for (const [versionStr, hexKey] of Object.entries(keysByVersion)) {
            const version = Number(versionStr);
            const buf = Buffer.from(hexKey.trim(), "hex");
            if (buf.length !== 32) {
                throw new Error(`Key for version ${version} must be 32 bytes (64 hex chars)`);
            }
            this.keys.set(version, buf);
        }

        if (!this.keys.has(activeVersion)) {
            throw new Error(`Active key version ${activeVersion} is missing`);
        }

        this.activeVersion = activeVersion;
    }

    public getKey(version: number): Buffer {
        const key = this.keys.get(version);
        if (!key) {
            throw new Error(`Encryption key not found for version ${version}`);
        }
        return key;
    }
}