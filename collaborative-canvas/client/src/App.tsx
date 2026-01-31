import { useState, useRef, useEffect } from 'react';
import { CanvasMap } from './components/CanvasMap';
import { CanvasManager } from './logic/CanvasManager';
import { SocketClient } from './logic/SocketClient';
import { CursorOverlay } from './components/CursorOverlay';
import type { DrawOptions, DrawEvent } from './types.ts';

function App() {
  const [options, setOptions] = useState<DrawOptions>({ color: '#38bdf8', width: 5, tool: 'brush' });
  const [userCount, setUserCount] = useState(0);
  const managerRef = useRef<CanvasManager | null>(null);
  const socketRef = useRef<SocketClient | null>(null);
  const [socketInitialized, setSocketInitialized] = useState(false);

  useEffect(() => {
    const socket = new SocketClient('http://localhost:3001');
    socketRef.current = socket;
    setSocketInitialized(true);

    socket.onDraw((data) => {
      if (data.userId !== socketRef.current?.id) {
        managerRef.current?.processRemoteEvent(data);
      }
    });

    socket.onUserJoin((data) => setUserCount(data.count));
    socket.onUserLeft((data) => setUserCount(data.count));

    socket.onHistorySync((data) => {
      managerRef.current?.setHistory(data.history);
    });

    // Global mouse move for cursor tracking
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!socketRef.current) return;

      // Simple throttle
      const now = Date.now();
      // @ts-ignore
      if (now - (handleWindowMouseMove.lastTime || 0) < 50) return;
      // @ts-ignore
      handleWindowMouseMove.lastTime = now;

      socketRef.current.emitCursorMove({
        x: e.clientX,
        y: e.clientY
      });
    };
    window.addEventListener('mousemove', handleWindowMouseMove);

    return () => {
      socket.disconnect();
      window.removeEventListener('mousemove', handleWindowMouseMove);
    };
  }, []);

  const handleDraw = (event: DrawEvent) => {
    socketRef.current?.emitDraw(event);
  };

  const clearCanvas = () => {
    managerRef.current?.clear();
    // Also clear server? The current implementation of clear is local only
    // Ideally we should emit a clear event, but for now we'll stick to local or add a TODO
  };

  const handleUndo = () => {
    socketRef.current?.emitUndo();
  };

  const handleRedo = () => {
    socketRef.current?.emitRedo();
  };

  return (
    <div className="app-container">
      <div className="toolbar">
        <div style={{ color: 'var(--text-color)', fontSize: '0.9rem', marginRight: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 8, height: 8, background: '#4ade80', borderRadius: '50%', display: 'inline-block' }}></span>
          {userCount > 0 ? `${userCount} Online` : 'Offline'}
        </div>

        <div style={{ width: '1px', height: '24px', background: 'var(--border-color)', marginRight: '1rem' }}></div>

        <input
          type="color"
          value={options.color}
          onChange={(e) => setOptions({ ...options, color: e.target.value })}
          className="color-picker"
          title="Stroke Color"
        />

        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          {[2, 5, 10, 20].map(w => (
            <button
              key={w}
              className={`tool-btn ${options.width === w ? 'active' : ''}`}
              onClick={() => setOptions({ ...options, width: w })}
              style={{ padding: '8px' }}
            >
              <div
                style={{
                  width: w,
                  height: w,
                  background: 'currentColor',
                  borderRadius: '50%'
                }}
              />
            </button>
          ))}
        </div>

        <div style={{ width: '1px', height: '24px', background: 'var(--border-color)' }}></div>

        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            className={`tool-btn ${(!options.tool || options.tool === 'brush') ? 'active' : ''}`}
            onClick={() => setOptions({ ...options, tool: 'brush' })}
            title="Brush"
          >
            🖌️
          </button>
          <button
            className={`tool-btn ${options.tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setOptions({ ...options, tool: 'eraser' })}
            title="Eraser"
          >
            🧹
          </button>
        </div>

        <div style={{ width: '1px', height: '24px', background: 'var(--border-color)' }}></div>

        <button className="tool-btn" onClick={handleUndo} title="Undo last stroke (Global)">
          Undo
        </button>
        <button className="tool-btn" onClick={handleRedo} title="Redo last undone stroke">
          Redo
        </button>
        <button className="tool-btn" onClick={clearCanvas}>
          Clear
        </button>
      </div>

      <CanvasMap
        options={options}
        onDraw={handleDraw}
        onMount={(manager) => { managerRef.current = manager; }}
      />
      {socketInitialized && <CursorOverlay socket={socketRef.current} />}
    </div>
  );
}

export default App;
