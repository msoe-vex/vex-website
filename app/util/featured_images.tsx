"use client";

import { useEffect, useState, useRef } from "react";
import features from "@/app/data/features";
import Image from "next/image";

const DISPLAY_TIME = 4000;
const FADE_TIME = 1500;
const CYCLE_PERIOD = DISPLAY_TIME + FADE_TIME; // 5500ms

function getImageIndexForTime(timeMs: number): number {
    if (!features || features.length === 0) return 0;
    return Math.abs(Math.floor(timeMs / CYCLE_PERIOD)) % features.length;
}

/**
 * RandomFeature cycles competition background photographs with double-buffered
 * crossfading, pausing automatically when off-screen or hidden.
 */
export default function RandomFeature({ id = "", className = "" }: { id?: string; className?: string }) {
    const [layers, setLayers] = useState<[string, string]>(["", ""]);
    const [activeLayer, setActiveLayer] = useState<0 | 1>(0);
    const activeRef = useRef<0 | 1>(0);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!features || features.length === 0) return;

        let initialTimeout: ReturnType<typeof setTimeout> | null = null;
        let intervalId: ReturnType<typeof setInterval> | null = null;
        let fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;
        let isVisible = true;
        let initialized = false;

        const clearTimers = () => {
            if (initialTimeout) { clearTimeout(initialTimeout); initialTimeout = null; }
            if (fadeTimeoutId) { clearTimeout(fadeTimeoutId); fadeTimeoutId = null; }
            if (intervalId) { clearInterval(intervalId); intervalId = null; }
        };

        const syncToWallClock = () => {
            const now = Date.now();
            const idx = getImageIndexForTime(now);
            const nextIdx = (idx + 1) % features.length;
            activeRef.current = 0;
            setActiveLayer(0);
            setLayers([features[idx], features.length > 1 ? features[nextIdx] : ""]);
            initialized = true;
        };

        const cycleNext = () => {
            const current = activeRef.current;
            const nextActive: 0 | 1 = current === 0 ? 1 : 0;
            const nextTargetIdx = getImageIndexForTime(Date.now() + CYCLE_PERIOD);

            activeRef.current = nextActive;
            setActiveLayer(nextActive);

            if (fadeTimeoutId) clearTimeout(fadeTimeoutId);
            fadeTimeoutId = setTimeout(() => {
                setLayers((prev) => {
                    const updated: [string, string] = [prev[0], prev[1]];
                    updated[current] = features[nextTargetIdx];
                    return updated;
                });
            }, FADE_TIME);
        };

        const startOrStop = () => {
            clearTimers();
            if (!initialized) syncToWallClock();
            if (features.length <= 1 || !isVisible || document.hidden) return;
            const timeUntilNext = Math.max(CYCLE_PERIOD - (Date.now() % CYCLE_PERIOD), 200);
            initialTimeout = setTimeout(() => {
                cycleNext();
                intervalId = setInterval(cycleNext, CYCLE_PERIOD);
            }, timeUntilNext);
        };

        const initFrame = requestAnimationFrame(startOrStop);

        const observer = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
                startOrStop();
            },
            { threshold: 0 }
        );
        if (containerRef.current) observer.observe(containerRef.current);
        document.addEventListener("visibilitychange", startOrStop);

        return () => {
            cancelAnimationFrame(initFrame);
            clearTimers();
            observer.disconnect();
            document.removeEventListener("visibilitychange", startOrStop);
        };
    }, []);

    return (
        <div
            ref={containerRef}
            id={id}
            className={className}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden" }}
        >
            {layers.map((src, idx) =>
                src ? (
                    <div
                        key={idx}
                        style={{
                            position: "absolute",
                            inset: 0,
                            opacity: activeLayer === idx ? 0.75 : 0,
                            transition: `opacity ${FADE_TIME}ms ease-in-out`,
                            filter: "blur(2px) brightness(0.65)",
                            pointerEvents: "none",
                        }}
                    >
                        <Image
                            src={`/assets/features/${src}`}
                            alt="Raider Robotics Feature"
                            fill
                            sizes="100vw"
                            loading={idx === 0 ? "eager" : "lazy"}
                            fetchPriority={idx === 0 ? "high" : undefined}
                            className="object-cover object-center"
                        />
                    </div>
                ) : null
            )}
        </div>
    );
}
