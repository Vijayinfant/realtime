import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import type { DrawEvent } from './types.ts'; // Ensure this matches build setup or is safe

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

interface ConnectedUser {
    id: string;
    color: string;
}

const users: Record<string, ConnectedUser> = {};
let history: (DrawEvent & { userId: string })[] = []; // Store all events in order
// Redo stack stores ARRAYS of events (each array is one full stroke)
let redoStack: (DrawEvent & { userId: string })[][] = [];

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
        if (history.length === 0) return;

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
        if (redoStack.length === 0) return;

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
