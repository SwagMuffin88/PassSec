import {
    type CreationOptional, DataTypes,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
    Model, type NonAttribute, type Sequelize
} from "sequelize";
import type { User } from "./User.ts";
import type { SecurityLevel } from "./SecurityLevel.ts";

export class VaultEntry extends Model<
    InferAttributes<VaultEntry>,
    InferCreationAttributes<VaultEntry>
> {
    declare id: CreationOptional<string>;
    declare userId: ForeignKey<User["id"]>;
    declare securityLevelId: ForeignKey<SecurityLevel["id"]>;
    declare email: string | null;
    declare webAddress: string | null;
    declare userName: string | null;
    declare encryptedPassword: string;
    declare stringEncryptionMethod: string;
    declare keyVersion: CreationOptional<number>;
    declare createdAt: CreationOptional<Date>;
    declare changedAt: CreationOptional<Date>;

    declare user?: NonAttribute<User>;
    declare securityLevel?: NonAttribute<SecurityLevel>;
}

export default function initVaultEntryModel(sequelize: Sequelize) {
    VaultEntry.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            userId: {
                type: DataTypes.UUID,
                allowNull: false,
            },
            securityLevelId: {
                type: DataTypes.UUID,
                allowNull: false,
            },
            email: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            webAddress: {
                type: DataTypes.STRING(2048),
                allowNull: true,
            },
            userName: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            encryptedPassword: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            stringEncryptionMethod: {
                type: DataTypes.STRING(100),
                allowNull: false,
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
            modelName: "VaultEntry",
            tableName: "VaultEntries",
            timestamps: true,
            createdAt: "createdAt",
            updatedAt: "changedAt",
        }
    );

    return VaultEntry;
}
