import debug from "debug"
import { Sequelize } from "sequelize"

//modelpaths
import UserModel from "./models/User.ts";
import VaultEntryModel from "./models/VaultEntry.ts";
import SecurityLevelModel from "./models/SecurityLevel.ts";
import SecurityAnswerModel from "./models/SecurityAnswer.ts";
import SecurityQuestionModel from "./models/SecurityQuestion.ts";
import AccountDeletionApplicationModel from "./models/AccountDeletionApplication.ts";
import UserEncryptionKeyModel from "./models/UserEncryptionKey.ts";

// Sequelize'i MariaDB silumislogi salvestab päringu parameetrite väärtused ka siis, kui päringute logimine on välja lülitatud.
if (debug.enabled("sequelize:sql:mariadb")) {
    debug.enable(`${process.env.DEBUG ?? ""},-sequelize:sql:mariadb`);
}

// Andmebaasi seaded tulevad .env failist
const sequelize = new Sequelize(
    process.env.DB_NAME!,
    process.env.DB_USERNAME!,
    process.env.DB_PASSWORD!,
    {
        host: process.env.DB_HOSTNAME!,
        dialect: "mariadb",
        logging: console.log
    }
)

// andmebaasiühendus
const connect = async (): Promise<void> => {
    try {
        await sequelize.authenticate();
        console.log("Connection established")
    } catch (error){
        console.error("db connection error", error)
        throw error
    }
}

// Mudelite registreerimine
const _User = UserModel(sequelize)
const _VaultEntry = VaultEntryModel(sequelize)
const _SecurityQuestion = SecurityQuestionModel(sequelize)
const _SecurityAnswer = SecurityAnswerModel(sequelize)
const _SecurityLevel = SecurityLevelModel(sequelize)
const _AccountDeletionApplication = AccountDeletionApplicationModel(sequelize)
const _UserEncryptionKey = UserEncryptionKeyModel(sequelize);

// Kasutaja ja paroolid
_User.hasMany(_VaultEntry, { foreignKey: "userId", as: "vaultEntries" });
_VaultEntry.belongsTo(_User, { foreignKey: "userId", as: "User" });

// Turvatase ja paroolid
_SecurityLevel.hasMany(_VaultEntry, { foreignKey: "securityLevelId", as: "vaultEntries" });
_VaultEntry.belongsTo(_SecurityLevel, { foreignKey: "securityLevelId", as: "SecurityLevel" });

// Turvaküsimused ja -vastused
_User.hasMany(_SecurityQuestion, { foreignKey: "userId", as: "SecurityQuestions" });
_SecurityQuestion.belongsTo(_User, { foreignKey: "userId", as: "User" });

_User.hasMany(_SecurityAnswer, { foreignKey: "userId", as: "SecurityAnswers" });
_SecurityAnswer.belongsTo(_User, { foreignKey: "userId", as: "User" });

_SecurityQuestion.hasMany(_SecurityAnswer, {
    foreignKey: "securityQuestionId",
    as: "SecurityAnswers",
});
_SecurityAnswer.belongsTo(_SecurityQuestion, {
    foreignKey: "securityQuestionId",
    as: "SecurityQuestion",
});

//Kustutamistaotlusel on taotleja ja soovi korral taotlust töötlev admin
_User.hasMany(_AccountDeletionApplication, { foreignKey: "UserID", as: "AccountDeletionApplications" });
_AccountDeletionApplication.belongsTo(_User, { foreignKey: "UserID", as: "User" });
_User.hasMany(_AccountDeletionApplication, { foreignKey: "AdminID", as: "ProcessedApplications" });
_AccountDeletionApplication.belongsTo(_User, { foreignKey: "AdminID", as: "Admin" });

// Kasutaja krüpteerimine
_User.hasMany(_UserEncryptionKey, { foreignKey: "UserID", as: "EncryptionKeys" });
_UserEncryptionKey.belongsTo(_User, { foreignKey: "UserID", as: "User" });


const db = {
    Sequelize, sequelize,
    users: _User,
    vaultEntries: _VaultEntry,
    securityQuestions: _SecurityQuestion,
    securityAnswers: _SecurityAnswer,
    securityLevels: _SecurityLevel,
    accountDeletionApplications: _AccountDeletionApplication,
    // revokedTokens: _RevokedToken,
}

const sync = async(): Promise<void> => {
    //Viime andmebaasi tabelid mudelitega vastavusse
    await sequelize.sync({alter:true})
    console.log("Synchronization complete")
}

export {db, sync, connect}
