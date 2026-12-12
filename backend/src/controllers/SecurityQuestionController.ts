import type { Request, Response } from "express";
import { ForeignKeyConstraintError, type ModelStatic } from "sequelize";
import type { SecurityQuestion } from "../models/SecurityQuestion.ts";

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
    ) {}

    // Read user id from token, not request
    private getUserId(res: Response): string | null {
        return typeof res.locals.userId === "string" && res.locals.userId.length > 0
            ? res.locals.userId
            : null;
    }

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
}

export default SecurityQuestionController;