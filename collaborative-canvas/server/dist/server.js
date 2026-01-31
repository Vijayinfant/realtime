"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
const httpServer = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});
const users = {};
let history = []; // Store all events in order
// Redo stack stores ARRAYS of events (each array is one full stroke)
let redoStack = [];
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    users[socket.id] = {
        id: socket.id,
        color: '#' + Math.floor(Math.random() * 16777215).toString(16)
    };
    // Send current history to new user
    socket.emit('history_sync', { history });
    io.emit('user_joined', { userId: socket.id, count: Object.keys(users).length });
    socket.on('draw_event', (data) => {
        // Clear redo stack on new action
        redoStack = [];
        // Add to history
        const eventWithUser = { ...data, userId: socket.id };
        history.push(eventWithUser);
        // Broadcast
        socket.broadcast.emit('draw_event', eventWithUser);
    });
    socket.on('cursor_move', (data) => {
        socket.broadcast.emit('cursor_move', { ...data, userId: socket.id });
    });
    socket.on('undo', () => {
        if (history.length === 0)
            return;
        // Find the last stroke ID
        let lastStrokeId = null;
        for (let i = history.length - 1; i >= 0; i--) {
            if (history[i].id) {
                lastStrokeId = history[i].id;
                break;
            }
        }
        if (lastStrokeId) {
            // Extract the stroke events
            const strokeEvents = history.filter(e => e.id === lastStrokeId);
            const remainingHistory = history.filter(e => e.id !== lastStrokeId);
            // Push to redo stack
            redoStack.push(strokeEvents);
            // Update history
            history = remainingHistory;
            // Broadcast full sync
            io.emit('history_sync', { history });
        }
    });
    socket.on('redo', () => {
        if (redoStack.length === 0)
            return;
        // Pop last undone stroke
        const strokeEvents = redoStack.pop();
        if (strokeEvents && strokeEvents.length > 0) {
            // Add back to history
            history.push(...strokeEvents);
            // Broadcast full sync
            io.emit('history_sync', { history });
        }
    });
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        delete users[socket.id];
        io.emit('user_left', { userId: socket.id, count: Object.keys(users).length });
    });
});
const PORT = 3001;
httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
