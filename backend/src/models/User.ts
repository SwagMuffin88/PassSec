import {DataTypes, Model, type NonAttribute} from "sequelize";
import type { InferAttributes, InferCreationAttributes, CreationOptional, Sequelize } from "sequelize";
import type { VaultEntry } from "./VaultEntry.ts";
import type {SecurityAnswer} from "./SecurityAnswer.ts";
import type {SecurityQuestion} from "./SecurityQuestion.ts";
import type {AccountDeletionApplication} from "./AccountDeletionApplication.ts";
import type {UserEncryptionKey} from "./UserEncryptionKey.ts";

export type UserRole = "USER" | "ADMIN";

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
    //Kasutaja ID ja konto põhiandmed
    declare id: CreationOptional<string>;
    declare emailAddress: string;
    //ERD Password väljas hoiame parooli räsi
    declare password: string;
   // declare accountCollection: string | null;
    declare role: CreationOptional<UserRole>;
    declare phoneNumber: string | null;
    declare keyVersion: CreationOptional<number>;

    //Süsteemi väljad, tekivad ja uuenevad automaatselt
    declare createdAt: CreationOptional<Date>;
    declare changedAt: CreationOptional<Date>;

    // Turvaga seotud asjad
    declare vaultEntries?: NonAttribute<VaultEntry[]>;
    declare securityAnswers?: NonAttribute<SecurityAnswer[]>;
    declare securityQuestions?: NonAttribute<SecurityQuestion[]>;
    declare accountDeletionApplications?: NonAttribute<AccountDeletionApplication[]>;
    declare processedApplications?: NonAttribute<AccountDeletionApplication[]>;
    declare encryptionKeys?: NonAttribute<UserEncryptionKey[]>;
}

export default function initUserModel(sequelize: Sequelize) {
    User.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            emailAddress: {
                type: DataTypes.STRING(255),
                allowNull: false,
                unique: true,
            },
            password: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            role: {
                type: DataTypes.STRING(50),
                allowNull: false,
                defaultValue: "USER",
            },
            phoneNumber: {
                type: DataTypes.STRING(50),
                allowNull: true,
            },
            keyVersion: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 1,
            },
            createdAt: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW,
            },
            changedAt: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW,
            },
        },
        {
            sequelize,
            tableName: "User",
            timestamps: true,
            createdAt: "createdAt",
            updatedAt: "changedAt",
        }
    );

    return User;
}
