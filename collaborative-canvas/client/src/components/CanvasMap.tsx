import React, { useEffect, useRef } from 'react';
import { CanvasManager } from '../logic/CanvasManager';
import type { DrawEvent, DrawOptions } from '../types.ts';

interface CanvasMapProps {
    options: DrawOptions;
    onDraw?: (event: DrawEvent) => void;
    onMount?: (manager: CanvasManager) => void;
}

export const CanvasMap: React.FC<CanvasMapProps> = ({ options, onDraw, onMount }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const managerRef = useRef<CanvasManager | null>(null);

    useEffect(() => {
        if (!canvasRef.current) return;

        const manager = new CanvasManager(canvasRef.current, (event) => {
            onDraw?.(event);
        });

        managerRef.current = manager;
        onMount?.(manager);

        // Initial options
        manager.setOptions(options);

        return () => {
            // cleanup if needed
        };
    }, []);

    useEffect(() => {
        if (managerRef.current) {
            managerRef.current.setOptions(options);
        }
    }, [options]);

    return (
        <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block' }}
        />
    );
};
