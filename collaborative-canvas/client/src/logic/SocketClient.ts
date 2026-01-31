import { io, Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents, DrawEvent } from '../types.ts';

export class SocketClient {
    private socket: Socket<ServerToClientEvents, ClientToServerEvents>;

    constructor(url: string = 'http://localhost:3001') {
        this.socket = io(url);

        this.socket.on('connect', () => {
            console.log('Connected to server:', this.socket.id);
            this.socket.emit('join_room'); // Join default
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });
    }

    public get id() {
        return this.socket.id;
    }

    public emitDraw(event: DrawEvent) {
        this.socket.emit('draw_event', event);
    }

    public emitCursorMove(data: { x: number, y: number }) {
        this.socket.emit('cursor_move', data);
    }

    public emitUndo() {
        this.socket.emit('undo');
    }

    public emitRedo() {
        this.socket.emit('redo');
    }

    public onDraw(callback: (event: DrawEvent & { userId: string }) => void) {
        this.socket.on('draw_event', callback);
    }

    public onCursorMove(callback: (data: { x: number, y: number, userId: string }) => void) {
        this.socket.on('cursor_move', callback);
    }

    public onUserJoin(callback: (data: { userId: string, count: number }) => void) {
        this.socket.on('user_joined', callback);
    }

    public onUserLeft(callback: (data: { userId: string, count: number }) => void) {
        this.socket.on('user_left', callback);
    }

    public onHistorySync(callback: (data: { history: (DrawEvent & { userId: string })[] }) => void) {
        this.socket.on('history_sync', callback);
    }

    public disconnect() {
        this.socket.disconnect();
    }
}
