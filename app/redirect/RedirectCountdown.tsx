"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const DURATION_SECONDS = 5;
const DURATION_MS = DURATION_SECONDS * 1000;

export default function RedirectCountdown() {
    const router = useRouter();
    const [secondsLeft, setSecondsLeft] = useState(DURATION_SECONDS);

    useEffect(() => {
        const startTime = Date.now();
        const interval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            setSecondsLeft(Math.max(0, (DURATION_MS - elapsed) / 1000));
            if (elapsed >= DURATION_MS) {
                clearInterval(interval);
                router.push("/home");
            }
        }, 100);
        return () => clearInterval(interval);
    }, [router]);

    return (
        <>
            <div className="w-full bg-[#111113] p-4 border border-[#2b2b2b] clip-chamfer-btn flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                    <span className="text-gray-400">Redirecting in:</span>
                    <span className="text-[#c5050c] text-sm font-black tracking-wider">
                        {secondsLeft.toFixed(1)}s
                    </span>
                </div>
                <div className="w-full h-2 bg-[#222226] overflow-hidden rounded-full">
                    <div
                        className="h-full bg-[#c5050c] transition-all duration-100 ease-linear shadow-[0_0_10px_#c5050c]"
                        style={{ width: `${(secondsLeft / DURATION_SECONDS) * 100}%` }}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full pt-1">
                <button onClick={() => router.push("/home")} className="btn-primary px-5 py-2.5 clip-chamfer-btn shadow-lg">
                    Home →
                </button>
                <a
                    href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary px-5 py-2.5 clip-chamfer-btn shadow-lg flex items-center gap-1.5"
                >
                    <span>Watch the Music Video</span>
                    <span>↗</span>
                </a>
            </div>
        </>
    );
}
