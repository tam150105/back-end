import { Router } from "express";
import { getTodos, createTodo, updateTodo, deleteTodo } from "../controllers/todo.controller";
import { authMiddleware } from "../middlewares/auth.middleware"; // reuse code cũ

const router = Router();

router.use(authMiddleware); // tất cả route /todos đều cần login

router.get("/", getTodos);
router.post("/", createTodo);
router.patch("/:id", updateTodo);
router.delete("/:id", deleteTodo);

export default router;
