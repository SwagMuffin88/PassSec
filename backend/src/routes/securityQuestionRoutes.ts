import express from "express"
import checkRequestBody from "../controllers/middleware/checkRequestBody.ts"
import jwtAuth from "../controllers/middleware/jwtAuth.ts"
import SecurityQuestionController from "../controllers/SecurityQuestionController.ts"

const router = express.Router()

router.get("/", jwtAuth, SecurityQuestionController.list)
//Turvaküsimuse loomine sisselogitud kasutajale
router.post("/", jwtAuth, checkRequestBody, SecurityQuestionController.create)
router.delete("/:id", jwtAuth, SecurityQuestionController.deleteById)

export default router
