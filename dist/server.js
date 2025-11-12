"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const dotenv_1 = __importDefault(require("dotenv"));
const app_1 = __importDefault(require("./app"));
const db_1 = require("./config/db");
const socket_1 = require("./socket");
dotenv_1.default.config();
const PORT = process.env.PORT || 3000;
(0, db_1.connectDB)().then(() => {
    const server = http_1.default.createServer(app_1.default);
    (0, socket_1.initSocket)(server);
    server.listen(PORT, () => {
        console.log(`🚀 Server + Socket listening on http://localhost:${PORT}`);
    });
});
//# sourceMappingURL=server.js.map