import type express from "express"
import type { PasswordVaultController } from "../controllers/PasswordVaultController.ts"
import type { SecurityQuestionController } from "../controllers/SecurityQuestionController.ts"
import authRoutes from "./authRoutes.ts"
import authCardRoutes from "./authCardRoutes.ts"
import userRoutes from "./userRoutes.ts"
import createPasswordVaultRouter from "./passwordRoutes.ts"
import createSecurityQuestionRouter from "./securityQuestionRoutes.ts"

export default (
    app: express.Application,
    passwordVaultController: PasswordVaultController,
    securityQuestionController: SecurityQuestionController,
): void => {
    // TODO check similar endpoint names:
    app.use("/auth", authCardRoutes)
    //Autoriseerimise routid asuvad siin
    app.use("/authentication", authRoutes)
    //Kasutajate routid asuvad siin
    app.use("/users", userRoutes)
    //Paroolihoidla routid kasutavad ühtlustatud vaulti konfiguratsiooni
    app.use("/entries", createPasswordVaultRouter(passwordVaultController))
    //Turvaküsimuste routid
    app.use("/security-questions", createSecurityQuestionRouter(securityQuestionController))
}
