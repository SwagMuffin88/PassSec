import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import type { ModelStatic } from "sequelize";
import type { VaultEntry } from "../models/VaultEntry.ts";
import type { VaultCipherService } from "../services/VaultCipherService.ts";

const MAX_PASSWORD_BYTES = 49_000;

function isObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function toPublicRecord(record: VaultEntry) {
    return {
        id: record.id,
        securityLevelId: record.securityLevelId,
        email: record.email,
        webAddress: record.webAddress,
        userName: record.userName,
        createdAt: record.createdAt,
        changedAt: record.changedAt,
    };
}

// TODO issue with a response: expected value should be 400 for an overposted encryptedPassword,
//  but the simplified vault controller ignores unknown fields and returns 201
export class PasswordVaultController {
    constructor(
        private readonly cipherService: VaultCipherService,
        private readonly vaultEntryModel: ModelStatic<VaultEntry>,
    ) {}

    private getUserId(res: Response): string | null {
        return typeof res.locals.userId === "string" && res.locals.userId.length > 0
            ? res.locals.userId
            : null;
    }

    public getall = async (_req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) return res.status(401).json({ error: "You must be logged in" });

        const records = await this.vaultEntryModel.findAll({ where: { userId } });
        return res.status(200).json(records.map(toPublicRecord));
    };

    public getById = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) return res.status(401).json({ error: "You must be logged in" });

        const id = String(req.params.id ?? "");
        if (!id) return res.status(400).json({ error: "A valid password ID is required" });

        const record = await this.vaultEntryModel.findOne({ where: { id, userId } });
        if (!record) return res.status(404).json({ error: "Password entry not found" });

        const password = this.cipherService.decryptPassword({
            encryptedPassword: record.encryptedPassword,
            userId,
            passwordId: record.id,
            stringEncryptionMethod: record.stringEncryptionMethod,
            keyVersion: record.keyVersion,
        });

        return res.status(200).json({ ...toPublicRecord(record), password });
    };

    public create = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) return res.status(401).json({ error: "You must be logged in" });
        if (!isObject(req.body)) return res.status(400).json({ error: "Request body must be a JSON object" });

        const { password, securityLevelId, email = null, webAddress = null, userName = null } = req.body;
        if (typeof password !== "string" || password.length === 0 || Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
            return res.status(400).json({ error: "Invalid password" });
        }
        if (typeof securityLevelId !== "string" || securityLevelId.trim().length === 0) {
            return res.status(400).json({ error: "securityLevelId must be a non-empty string" });
        }

        const id = randomUUID();
        const encrypted = this.cipherService.encryptPassword({
            plainPassword: password,
            userId,
            passwordId: id,
        });

        const record = await this.vaultEntryModel.create({
            id,
            userId,
            securityLevelId,
            email: email as string | null,
            webAddress: webAddress as string | null,
            userName: userName as string | null,
            encryptedPassword: encrypted.encryptedPassword,
            stringEncryptionMethod: encrypted.stringEncryptionMethod,
            keyVersion: encrypted.keyVersion,
        });

        return res.status(201).json(toPublicRecord(record));
    };

    public modifyById = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) return res.status(401).json({ error: "You must be logged in" });
        if (!isObject(req.body)) return res.status(400).json({ error: "Request body must be a JSON object" });

        const id = String(req.params.id ?? "");
        const record = await this.vaultEntryModel.findOne({ where: { id, userId } });
        if (!record) return res.status(404).json({ error: "Password entry not found" });

        const changes: Partial<VaultEntry> = {};
        if (typeof req.body.securityLevelId === "string" && req.body.securityLevelId.trim().length > 0) {
            changes.securityLevelId = req.body.securityLevelId;
        }
        if (req.body.email !== undefined) changes.email = req.body.email as string | null;
        if (req.body.webAddress !== undefined) changes.webAddress = req.body.webAddress as string | null;
        if (req.body.userName !== undefined) changes.userName = req.body.userName as string | null;

        if (typeof req.body.password === "string") {
            if (req.body.password.length === 0 || Buffer.byteLength(req.body.password, "utf8") > MAX_PASSWORD_BYTES) {
                return res.status(400).json({ error: "Invalid password" });
            }
            const encrypted = this.cipherService.encryptPassword({
                plainPassword: req.body.password,
                userId,
                passwordId: record.id,
            });
            changes.encryptedPassword = encrypted.encryptedPassword;
            changes.stringEncryptionMethod = encrypted.stringEncryptionMethod;
            changes.keyVersion = encrypted.keyVersion;
        }

        if (Object.keys(changes).length === 0) {
            return res.status(400).json({ error: "No editable data supplied" });
        }

        await record.update(changes);
        return res.status(200).json(toPublicRecord(record));
    };

    public deleteById = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) return res.status(401).json({ error: "You must be logged in" });

        const id = String(req.params.id ?? "");
        const record = await this.vaultEntryModel.findOne({ where: { id, userId } });
        if (!record) return res.status(404).json({ error: "Password entry not found" });

        await record.destroy();
        return res.sendStatus(204);
    };
}