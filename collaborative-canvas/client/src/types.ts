export interface Point {
    x: number;
    y: number;
}

export type ToolType = 'brush' | 'eraser';

export interface DrawOptions {
    color: string;
    width: number;
    tool?: ToolType; // Optional for backward compatibility
}

export interface DrawStartEvent {
    type: 'start';
    x: number;
    y: number;
    options: DrawOptions;
    id: string; // stroke ID
}

export interface DrawMoveEvent {
    type: 'move';
    x: number;
    y: number;
    id: string;
}

export interface DrawEndEvent {
    type: 'end';
    id: string;
}

export type DrawEvent = DrawStartEvent | DrawMoveEvent | DrawEndEvent;

export interface ClientToServerEvents {
    draw_event: (data: DrawEvent) => void;
    join_room: () => void;
    cursor_move: (data: { x: number, y: number }) => void;
    undo: () => void;
    redo: () => void;
}

export interface ServerToClientEvents {
    draw_event: (data: DrawEvent & { userId: string }) => void;
    user_joined: (data: { userId: string, count: number }) => void;
    user_left: (data: { userId: string, count: number }) => void;
    cursor_move: (data: { x: number, y: number, userId: string }) => void;
    history_sync: (data: { history: (DrawEvent & { userId: string })[] }) => void;
}
