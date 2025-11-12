import { Request, Response, NextFunction } from "express";
import { TodoModel } from "../models/todo.model";

// get todo
export const getTodos = async (req: Request, res: Response) => {
  const userId = req.user?.sub as string;
  const todos = await TodoModel.find({ userId }).sort({ createdAt: -1 });
  res.json(todos);
};

// post todo 
export const  createTodo = async (req: Request, res: Response) => {
  const todo = new TodoModel({
    title: req.body.title,
    userId: req.user?.sub as string,
  });
  await todo.save();
  res.json(todo);
};
// patch todo 
export const  updateTodo = async (req: Request, res: Response) => {
    const todo = await TodoModel.findOneAndUpdate(
            { _id: req.params.id, userId: req.user?.sub as string },
    { $set: req.body },
    { new: true }
    );
      if (!todo) return res.status(404).json({ error: "Todo not found" });
  res.json(todo);
};

// delete todo
export const deleteTodo = async (req: Request, res: Response) => {
  const result = await TodoModel.findOneAndDelete({ _id: req.params.id, userId: req.user?.sub as string });
  if (!result) return res.status(404).json({ error: "Todo not found" });
  res.json({ message: "Todo deleted" });
};  