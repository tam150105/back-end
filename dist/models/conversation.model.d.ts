import mongoose from "mongoose";
export declare const ConversationModel: mongoose.Model<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
}, {}, {}, {}, mongoose.Document<unknown, {}, {
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
}, {}, {
    timestamps: true;
}> & {
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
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
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
}, mongoose.Document<unknown, {}, mongoose.FlatRecord<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
}>, {}, mongoose.ResolveSchemaOptions<{
    timestamps: true;
}>> & mongoose.FlatRecord<{
    createdAt: NativeDate;
    updatedAt: NativeDate;
} & {
    members: mongoose.Types.ObjectId[];
    isGroup: boolean;
    lastMessageAt: NativeDate;
    unreadCount: Map<string, number>;
    typingUsers: mongoose.Types.DocumentArray<{
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }, mongoose.Types.Subdocument<mongoose.mongo.BSON.ObjectId, any, {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }> & {
        startedAt: NativeDate;
        userId?: mongoose.Types.ObjectId | null;
    }>;
    admins: mongoose.Types.ObjectId[];
    pinnedMessages: mongoose.Types.ObjectId[];
    title?: string | null;
    groupAvatar?: string | null;
    groupSettings?: {
        onlyAdminsCanPost: boolean;
        allowMemberInvites: boolean;
    } | null;
}> & {
    _id: mongoose.Types.ObjectId;
} & {
    __v: number;
}>>;
//# sourceMappingURL=conversation.model.d.ts.map