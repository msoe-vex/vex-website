"use client";

import { useEffect, useRef, useState } from "react";

export function useHashSelection(onSelect?: (targetId: string) => void): string | null {
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const callbackRef = useRef(onSelect);

    useEffect(() => {
        callbackRef.current = onSelect;
    }, [onSelect]);

    useEffect(() => {
        let frame = 0;
        let timer = 0;

        const handleHash = () => {
            const hash = window.location.hash;
            if (!hash.startsWith("#select#")) {
                setHighlightedId(null);
                return;
            }

            let targetId: string;
            try {
                targetId = decodeURIComponent(hash.slice("#select#".length));
            } catch {
                return;
            }
            if (!targetId) return;

            setHighlightedId(targetId);
            callbackRef.current?.(targetId);

            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                frame = window.requestAnimationFrame(() => {
                    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
                });
            }, 100);
        };

        handleHash();
        window.addEventListener("hashchange", handleHash);
        return () => {
            window.removeEventListener("hashchange", handleHash);
            window.clearTimeout(timer);
            window.cancelAnimationFrame(frame);
        };
    }, []);

    return highlightedId;
}

