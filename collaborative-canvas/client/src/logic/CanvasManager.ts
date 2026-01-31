import type { Point, DrawEvent, DrawOptions } from '../types.ts';

interface ActiveStroke {
    lastPoint: Point;
    options: DrawOptions;
}

export class CanvasManager {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private isDrawing = false;
    private onDraw: (event: DrawEvent) => void;

    // History is the source of truth for the canvas
    private history: DrawEvent[] = [];

    // Track active strokes by ID to handle interleaved drawing (A draw, B draw, A draw...)
    private activeStrokes: Record<string, ActiveStroke> = {};

    // Current user's drawing state
    private currentStrokeId: string | null = null;
    private currentOptions: DrawOptions = { color: '#000000', width: 5, tool: 'brush' };

    constructor(canvas: HTMLCanvasElement, onDraw: (event: DrawEvent) => void) {
        this.canvas = canvas;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not get 2D context');
        this.ctx = context;
        this.onDraw = onDraw;

        // Initial sizing
        this.resize();
        window.addEventListener('resize', this.resize);

        // Bind events
        this.canvas.addEventListener('mousedown', this.handleMouseDown);
        this.canvas.addEventListener('mousemove', this.handleMouseMove);
        this.canvas.addEventListener('mouseup', this.handleMouseUp);
        this.canvas.addEventListener('mouseout', this.handleMouseUp);

        // Touch support
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.handleMouseDown(this.touchToMouse(touch));
        });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.handleMouseMove(this.touchToMouse(touch));
        });
        this.canvas.addEventListener('touchend', this.handleMouseUp);
    }

    // Cleanup
    public destroy() {
        window.removeEventListener('resize', this.resize);
        this.canvas.removeEventListener('mousedown', this.handleMouseDown);
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        // ... remove others if needed
    }

    private touchToMouse(touch: Touch) {
        return {
            offsetX: touch.clientX - this.canvas.getBoundingClientRect().left,
            offsetY: touch.clientY - this.canvas.getBoundingClientRect().top
        } as unknown as MouseEvent;
    }

    private resize = () => {
        const parent = this.canvas.parentElement;
        if (parent) {
            this.canvas.width = parent.clientWidth;
            this.canvas.height = parent.clientHeight;
            // Critical: Context is reset on resize, we must redraw!
            this.restoreHistory();
        }
    };

    private getCoords(e: MouseEvent): Point {
        return { x: e.offsetX, y: e.offsetY };
    }

    // --- Core Rendering Engine ---

    /**
     * Processes a single event: updates internal state and draws to canvas.
     * This is used by BOTH local interactions and remote events to ensure consistency.
     */
    private processEvent(event: DrawEvent, saveToHistory: boolean = true) {
        if (saveToHistory) {
            this.history.push(event);
        }

        switch (event.type) {
            case 'start': {
                this.activeStrokes[event.id] = {
                    lastPoint: { x: event.x, y: event.y },
                    options: event.options
                };

                this.ctx.beginPath();
                this.ctx.arc(event.x, event.y, event.options.width / 2, 0, Math.PI * 2);

                if (event.options.tool === 'eraser') {
                    this.ctx.globalCompositeOperation = 'destination-out';
                    this.ctx.fillStyle = 'rgba(0,0,0,1)';
                } else {
                    this.ctx.globalCompositeOperation = 'source-over';
                    this.ctx.fillStyle = event.options.color;
                }

                this.ctx.fill();
                this.ctx.globalCompositeOperation = 'source-over';
                break;
            }
            case 'move': {
                const stroke = this.activeStrokes[event.id];
                if (!stroke) return;

                this.ctx.beginPath();
                this.ctx.moveTo(stroke.lastPoint.x, stroke.lastPoint.y);
                this.ctx.lineTo(event.x, event.y);

                if (stroke.options.tool === 'eraser') {
                    this.ctx.globalCompositeOperation = 'destination-out';
                } else {
                    this.ctx.globalCompositeOperation = 'source-over';
                }

                this.ctx.strokeStyle = stroke.options.color;
                this.ctx.lineWidth = stroke.options.width;
                this.ctx.lineCap = 'round';
                this.ctx.lineJoin = 'round';
                this.ctx.stroke();

                this.ctx.globalCompositeOperation = 'source-over';
                stroke.lastPoint = { x: event.x, y: event.y };
                break;
            }
            case 'end': {
                delete this.activeStrokes[event.id];
                break;
            }
        }
    }

    public restoreHistory() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.activeStrokes = {};
        this.history.forEach(e => this.processEvent(e, false));
    }

    public setHistory(events: DrawEvent[]) {
        this.history = events;
        this.restoreHistory();
    }

    public processRemoteEvent(event: DrawEvent) {
        this.processEvent(event, true);
    }

    public clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.history = [];
        this.activeStrokes = {};
    }

    // --- Local Interaction ---

    public setOptions(options: Partial<DrawOptions>) {
        this.currentOptions = { ...this.currentOptions, ...options };
    }

    private handleMouseDown = (e: MouseEvent) => {
        this.isDrawing = true;
        const { x, y } = this.getCoords(e);

        this.currentStrokeId = Math.random().toString(36).substring(7);

        const event: DrawEvent = {
            type: 'start',
            x,
            y,
            options: { ...this.currentOptions },
            id: this.currentStrokeId
        };

        this.processEvent(event, true);
        this.onDraw(event);
    };

    private handleMouseMove = (e: MouseEvent) => {
        if (!this.isDrawing || !this.currentStrokeId) return;
        const { x, y } = this.getCoords(e);

        const event: DrawEvent = {
            type: 'move',
            x,
            y,
            id: this.currentStrokeId
        };

        this.processEvent(event, true);
        this.onDraw(event);
    };

    private handleMouseUp = () => {
        if (!this.isDrawing || !this.currentStrokeId) return;
        this.isDrawing = false;

        const event: DrawEvent = {
            type: 'end',
            id: this.currentStrokeId
        };

        this.processEvent(event, true);
        this.onDraw(event);
        this.currentStrokeId = null;
    };
}
