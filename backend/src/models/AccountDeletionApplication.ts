import {
    type CreationOptional, DataTypes,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
    Model, type NonAttribute, type Sequelize
} from "sequelize";
import type {User} from "./User.ts";

export type DeletionApplicationState = "PENDING" | "APPROVED" | "REJECTED";

export class AccountDeletionApplication extends Model<InferAttributes<AccountDeletionApplication>,
    InferCreationAttributes<AccountDeletionApplication>>
{
    declare id: CreationOptional<string>;
    declare userId: ForeignKey<User["id"]>;
    declare adminId: ForeignKey<User["id"]> | null;
    declare state: CreationOptional<DeletionApplicationState>;
    declare reason: string | null;

    declare requested: CreationOptional<Date>;
    declare processed: Date | null;

    declare user?: NonAttribute<User>;
    declare admin?: NonAttribute<User>;
}

export default function initAccountDeletionApplicationModel(sequelize : Sequelize) {
    AccountDeletionApplication.init(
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
            adminId: {
                type: DataTypes.UUID,
                allowNull: true,
            },
            state: {
                type: DataTypes.STRING(50),
                allowNull: false,
                defaultValue: "PENDING",
            },
            reason: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            requested: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW,
            },
            processed: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            sequelize,
            tableName: "AccountDeletionApplications",
            timestamps: false,
        }
    );
    return AccountDeletionApplication;
}