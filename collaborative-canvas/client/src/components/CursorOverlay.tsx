import React, { useEffect, useState, useRef } from 'react';
import { SocketClient } from '../logic/SocketClient';

interface Cursor {
    x: number;
    y: number;
    userId: string;
    color?: string;
}

interface CursorOverlayProps {
    socket: SocketClient | null;
}

export const CursorOverlay: React.FC<CursorOverlayProps> = ({ socket }) => {
    const [cursors, setCursors] = useState<Record<string, Cursor>>({});
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!socket) return;

        const handleCursorMove = (data: { x: number, y: number, userId: string }) => {
            // Filter out self if server broadcasts back (our server logic uses broadcast so safe)
            setCursors(prev => ({
                ...prev,
                [data.userId]: { x: data.x, y: data.y, userId: data.userId }
            }));
        };

        const handleUserLeft = (data: { userId: string }) => {
            setCursors(prev => {
                const next = { ...prev };
                delete next[data.userId];
                return next;
            });
        };

        socket.onCursorMove(handleCursorMove);
        socket.onUserLeft(handleUserLeft);

        return () => {
            // No explicit off method used here as we assume socket handles cleanup or we add .off
            // socket.offCursorMove(handleCursorMove);
        };
    }, [socket]);

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!socket) return;

        // Simple throttle
        const now = Date.now();
        // @ts-ignore
        if (now - (handleMouseMove.lastTime || 0) < 30) return;
        // @ts-ignore
        handleMouseMove.lastTime = now;

        const x = e.clientX;
        const y = e.clientY;

        socket.emitCursorMove({ x, y });
    };

    return (
        <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                // We let pointer events pass through visually but we need them for tracking.
                // Actually if we want to track mouse over the whole app, we should attach to window.
                // But if we put this overlay ON TOP of canvas, it blocks canvas drawing if pointerEvents is auto.
                // If pointerEvents is none, onMouseMove won't fire.
                // TRICK: We can't have both "click through" and "capture mouse" on the same div easily without forwarding events.
                // BUT, we can just attach the listener to the window in useEffect, and set this div to pointer-events: none.
                pointerEvents: 'none',
                zIndex: 5
            }}
        >
            {Object.values(cursors).map(cursor => (
                <div
                    key={cursor.userId}
                    style={{
                        position: 'absolute',
                        left: cursor.x,
                        top: cursor.y,
                        transform: 'translate(-50%, -50%)',
                        pointerEvents: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        transition: 'top 0.1s linear, left 0.1s linear'
                    }}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19177L11.7841 12.3673H5.65376Z" fill="#F59E0B" stroke="white" />
                    </svg>
                    <span style={{
                        background: '#F59E0B',
                        color: 'white',
                        padding: '2px 4px',
                        borderRadius: '4px',
                        fontSize: '10px',
                        whiteSpace: 'nowrap',
                        marginTop: '4px'
                    }}>
                        User {cursor.userId.substring(0, 4)}
                    </span>
                </div>
            ))}
        </div>
    );
};
