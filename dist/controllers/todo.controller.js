"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTodo = exports.updateTodo = exports.createTodo = exports.getTodos = void 0;
const todo_model_1 = require("../models/todo.model");
// get todo
const getTodos = async (req, res) => {
    const userId = req.user?.sub;
    const todos = await todo_model_1.TodoModel.find({ userId }).sort({ createdAt: -1 });
    res.json(todos);
};
exports.getTodos = getTodos;
// post todo 
const createTodo = async (req, res) => {
    const todo = new todo_model_1.TodoModel({
        title: req.body.title,
        userId: req.user?.sub,
    });
    await todo.save();
    res.json(todo);
};
exports.createTodo = createTodo;
// patch todo 
const updateTodo = async (req, res) => {
    const todo = await todo_model_1.TodoModel.findOneAndUpdate({ _id: req.params.id, userId: req.user?.sub }, { $set: req.body }, { new: true });
    if (!todo)
        return res.status(404).json({ error: "Todo not found" });
    res.json(todo);
};
exports.updateTodo = updateTodo;
// delete todo
const deleteTodo = async (req, res) => {
    const result = await todo_model_1.TodoModel.findOneAndDelete({ _id: req.params.id, userId: req.user?.sub });
    if (!result)
        return res.status(404).json({ error: "Todo not found" });
    res.json({ message: "Todo deleted" });
};
exports.deleteTodo = deleteTodo;
//# sourceMappingURL=todo.controller.js.map