import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import type { ModelStatic } from "sequelize";
import jwtAuth from "../controllers/middleware/jwtAuth.ts";
import { PasswordVaultController } from "../controllers/PasswordVaultController.ts";
import { db } from "../db.ts";
import type { VaultEntry } from "../models/VaultEntry.ts";
import { VaultCipherService } from "../services/VaultCipherService.ts";
import { VaultKeyStore } from "../services/VaultKeyStore.ts";

export function createVaultKeyStore(): VaultKeyStore {
    const keysJson = process.env.VAULT_KEYS_JSON;
    let keys: Record<number, string>;
    if (keysJson) {
        const parsed: unknown = JSON.parse(keysJson);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("VAULT_KEYS_JSON must contain a JSON object");
        }

        keys = {};
        for (const [version, value] of Object.entries(parsed)) {
            if (typeof value !== "string") {
                throw new Error(`Key for vault version ${version} must be a hex string`);
            }
            keys[Number(version)] = value;
        }
    } else {
        const key = process.env.VAULT_KEY_1 ?? process.env.VAULT_KEY;
        if (!key) {
            throw new Error("VAULT_KEYS_JSON or VAULT_KEY_1 must be configured");
        }
        keys = { 1: key };
    }

    const activeVersion = Number(process.env.VAULT_ACTIVE_KEY_VERSION ?? 1);
    if (!Number.isInteger(activeVersion) || activeVersion < 1) {
        throw new Error("VAULT_ACTIVE_KEY_VERSION must be a positive integer");
    }

    return new VaultKeyStore(keys, activeVersion);
}

export function createPasswordVaultController(
    vaultEntryModel: ModelStatic<VaultEntry> = db.vaultEntries,
): PasswordVaultController {
    const cipherService = new VaultCipherService(createVaultKeyStore());
    return new PasswordVaultController(cipherService, vaultEntryModel);
}

const asyncRoute = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
    (req, res, next: NextFunction) => {
        void fn(req, res).catch(next);
    };

export function createPasswordVaultRouter(
    controller: PasswordVaultController = createPasswordVaultController(),
): express.Router {
    const router = express.Router();

    router.use(jwtAuth);
    router.post("/", asyncRoute(controller.create));
    router.get("/", asyncRoute(controller.getall));
    router.get("/:id", asyncRoute(controller.getById));
    router.put("/:id", asyncRoute(controller.modifyById));
    router.delete("/:id", asyncRoute(controller.deleteById));

    return router;
}

export default createPasswordVaultRouter;