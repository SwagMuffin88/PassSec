import express, { type NextFunction, type Request, type RequestHandler, type Response } from "express";
import type { ModelStatic } from "sequelize";
import jwtAuth from "../controllers/middleware/jwtAuth.ts";
import { SecurityQuestionController } from "../controllers/SecurityQuestionController.ts";
import { db } from "../db.ts";
import type { SecurityQuestion } from "../models/SecurityQuestion.ts";

const asyncRoute = (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
    (req, res, next: NextFunction) => {
        void fn(req, res).catch(next);
    };

export function createSecurityQuestionController(
    securityQuestionModel: ModelStatic<SecurityQuestion> = db.securityQuestions,
): SecurityQuestionController {
    return new SecurityQuestionController(securityQuestionModel);
}

export function createSecurityQuestionRouter(
    controller: SecurityQuestionController = createSecurityQuestionController(),
): express.Router {
    const router = express.Router();

    router.use(jwtAuth);
    router.get("/", asyncRoute(controller.list));
    router.post("/", asyncRoute(controller.create));
    router.post("/:id/answer", asyncRoute(controller.saveAnswer));
    router.put("/:id", asyncRoute(controller.modifyById));
    router.delete("/:id", asyncRoute(controller.deleteById));

    return router;
}

export default createSecurityQuestionRouter;
