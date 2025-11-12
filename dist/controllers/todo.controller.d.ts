import { Request, Response } from "express";
export declare const getTodos: (req: Request, res: Response) => Promise<void>;
export declare const createTodo: (req: Request, res: Response) => Promise<void>;
export declare const updateTodo: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteTodo: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=todo.controller.d.ts.map