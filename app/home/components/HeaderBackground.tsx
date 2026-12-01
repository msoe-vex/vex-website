"use client";

import { useEffect, useRef } from "react";

const MIN_MOUSE_DIST = 90;
const MIN_MOUSE_DIST_SQ = MIN_MOUSE_DIST * MIN_MOUSE_DIST;
const NEAR_DOT_DIST_SQ = (MIN_MOUSE_DIST * 1.2) * (MIN_MOUSE_DIST * 1.2);
const NEAR_LINE_DIST_SQ = MIN_MOUSE_DIST_SQ * 1.5;
const DOT_RADIUS = 2;
const DOT_DIAMETER = DOT_RADIUS * 2;
const LINE_DISTANCE = 85;
const LINE_DISTANCE_SQ = LINE_DISTANCE * LINE_DISTANCE;
const LINE_WIDTH = 2;
const MIN_DOT_SPEED = 0.2;
const MAX_DOT_SPEED = 0.5;
const DOT_DENSITY = 0.08;
const MAX_DOTS = 140;

const BRAND_RED = "197, 5, 12";
const LINE_STYLES = [
    `rgba(${BRAND_RED}, 0.18)`,
    `rgba(${BRAND_RED}, 0.38)`,
    `rgba(${BRAND_RED}, 0.62)`,
    `rgba(${BRAND_RED}, 0.90)`,
];

interface Dot {
    x: number;
    y: number;
    dx: number;
    dy: number;
}

interface HeaderBackgroundProps {
    id: string;
    classes?: string;
}

let mouse_x = Number.MIN_SAFE_INTEGER;
let mouse_y = Number.MIN_SAFE_INTEGER;

export function set_mouse_position(
    e: React.MouseEvent<HTMLElement, MouseEvent>
): void {
    const rect = e.currentTarget.getBoundingClientRect();
    mouse_x = e.clientX - rect.left;
    mouse_y = e.clientY - rect.top;
}

export function reset_mouse_position(): void {
    mouse_x = Number.MIN_SAFE_INTEGER;
    mouse_y = Number.MIN_SAFE_INTEGER;
}

export default function HeaderBackground({
    id,
    classes,
}: HeaderBackgroundProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        const updateCanvasSize = () => {
            const rect = canvas.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
        };
        updateCanvasSize();

        const dotCount = Math.min(
            MAX_DOTS,
            Math.max(35, Math.floor(canvas.width * DOT_DENSITY))
        );
        const dots: Dot[] = Array.from({ length: dotCount }, () =>
            randDot(canvas.width, canvas.height, MIN_DOT_SPEED, MAX_DOT_SPEED)
        );

        let isVisible = true;
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let animationFrameId: number | null = null;
        let prevTimestamp: number | null = null;

        const shouldAnimate = (): boolean =>
            isVisible && !document.hidden && !prefersReducedMotion.matches;

        const drawFrame = (deltaFactor: number): void => {
            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);

            // 1. Move dots scaled by elapsed frame time (1.0 == 60fps step)
            if (deltaFactor > 0) {
                for (let i = 0; i < dots.length; i++) {
                    const dot = dots[i];
                    dot.x += dot.dx * deltaFactor;
                    dot.y += dot.dy * deltaFactor;

                    const dxMouse = dot.x - mouse_x;
                    const dyMouse = dot.y - mouse_y;
                    const distMouseSq = dxMouse * dxMouse + dyMouse * dyMouse;
                    if (distMouseSq < MIN_MOUSE_DIST_SQ && distMouseSq > 0) {
                        const distMouse = Math.sqrt(distMouseSq);
                        const force = ((MIN_MOUSE_DIST - distMouse) / MIN_MOUSE_DIST) * 3 * deltaFactor;
                        dot.x += (dxMouse / distMouse) * force;
                        dot.y += (dyMouse / distMouse) * force;
                    }

                    if (dot.x < -DOT_DIAMETER) dot.x = width + DOT_RADIUS;
                    else if (dot.x > width + DOT_DIAMETER) dot.x = -DOT_RADIUS;

                    if (dot.y < -DOT_DIAMETER) dot.y = height + DOT_RADIUS;
                    else if (dot.y > height + DOT_DIAMETER) dot.y = -DOT_RADIUS;
                }
            }

            // 2. Batch connecting lines into 4 opacity buckets (4 stroke calls instead of hundreds)
            const buckets: number[][] = [[], [], [], []];
            for (let i = 0; i < dots.length; i++) {
                const d1 = dots[i];
                for (let j = i + 1; j < dots.length; j++) {
                    const d2 = dots[j];
                    const dx = d2.x - d1.x;
                    const dy = d2.y - d1.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq >= LINE_DISTANCE_SQ) continue;

                    const midX = (d1.x + d2.x) * 0.5;
                    const midY = (d1.y + d2.y) * 0.5;
                    const mouseDistSq =
                        (midX - mouse_x) * (midX - mouse_x) +
                        (midY - mouse_y) * (midY - mouse_y);

                    let bucket = 0;
                    if (mouseDistSq < NEAR_LINE_DIST_SQ) {
                        bucket = distSq < LINE_DISTANCE_SQ * 0.35 ? 3 : 2;
                    } else if (distSq < LINE_DISTANCE_SQ * 0.25) {
                        bucket = 2;
                    } else if (distSq < LINE_DISTANCE_SQ * 0.6) {
                        bucket = 1;
                    }
                    buckets[bucket].push(d1.x, d1.y, d2.x, d2.y);
                }
            }

            ctx.lineWidth = LINE_WIDTH;
            for (let b = 0; b < buckets.length; b++) {
                const segs = buckets[b];
                if (segs.length === 0) continue;
                ctx.beginPath();
                for (let k = 0; k < segs.length; k += 4) {
                    ctx.moveTo(segs[k], segs[k + 1]);
                    ctx.lineTo(segs[k + 2], segs[k + 3]);
                }
                ctx.strokeStyle = LINE_STYLES[b];
                ctx.stroke();
            }

            // 3. Batch silver dots and draw red cursor-nearby dots with cheap translucent halo
            ctx.beginPath();
            const nearDots: Dot[] = [];
            for (let i = 0; i < dots.length; i++) {
                const dot = dots[i];
                const dxMouse = dot.x - mouse_x;
                const dyMouse = dot.y - mouse_y;
                if (dxMouse * dxMouse + dyMouse * dyMouse < NEAR_DOT_DIST_SQ) {
                    nearDots.push(dot);
                } else {
                    ctx.moveTo(dot.x + DOT_RADIUS, dot.y);
                    ctx.arc(dot.x, dot.y, DOT_RADIUS, 0, Math.PI * 2);
                }
            }
            ctx.fillStyle = "rgba(240, 240, 245, 0.75)";
            ctx.fill();

            if (nearDots.length > 0) {
                ctx.beginPath();
                for (const dot of nearDots) {
                    ctx.moveTo(dot.x + DOT_RADIUS * 2.6, dot.y);
                    ctx.arc(dot.x, dot.y, DOT_RADIUS * 2.6, 0, Math.PI * 2);
                }
                ctx.fillStyle = `rgba(${BRAND_RED}, 0.28)`;
                ctx.fill();

                ctx.beginPath();
                for (const dot of nearDots) {
                    ctx.moveTo(dot.x + DOT_RADIUS * 1.4, dot.y);
                    ctx.arc(dot.x, dot.y, DOT_RADIUS * 1.4, 0, Math.PI * 2);
                }
                ctx.fillStyle = `rgb(${BRAND_RED})`;
                ctx.fill();
            }
        };

        const render = (timestamp: number): void => {
            if (!shouldAnimate()) {
                animationFrameId = null;
                prevTimestamp = null;
                return;
            }
            const deltaFactor =
                prevTimestamp === null ? 1 : Math.min((timestamp - prevTimestamp) / 16.667, 3);
            prevTimestamp = timestamp;
            drawFrame(deltaFactor);
            animationFrameId = requestAnimationFrame(render);
        };

        const syncAnimation = (): void => {
            if (shouldAnimate()) {
                if (animationFrameId === null) {
                    prevTimestamp = null;
                    animationFrameId = requestAnimationFrame(render);
                }
            } else if (animationFrameId !== null) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
                prevTimestamp = null;
            }
        };

        const handleResize = () => {
            updateCanvasSize();
            if (!shouldAnimate()) drawFrame(0);
        };

        window.addEventListener("resize", handleResize);
        document.addEventListener("visibilitychange", syncAnimation);
        prefersReducedMotion.addEventListener("change", syncAnimation);

        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
                syncAnimation();
            },
            { threshold: 0 }
        );
        intersectionObserver.observe(canvas);

        drawFrame(0);
        syncAnimation();

        return () => {
            window.removeEventListener("resize", handleResize);
            document.removeEventListener("visibilitychange", syncAnimation);
            prefersReducedMotion.removeEventListener("change", syncAnimation);
            intersectionObserver.disconnect();
            if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return <canvas ref={canvasRef} id={id} className={classes} />;
}

function randDot(width: number, height: number, minV: number, maxV: number): Dot {
    const angle = Math.random() * 2 * Math.PI;
    const v = minV + Math.random() * (maxV - minV);
    return {
        x: Math.random() * width,
        y: Math.random() * height,
        dx: v * Math.cos(angle),
        dy: v * Math.sin(angle),
    };
}
