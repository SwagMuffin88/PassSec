import bcrypt from "bcrypt";
import type { Request } from "express";
import type { User } from "../models/User.ts";

//Valime vastusesse kasutaja avalikud väljad, parooli räsi kaasa ei pane
export function publicUser(user: User): {
    id: string;
    emailAddress: string;
    role: string;
    phoneNumber: string | null;
} {
    return {
        id: user.id,
        emailAddress: user.emailAddress,
        role: user.role,
        phoneNumber: user.phoneNumber
    }
}

const Utilities = {
    hashPassword(password: string): Promise<string> {
        //Teeme paroolist räsi, mida saab andmebaasi salvestada
        return bcrypt.hash(password, 12)
    },

    verifyPassword(password: string, hash: string): Promise<boolean> {
        //Võrdleme sisestatud parooli andmebaasis oleva räsiga
        return bcrypt.compare(password, hash)
    },

    getBaseURL(req: Request): string {
        //Paneme päringu põhjal kokku API baasaadressi
        return `${req.protocol}://${req.get("host")}`
    }
}

export default Utilities
