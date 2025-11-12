"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setGlobalIO = setGlobalIO;
exports.getGlobalIO = getGlobalIO;
let globalIO = null;
function setGlobalIO(io) {
    globalIO = io;
}
function getGlobalIO() {
    return globalIO;
}
//# sourceMappingURL=global.js.map