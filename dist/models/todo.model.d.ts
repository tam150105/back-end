import mongoose, { Document } from "mongoose";
export interface ITodo extends Document {
    title: string;
    done: boolean;
    userId: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}
export declare const TodoModel: mongoose.Model<ITodo, {}, {}, {}, mongoose.Document<unknown, {}, ITodo, {}, {}> & ITodo & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
//# sourceMappingURL=todo.model.d.ts.map