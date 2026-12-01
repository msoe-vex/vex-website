"use client";

import { useEffect, useState, useRef } from "react";
import features from "@/app/data/features";
import Image from "next/image";

const DISPLAY_TIME = 4000;
const FADE_TIME = 1500;
const CYCLE_PERIOD = DISPLAY_TIME + FADE_TIME; // 5500ms

/**
 * Computes the exact deterministic image index for a given epoch millisecond timestamp:
 * Math.floor(timestamp / CYCLE_PERIOD) % features.length
 */
function getImageIndexForTime(timeMs: number): number {
    if (!features || features.length === 0) return 0;
    const step = Math.floor(timeMs / CYCLE_PERIOD);
    return Math.abs(step) % features.length;
}

/**
 * RandomFeature cycles competition background photographs with seamless double-buffered
 * crossfading behind the canvas and content overlays.
 *
 * The current image is strictly synchronized to epoch time.
 */
export default function RandomFeature({ id = "", className = "" }: { id?: string; className?: string }) {
    const [layerA, setLayerA] = useState<string>(() => (features.length > 0 ? features[0] : ""));
    const [layerB, setLayerB] = useState<string>(() => (features.length > 1 ? features[1] : ""));
    const [activeLayer, setActiveLayer] = useState<"A" | "B">("A");
    const activeRef = useRef<"A" | "B">("A");

    useEffect(() => {
        if (!features || features.length <= 1) return;

        let initialTimeout: ReturnType<typeof setTimeout> | null = null;
        let intervalId: ReturnType<typeof setInterval> | null = null;
        let fadeTimeoutId: ReturnType<typeof setTimeout> | null = null;

        const initFrame = requestAnimationFrame(() => {
            const now = Date.now();
            const initialIdx = getImageIndexForTime(now);
            setLayerA(features[initialIdx]);
            setLayerB(features[(initialIdx + 1) % features.length]);
            setActiveLayer("A");
            activeRef.current = "A";

            // Align the first transition to the next wall-clock cycle boundary
            const timeIntoCurrentCycle = now % CYCLE_PERIOD;
            const timeUntilNextCycle = Math.max(CYCLE_PERIOD - timeIntoCurrentCycle, 200);

            initialTimeout = setTimeout(() => {
                const cycleNext = () => {
                    const currentActive = activeRef.current;
                    // Target index for the layer currently fading out to prepare for the subsequent cycle
                    const nextTargetIdx = getImageIndexForTime(Date.now() + CYCLE_PERIOD);

                    if (currentActive === "A") {
                        setActiveLayer("B");
                        activeRef.current = "B";
                        fadeTimeoutId = setTimeout(() => {
                            setLayerA(features[nextTargetIdx]);
                        }, FADE_TIME);
                    } else {
                        setActiveLayer("A");
                        activeRef.current = "A";
                        fadeTimeoutId = setTimeout(() => {
                            setLayerB(features[nextTargetIdx]);
                        }, FADE_TIME);
                    }
                };

                cycleNext();
                intervalId = setInterval(cycleNext, CYCLE_PERIOD);
            }, timeUntilNextCycle);
        });

        return () => {
            cancelAnimationFrame(initFrame);
            if (initialTimeout) clearTimeout(initialTimeout);
            if (fadeTimeoutId) clearTimeout(fadeTimeoutId);
            if (intervalId) clearInterval(intervalId);
        };
    }, []);

    return (
        <div id={id} className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden" }}>
            {layerA && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeLayer === "A" ? 0.75 : 0,
                        transition: `opacity ${FADE_TIME}ms ease-in-out`,
                        filter: "blur(2px) brightness(0.65)",
                        pointerEvents: "none"
                    }}
                >
                    <Image
                        src={`/assets/features/${layerA}`}
                        alt="Raider Robotics Feature"
                        fill
                        sizes="100vw"
                        loading="eager"
                        fetchPriority="high"
                        className="object-cover object-center"
                    />
                </div>
            )}
            {layerB && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeLayer === "B" ? 0.75 : 0,
                        transition: `opacity ${FADE_TIME}ms ease-in-out`,
                        filter: "blur(2px) brightness(0.65)",
                        pointerEvents: "none"
                    }}
                >
                    <Image
                        src={`/assets/features/${layerB}`}
                        alt="Raider Robotics Feature"
                        fill
                        sizes="100vw"
                        className="object-cover object-center"
                    />
                </div>
            )}
        </div>
    );
}
