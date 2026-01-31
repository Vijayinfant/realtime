# Architecture - Real-Time Collaborative Drawing Canvas

## System Overview
The application follows a standard **Client-Server** architecture using **WebSockets** for real-time bidirectional communication.
- **Client**: React (UI) + HTML5 Canvas (Rendering) + Socket.io Client.
- **Server**: Node.js + Express + Socket.io Server + In-memory State.

## Data Flow
1.  **Input**: User interacts with Canvas (Mouse/Touch).
2.  **Local Render**: Client draws the stroke immediately (Optimistic UI) to ensure zero latency.
3.  **Broadcast**: Client emits `draw_batch` event to Server.
4.  **Server Relay**: Server validates (minimal) and broadcasts to *other* clients in the same room.
5.  **Remote Render**: Other clients receive data and render the stroke on their canvas.

## WebSocket Protocol

### Events (Client -> Server)
| Event Name | Payload | Description |
| :--- | :--- | :--- |
| `join_room` | `{ roomId, username }` | User enters a collaborative session. |
| `draw_start` | `{ x, y, options }` | Mouse down. |
| `draw_move` | `{ x, y }` | Mouse drag (throttled). |
| `draw_end` | `{}` | Mouse up (commits the stroke). |
| `undo` | `{}` | Request to undo last action. |
| `cursor_move` | `{ x, y }` | Mouse hover updates (for ghost cursors). |

### Events (Server -> Client)
| Event Name | Payload | Description |
| :--- | :--- | :--- |
| `room_state` | `{ users, history }` | Initial sync when joining. |
| `user_join` | `{ userId, username, color }` | A new user connected. |
| `user_leave` | `{ userId }` | A user disconnected. |
| `remote_draw` | `{ userId, x, y, type... }` | Real-time drawing interaction. |
| `canvas_state` | `{ history }` | Full sync (used for Undo/Redo or dramatic desync). |
| `cursor_update` | `{ userId, x, y }` | Position of another user. |

## Undo/Redo Strategy (Global History)
We implement a **Global Linear History**.
1.  **State**: Server maintains a `history` array of all completed strokes.
2.  **Action**: When User A triggers `undo`, the **last stroke in the global history** is removed, regardless of who drew it.
3.  **Sync**: Server sends the new `history` (or an `undo_op` event) to all clients.
4.  **Redraw**: Clients clear their canvas and replay the `history` stack to ensure consistency.

## Conflict Resolution
- **Simultaneous Draws**: Handled naturally by the append-only nature of the history. Strokes are layered based on arrival time at the server.
- **Simultaneous Undo**: Race conditions are resolved by the server processing events sequentially. If two users click undo effectively at the same time, two strokes are removed.

## Performance Decisions
1.  **Native Canvas API**: Used instead of DOM nodes (SVG) for performance with thousands of strokes.
2.  **Batching**: Mouse move events can fire 100+ times per second. We throttle network packets to ~30-60Hz to reduce bandwidth while maintaining perceived smoothness.
3.  **Optimistic Rendering**: Local user sees their own drawing instantly; network lag only affects seeing *others*.
