"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.comparePassword = comparePassword;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const SALT_ROUNDS = 10;
async function hashPassword(params) {
    return bcryptjs_1.default.hash(params, SALT_ROUNDS);
}
async function comparePassword(params, hash) {
    return bcryptjs_1.default.compare(params, hash);
}
//# sourceMappingURL=password.js.map