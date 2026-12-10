import {
    type CreationOptional, DataTypes,
    type InferAttributes,
    type InferCreationAttributes,
    Model,
    type NonAttribute, type Sequelize
} from "sequelize";
import type { VaultEntry } from "./VaultEntry.ts";

export class SecurityLevel extends Model<InferAttributes<SecurityLevel>,
    InferCreationAttributes<SecurityLevel>>
{
    declare id: CreationOptional<string>;
    declare name: string;
    declare details: string | null;

    declare vaultEntries?: NonAttribute<VaultEntry[]>;
}

export default function initSecurityLevelModel(sequelize : Sequelize)
{
    SecurityLevel.init(
        {
            id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING(100),
                allowNull: false,
            },
            details: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
        },
        {
            sequelize,
            tableName: "SecurityLevel",
            timestamps: false,
        }
    );
    return SecurityLevel;
}