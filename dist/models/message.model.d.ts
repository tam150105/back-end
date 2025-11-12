import mongoose from "mongoose";
export declare const MessageModel: mongoose.Model<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
}, {}, {}, {}, mongoose.Document<unknown, {}, {
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
}, {}, {
    timestamps: true;
}> & {
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
} & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}, mongoose.Schema<any, mongoose.Model<any, any, any, any, any, any>, {}, {}, {}, {}, {
    timestamps: true;
}, {
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
}, mongoose.Document<unknown, {}, mongoose.FlatRecord<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
}>, {}, mongoose.ResolveSchemaOptions<{
    timestamps: true;
}>> & mongoose.FlatRecord<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    type: "text" | "file" | "image";
    revokedAt: NativeDate;
    isPinned: boolean;
    conversationId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    readBy: mongoose.Types.DocumentArray<{
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        readAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    reactions: mongoose.Types.DocumentArray<{
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        createdAt: NativeDate;
        emoji: string;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    isStarred: boolean;
    isEdited: boolean;
    deletedAt: NativeDate;
    isRevoked: boolean;
    revokedBy: mongoose.Types.ObjectId;
    text?: string | null;
    file?: {
        name?: string | null;
        size?: number | null;
        url?: string | null;
        mime?: string | null;
    } | null;
    replyTo?: mongoose.Types.ObjectId | null;
}> & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>>;
//# sourceMappingURL=message.model.d.ts.map