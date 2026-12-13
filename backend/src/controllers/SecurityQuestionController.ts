import type { Request, Response } from "express";
import { ForeignKeyConstraintError, type ModelStatic } from "sequelize";
import { SecurityAnswer } from "../models/SecurityAnswer.ts";
import type { SecurityQuestion } from "../models/SecurityQuestion.ts";
import { User } from "../models/User.ts";

const MAX_QUESTION_LENGTH = 500;

function isObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function publicQuestion(question: SecurityQuestion) {
    return {
        id: question.id,
        question: question.question,
    };
}

export class SecurityQuestionController {
    constructor(
        private readonly securityQuestionModel: ModelStatic<SecurityQuestion>,
        private readonly securityAnswerModel: ModelStatic<SecurityAnswer> = SecurityAnswer,
        private readonly userModel: ModelStatic<User> = User,
    ) {}

    // Read user id from token, not request
    private getUserId(res: Response): string | null {
        return typeof res.locals.userId === "string" && res.locals.userId.length > 0
            ? res.locals.userId
            : null;
    }

    public list = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) {
            return res.status(401).json({ error: "You must be logged in" });
        }

        const queryUserId = req.query.userId;
        const bodyUserId = req.body?.userId;
        if ((queryUserId !== undefined && queryUserId !== userId) ||
            (bodyUserId !== undefined && bodyUserId !== userId)) {
            return res.status(403).json({ error: "Access denied" });
        }

        if (!await this.userModel.findByPk(userId, { attributes: ["id"] })) {
            return res.status(401).json({ error: "User no longer exists" });
        }

        const questions = await this.securityQuestionModel.findAll({
            attributes: ["id", "question"],
            where: { userId },
            order: [["createdAt", "ASC"], ["id", "ASC"]],
        });
        return res.status(200).json(questions.map(publicQuestion));
    };

    public create = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) {
            return res.status(401).json({ error: "You must be logged in" });
        }
        if (!isObject(req.body)) {
            return res.status(400).json({ error: "Request body must be a JSON object" });
        }

        //The authenticated user is the only allowed owner. A client-supplied
        //userId for someone else must not be able to create on their behalf.
        const requestedUserId = req.body.userId;
        if (requestedUserId !== undefined && requestedUserId !== userId) {
            return res.status(403).json({ error: "Access denied" });
        }

        const allowedFields = new Set(["question"]);
        const extraFields = Object.keys(req.body).filter(
            (field) => field !== "userId" && !allowedFields.has(field),
        );
        if (extraFields.length > 0) {
            return res.status(400).json({
                error: "Unexpected fields in request body",
                fields: extraFields,
            });
        }

        const question = req.body.question;
        if (typeof question !== "string") {
            return res.status(400).json({ error: "question must be a string" });
        }

        const trimmedQuestion = question.trim();
        if (trimmedQuestion.length === 0) {
            return res.status(400).json({ error: "question must not be empty" });
        }
        if (trimmedQuestion.length > MAX_QUESTION_LENGTH) {
            return res.status(400).json({
                error: `question must be at most ${MAX_QUESTION_LENGTH} characters`,
            });
        }

        try {
            const record = await this.securityQuestionModel.create({
                userId,
                question: trimmedQuestion,
            });
            return res.status(201)
                .location(`/security-questions/${record.id}`)
                .json(publicQuestion(record));
        } catch (error) {
            if (error instanceof ForeignKeyConstraintError) {
                return res.status(401).json({ error: "User no longer exists" });
            }
            throw error;
        }
    };

    public modifyById = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) {
            return res.status(401).json({ error: "You must be logged in" });
        }
        if (!await this.userModel.findByPk(userId, { attributes: ["id"] })) {
            return res.status(401).json({ error: "User no longer exists" });
        }
        if (!isObject(req.body)) {
            return res.status(400).json({ error: "Request body must be a JSON object" });
        }

        const extraFields = Object.keys(req.body).filter((field) => field !== "question");
        if (extraFields.length > 0) {
            return res.status(400).json({
                error: "Unexpected fields in request body",
                fields: extraFields,
            });
        }

        const questionText = req.body.question;
        if (typeof questionText !== "string") {
            return res.status(400).json({ error: "question must be a string" });
        }

        const trimmedQuestion = questionText.trim();
        if (trimmedQuestion.length === 0) {
            return res.status(400).json({ error: "question must not be empty" });
        }
        if (trimmedQuestion.length > MAX_QUESTION_LENGTH) {
            return res.status(400).json({
                error: `question must be at most ${MAX_QUESTION_LENGTH} characters`,
            });
        }

        const id = String(req.params.id);
        const result = await this.securityQuestionModel.sequelize!.transaction(async (transaction) => {
            // Hold the question lock through the update to prevent concurrent answer inserts.
            const question = await this.securityQuestionModel.findByPk(id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!question) {
                return { status: 404, error: "Security question not found" };
            }
            if (question.userId !== userId) {
                return { status: 403, error: "Access denied" };
            }

            const answer = await this.securityAnswerModel.findOne({
                attributes: ["id"],
                where: { securityQuestionId: question.id },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (answer) {
                return { status: 409, error: "Remove the saved answer before updating this question" };
            }

            await question.update({ question: trimmedQuestion }, { transaction, fields: ["question"] });
            return { status: 200, question: publicQuestion(question) };
        });

        if (result.error) {
            return res.status(result.status).json({ error: result.error });
        }
        return res.status(200).json(result.question);
    };

    public deleteById = async (req: Request, res: Response) => {
        const userId = this.getUserId(res);
        if (!userId) {
            return res.status(401).json({ error: "You must be logged in" });
        }
        if (!await this.userModel.findByPk(userId, { attributes: ["id"] })) {
            return res.status(401).json({ error: "User no longer exists" });
        }

        const id = String(req.params.id);
        const rejection = await this.securityQuestionModel.sequelize!.transaction(async (transaction) => {
            // The question lock blocks inserts that reference it until the transaction ends.
            const question = await this.securityQuestionModel.findByPk(id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!question) {
                return { status: 404, error: "Security question not found" };
            }
            if (question.userId !== userId) {
                return { status: 403, error: "Access denied" };
            }

            const answer = await this.securityAnswerModel.findOne({
                attributes: ["id"],
                where: { securityQuestionId: question.id },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (answer) {
                return { status: 409, error: "Remove the saved answer before deleting this question" };
            }

            await question.destroy({ transaction });
        });
        if (rejection) {
            return res.status(rejection.status).json({ error: rejection.error });
        }
        return res.status(204).end();
    };
}

export default SecurityQuestionController;
