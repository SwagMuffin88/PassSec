import "dotenv/config";
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import { fileURLToPath } from "node:url"
import { resolve } from "node:path"
import { db, connect, sync } from "./db.ts"
import { mountSwagger } from "./config/swagger.ts"
import appRoutes from "./routes/appRoutes.ts"
import { createVaultKeyStore } from "./routes/passwordRoutes.ts"
import {PasswordVaultController} from "./controllers/PasswordVaultController.ts"
import {SecurityQuestionController} from "./controllers/SecurityQuestionController.ts"
import { VaultCipherService } from "./services/VaultCipherService.ts"
import { seedUsers } from "./seeder.ts"

//Loeme serveri seadistused keskkonnamuutujatest
const port = Number(process.env.PORT || 8080);
const host = "localhost";
const frontendURL = process.env.FRONTEND_URL || "http://localhost:5173";

const app = express();

//Loetletakse üks vaulti keymap kogu rakenduse jaoks ja selle vahel
//loetakse üks krüpteerimisteenus ning antud kontrollerile antakse see
//PasswordVaultController-ile, et iga /entries-päring kasutaks sama keymapi.
const keyStore = createVaultKeyStore();
const cipherService = new VaultCipherService(keyStore);
const passwordVaultController = new PasswordVaultController(
    cipherService,
    db.vaultEntries,
);

const securityQuestionController = new SecurityQuestionController(db.securityQuestions);

//Lubame frontendil saata API-le päringuid koos sisselogimise küpsisega
app.use(cors({ origin: frontendURL, credentials: true }))
//Loeme päringust JSON-andmed ja küpsised
app.use(express.json())
app.use(cookieParser())

if (process.env.SWAGGER_ENABLED !== "false") {
    mountSwagger(app)
}

//Ühendame rakenduse routid
appRoutes(app, passwordVaultController, securityQuestionController)

//Püüame päringute vead kinni ja saadame kliendile sobiva vastuse
app.use((error: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) return next(error)
    if (error instanceof SyntaxError && "status" in error && error.status === 400) {
        return res.status(400).json({ error: "Invalid JSON body" })
    }
    console.error("Request failed", error)
    return res.status(500).json({ error: "Internal server error" })
})

async function start() {
    //Enne käivitamist peab tokenite allkirjastamise võti olemas olema
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET must be configured in .env")
    }
    //Loome andmebaasiühenduse, mudelid sünkroniseerime ainult siis, kui SYNC on true
    await connect()
    if (process.env.SYNC?.toLowerCase() === "true") {
        await sync()
    }

    if (process.env.SEED_DEV_USERS?.toLowerCase() === "true") {
        await seedUsers();
    }

    app.listen(port, () => {
        console.log(`api jookseb aadressil http://${host}:${port}`)
    })
}

//Käivitame serveri ainult otse käivitamisel, mitte faili importimisel testides
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    start().catch(error => {
        console.error("API startup failed", error)
        process.exitCode = 1
    })
}

export { app, start }
