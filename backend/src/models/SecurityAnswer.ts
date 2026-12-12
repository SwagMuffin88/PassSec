import {
    type CreationOptional, DataTypes,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
    Model, type NonAttribute, type Sequelize
} from "sequelize";
import type {User} from "./User.ts";
import type {SecurityQuestion} from "./SecurityQuestion.ts";

export class SecurityAnswer extends Model<InferAttributes<SecurityAnswer>,
    InferCreationAttributes<SecurityAnswer>>
{
    declare id: CreationOptional<string>;
    declare userId: ForeignKey<User["id"]>;
    declare securityQuestionId: ForeignKey<SecurityQuestion["id"]>;
    declare answer: string;
    declare createdAt: CreationOptional<Date>;
    declare changedAt: CreationOptional<Date>;

    declare user?: NonAttribute<User>;
    declare securityQuestion?: NonAttribute<SecurityQuestion>;
}

export default function initSecurityAnswerModel(sequelize: Sequelize) {
    SecurityAnswer.init(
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
            securityQuestionId: {
                type: DataTypes.UUID,
                allowNull: false,
            },
            answer: {
                type: DataTypes.TEXT,
                allowNull: false,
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
            tableName: "SecurityAnswers",
            timestamps: true,
            indexes: [
                {
                    unique: true,
                    fields: ["userId", "securityQuestionId"],
                },
            ],
            createdAt: "createdAt",
            updatedAt: "updatedAt",
        }
    );

    return SecurityAnswer;
}