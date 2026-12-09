import type express from "express"
import type { PasswordVaultController } from "../controllers/PasswordVaultController.ts"
import authRoutes from "./authRoutes.ts"
import authCardRoutes from "./authCardRoutes.ts"
import userRoutes from "./userRoutes.ts"
import createPasswordVaultRouter from "./passwordRoutes.ts"

export default (app: express.Application, passwordVaultController: PasswordVaultController): void => {
    // TODO check similar endpoint names:
    app.use("/auth", authCardRoutes)
    //Autoriseerimise routid asuvad siin
    app.use("/authentication", authRoutes)
    //Kasutajate routid asuvad siin
    app.use("/users", userRoutes)
    //Paroolihoidla routid kasutavad ühtlustatud vaulti konfiguratsiooni
    app.use("/entries", createPasswordVaultRouter(passwordVaultController))
}
