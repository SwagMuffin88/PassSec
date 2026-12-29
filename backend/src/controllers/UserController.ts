import type { Request, Response } from "express"
import { ForeignKeyConstraintError, UniqueConstraintError } from "sequelize"
import { v7 as uuidv7 } from "uuid"
import { db } from "../db.ts"
import Utilities, { publicUser } from "./Utilities.ts"

const UserController = {
    async create(req: Request, res: Response) {
        //Kas kõik vajalikud andmed on olemas?
        const requiredFields = ["emailAddress", "password", "passwordConfirmation"]
        const missing = requiredFields.filter(field =>
            typeof req.body[field] !== "string" || req.body[field].trim().length === 0
        )
        if (missing.length > 0) {
            return res.status(400).json({ error: "Missing parameters, please review data", missing })
        }

        //Paneme andmed muutujatesse ja korrastame e-posti aadressi
        const { password, passwordConfirmation, phoneNumber = null } = req.body
        const emailAddress = req.body.emailAddress.trim().toLowerCase()
        //Kas e-posti aadress on õige kujuga?
        if (emailAddress.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
            return res.status(400).json({ error: "Invalid email address" })
        }
        //Kas mõlemad paroolid on samad?
        if (password !== passwordConfirmation) {
            return res.status(400).json({ error: "Passwords do not match!" })
        }
        //bcrypt arvestab ainult esimest 72 baiti, pikemat parooli ei luba
        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({ error: "Password must be at most 72 UTF-8 bytes" })
        }
        //Valikulised väljad võivad olla tekst või null
        for (const [field, value] of Object.entries({ phoneNumber })) {
            if (value !== null && (typeof value !== "string" || value.length > 255)) {
                return res.status(400).json({ error: `${field} must be a string of at most 255 characters or null` })
            }
        }

        //Kas selle e-posti aadressiga konto on juba olemas?
        if (await db.users.findOne({ where: { emailAddress } })) {
            return res.status(409).json({ error: "Email address is already registered" })
        }
        try {
            //Loome kasutaja, salvestame parooli räsi ja määrame ise tavakasutaja rolli
            const result = await db.users.create({
                id: uuidv7(),
                emailAddress,
                password: await Utilities.hashPassword(password),
                role: "USER",
                phoneNumber
            })

            //Saadame vastuses koodi, uue kasutaja aadressi ja genereeritud UUID
            return res
                .status(201)
                .location(`${Utilities.getBaseURL(req)}/users/${result.id}`)
                .json({ id: result.id })

        } catch (error) {
            //Kui kaks sama e-postiga registreerimist jõuavad korraga, ei teki topeltkontot
            if (error instanceof UniqueConstraintError) {
                return res.status(409).json({ error: "Email address is already registered" })
            }
            throw error
        }
    },
    async getall(req: Request, res: Response) {
        //Otsime sisselogitud kasutaja tokenist saadud ID järgi
        const handler = await db.users.findByPk(res.locals.userId)
        if (!handler) {
            return res.status(403).json({ error: "Access denied" })
        }
        //Admin näeb kõiki kasutajaid, parooli räsi vastusesse ei lähe
        if (handler.role === "ADMIN") {
            const users = await db.users.findAll({ attributes: { exclude: ["password"] } })
            return res.status(200).json(users.map(publicUser))
        }
        //Tavakasutaja näeb ainult enda kontot
        return res.status(200).json([publicUser(handler)])
    },
    async getone(req: Request, res: Response) {
        //Suuname ühe kasutaja päringu ID järgi otsimisele
        return UserController.getById(req, res)
    },
    async getById(req: Request, res: Response) {
        //Abimeetod kontrollib õigusi ja otsib kasutaja
        const user = await UserController.getUser(req, res)
        if (!user) {
            return
        }
        //Saadame ainult avalikud andmed, parooli räsi jääb serverisse
        return res.status(200).json(publicUser(user))
    },
    async modifyById(req: Request, res: Response) {
        //Muuta saab ainult enda kontot
        if (!req.params.id) {
            return res.status(400).send({error: "No id provided"})
        }
        if(req.params.id !== res.locals.userId) {
            return res.status(403).send({error: "Access denied"})
        }
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).send({error: "Request body must be a JSON object"})
        }

        //Saata võib ainult need andmed, mida kasutaja soovib muuta
        const editableFields = ["emailAddress", "password", "phoneNumber"]
        if (!editableFields.some(field => req.body[field] !== undefined)) {
            return res.status(400).send({error: "No data supplied, user data left unchanged"})
        }
        const { emailAddress, password, passwordConfirmation, phoneNumber } = req.body

        //Kontrollime e-posti aadressi, kui kasutaja soovib seda muuta
        if (emailAddress !== undefined && (
            typeof emailAddress !== "string" || emailAddress.trim().length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress.trim())
        )) {
            return res.status(400).send({error: "Invalid email address"})
        }
        //Uue parooliga peab kaasa tulema ka sama parooli kinnitus
        if (password !== undefined || passwordConfirmation !== undefined) {
            if (typeof password !== "string" || password.trim().length === 0 ||
                typeof passwordConfirmation !== "string") {
                return res.status(400).send({error: "Password and confirmation must be non-empty strings"})
            }
            if (password !== passwordConfirmation) {
                return res.status(400).send({error: "Passwords do not match!"})
            }
            if (Buffer.byteLength(password, "utf8") > 72) {
                return res.status(400).send({error: "Password must be at most 72 UTF-8 bytes"})
            }
        }
        for (const [field, value] of Object.entries({ phoneNumber })) {
            if (value !== undefined && value !== null && (typeof value !== "string" || value.length > 255)) {
                return res.status(400).send({error: `${field} must be a string of at most 255 characters or null`})
            }
        }

        const userToBeModified = await UserController.getUser(req, res)
        if (!userToBeModified) {
            return
        }

        //Saatmata väljad jäävad samaks, nulliga saab valikulise välja tühjendada
        const modifiedUser = {
            emailAddress: emailAddress === undefined ? userToBeModified.emailAddress : emailAddress.trim().toLowerCase(),
            password: password === undefined ? userToBeModified.password : await Utilities.hashPassword(password),
            phoneNumber: phoneNumber === undefined ? userToBeModified.phoneNumber : phoneNumber
        }

        try {
            //Sequelize uuendab salvestamisel automaatselt changedAt välja
            await userToBeModified.update(modifiedUser)
            return res.status(200).json(publicUser(userToBeModified))
        } catch (error) {
            if (error instanceof UniqueConstraintError) {
                return res.status(409).send({error: "Email address is already registered"})
            }
            throw error
        }
    },
    async deleteById(req: Request, res: Response) {
        const handler = await db.users.findByPk(res.locals.userId)
        if (handler?.role !== "ADMIN") {
            return res.status(403).json({ error: "Access denied" })
        }
        if (req.params.id === handler.id) {
            return res.status(403).json({ error: "Cannot delete yourself" })
        }

        const user = await db.users.findByPk(String(req.params.id))
        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }
        try {
            await user.destroy()
            return res.sendStatus(204)
        } catch (error) {
            if (error instanceof ForeignKeyConstraintError) {
                return res.status(409).json({ error: "User is still referenced by related records" })
            }
            throw error
        }
    },
    async getUser(req: Request, res: Response) {
        //Teise kasutaja kontot võib vaadata ainult admin
        const handler = await db.users.findByPk(res.locals.userId)
        if (!handler || (handler.role !== "ADMIN" && handler.id !== req.params.id)) {
            res.status(403).json({ error: "Access denied" })
            return null
        }
        //Enda konto on juba leitud, teise konto otsime URL-is oleva ID järgi
        const user = handler.id === req.params.id ? handler : await db.users.findByPk(String(req.params.id))
        if (!user) {
            res.status(404).json({ error: "User not found" })
            return null
        }
        return user
    }
}

export default UserController