// https://www.compilenrun.com/docs/framework/express/express-database-integration/express-database-seeding/

import { db } from "./db.ts";
import bcrypt from 'bcrypt';
import type {UserRole} from "./models/User.ts";

export async function seedUsers(): Promise<void> {
    try {
        const salt = await bcrypt.genSalt(10);

        const users: Array<{emailAddress: string; password: string; role: UserRole}> = [
            {
                emailAddress: "user-seed@example.com",
                password: "user123",
                role: "USER",
            },
            {
                emailAddress: 'admin-seed@example.com',
                password: 'admin123',
                role: "ADMIN"
            }
        ];

        for (const u of users) {
            if (!u.password) throw new Error("Missing password");
            const passwordHash = await bcrypt.hash(u.password, salt);

            // findOrCreate() otsib, kas andut emailiga kasutaja on juba andmebaasis olemas ja loob selle, kui ei ole
            await db.users.findOrCreate({
                where: { emailAddress: u.emailAddress },
                defaults: {
                    emailAddress: u.emailAddress,
                    password: passwordHash,
                    role: u.role,
                }
            });
        }
        console.log('Seed users ready');
    } catch (error) {
        console.error('Error seeding users: ', error);
    }
}