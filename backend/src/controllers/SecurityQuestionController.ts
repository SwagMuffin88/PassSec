import type { Request, Response } from "express"
import { ForeignKeyConstraintError } from "sequelize"
import { db } from "../db.ts"

const MAX_QUESTION_LENGTH = 500

const SecurityQuestionController = {
    async list(req: Request, res: Response) {
        const userId: string = res.locals.userId
        if (!await db.users.findByPk(userId, { attributes: ["id"] })) {
            return res.status(401).json({ error: "User no longer exists" })
        }

        const questions = await db.securityQuestions.findAll({
            attributes: ["id", "question"],
            where: { userId },
            order: [["createdAt", "ASC"], ["id", "ASC"]]
        })
        return res.status(200).json(questions)
    },
    async create(req: Request, res: Response) {
        //Küsimuse omanik määratakse tokenist saadud kasutaja ID järgi
        const userId: string = res.locals.userId
        const { question, userId: requestedUserId } = req.body

        if (requestedUserId !== undefined && requestedUserId !== userId) {
            return res.status(403).json({ error: "Access denied" })
        }

        const extraFields = Object.keys(req.body).filter(field =>
            field !== "question" && field !== "userId"
        )
        if (extraFields.length > 0) {
            return res.status(400).json({ error: "Unexpected fields in request body", fields: extraFields })
        }

        const trimmedQuestion = typeof question === "string" ? question.trim() : ""
        if (trimmedQuestion.length === 0 || trimmedQuestion.length > MAX_QUESTION_LENGTH) {
            return res.status(400).json({
                error: `question must be a non-empty string of at most ${MAX_QUESTION_LENGTH} characters`
            })
        }

        try {
            const createdQuestion = await db.securityQuestions.create({
                userId,
                question: trimmedQuestion
            })
            return res
                .location(`/security-questions/${createdQuestion.id}`)
                .status(201)
                .json({
                    id: createdQuestion.id,
                    question: createdQuestion.question
                })
        } catch (error) {
            if (error instanceof ForeignKeyConstraintError) {
                return res.status(401).json({ error: "User no longer exists" })
            }
            throw error
        }
    },
    async deleteById(req: Request, res: Response) {
        const userId: string = res.locals.userId
        if (!await db.users.findByPk(userId, { attributes: ["id"] })) {
            return res.status(401).json({ error: "User no longer exists" })
        }

        const rejection = await db.sequelize.transaction(async transaction => {
            // Küsimuse lukk takistab uue vastuse lisamist kustutamise ajal.
            const question = await db.securityQuestions.findByPk(String(req.params.id), {
                transaction,
                lock: transaction.LOCK.UPDATE
            })
            if (!question) {
                return { status: 404, error: "Security question not found" }
            }
            if (question.userId !== userId) {
                return { status: 403, error: "Access denied" }
            }

            const answer = await db.securityAnswers.findOne({
                attributes: ["id"],
                where: { securityQuestionId: question.id },
                transaction,
                lock: transaction.LOCK.UPDATE
            })
            if (answer) {
                return { status: 409, error: "Remove the saved answer before deleting this question" }
            }

            await question.destroy({ transaction })
        })
        if (rejection) {
            return res.status(rejection.status).json({ error: rejection.error })
        }
        return res.sendStatus(204)
    }
}

export default SecurityQuestionController
