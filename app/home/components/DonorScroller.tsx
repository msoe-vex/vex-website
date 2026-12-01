"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import donors, { Donor } from "@/app/data/donors";
import locales from "@/app/data/locales";
import { getAssetWebPath } from "@/app/util/assetPolicy";
import "./donors.css";

export default function DonorScroller() {
    // 3 repetitions guarantee seamless wrap-around looping across large screens
    const loopedDonors: Donor[] = [...donors, ...donors, ...donors];

    const viewportRef = useRef<HTMLDivElement>(null);
    const isHoveredRef = useRef(false);
    const isDraggingRef = useRef(false);
    const isVisibleRef = useRef(true);
    const startXRef = useRef(0);
    const scrollStartRef = useRef(0);
    const movedDistanceRef = useRef(0);
    const scrollAccumRef = useRef(0);
    const prevTimestampRef = useRef<number | null>(null);
    const syncAnimationRef = useRef<(() => void) | null>(null);

    // Cache the total scroll loop width to avoid querying scrollWidth inside requestAnimationFrame
    const loopWidthRef = useRef(0);

    const [isGrabbing, setIsGrabbing] = useState(false);

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        // Measure once after layout renders to avoid forced layout / reflow
        const singleWidth = viewport.scrollWidth / 3;
        loopWidthRef.current = singleWidth;

        // Start halfway through the duplicated sets so scrolling left or right loops smoothly
        if (viewport.scrollLeft === 0) {
            viewport.scrollLeft = singleWidth;
        }
        scrollAccumRef.current = viewport.scrollLeft;

        // Keep loopWidth updated when screen resizes without running in the animation loop
        const resizeObserver = new ResizeObserver(() => {
            if (viewport) {
                loopWidthRef.current = viewport.scrollWidth / 3;
            }
        });
        resizeObserver.observe(viewport);

        let animationFrameId: number | null = null;
        const scrollSpeedPxPerSec = 45; // Smooth automatic scroll rate
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

        const shouldRun = () =>
            !isHoveredRef.current &&
            !isDraggingRef.current &&
            !document.hidden &&
            isVisibleRef.current &&
            !prefersReducedMotion.matches;

        const stopAnimation = () => {
            if (animationFrameId !== null) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
            prevTimestampRef.current = null;
        };

        const step = (timestamp: number) => {
            if (!shouldRun()) {
                animationFrameId = null;
                prevTimestampRef.current = null;
                return;
            }

            if (prevTimestampRef.current === null) {
                prevTimestampRef.current = timestamp;
            }
            const delta = Math.min((timestamp - prevTimestampRef.current) / 1000, 0.1);
            prevTimestampRef.current = timestamp;

            // Keep sub-pixel increments in a float ref so high-refresh displays don't truncate to 0
            scrollAccumRef.current += scrollSpeedPxPerSec * delta;

            // Seamless infinite wrap around boundary using cached width
            const singleLoopWidth = loopWidthRef.current;
            if (singleLoopWidth > 0) {
                if (scrollAccumRef.current >= singleLoopWidth * 2) {
                    scrollAccumRef.current -= singleLoopWidth;
                } else if (scrollAccumRef.current <= 0) {
                    scrollAccumRef.current += singleLoopWidth;
                }
            }
            viewport.scrollLeft = scrollAccumRef.current;

            animationFrameId = requestAnimationFrame(step);
        };

        const syncAnimation = () => {
            if (shouldRun()) {
                if (animationFrameId === null) {
                    scrollAccumRef.current = viewport.scrollLeft;
                    prevTimestampRef.current = null;
                    animationFrameId = requestAnimationFrame(step);
                }
            } else {
                stopAnimation();
            }
        };
        syncAnimationRef.current = syncAnimation;

        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isVisibleRef.current = entries[0]?.isIntersecting ?? true;
                syncAnimation();
            },
            { threshold: 0 }
        );
        intersectionObserver.observe(viewport);

        document.addEventListener("visibilitychange", syncAnimation);
        prefersReducedMotion.addEventListener("change", syncAnimation);
        syncAnimation();

        return () => {
            syncAnimationRef.current = null;
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            document.removeEventListener("visibilitychange", syncAnimation);
            prefersReducedMotion.removeEventListener("change", syncAnimation);
            stopAnimation();
        };
    }, []);

    const handlePointerDown = (e: React.PointerEvent) => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        isDraggingRef.current = true;
        startXRef.current = e.pageX;
        scrollStartRef.current = viewport.scrollLeft;
        scrollAccumRef.current = viewport.scrollLeft;
        movedDistanceRef.current = 0;
        setIsGrabbing(true);
        syncAnimationRef.current?.();

        // Capture pointer events even when dragging outside the element boundary
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDraggingRef.current) return;
        const viewport = viewportRef.current;
        if (!viewport) return;

        const distance = e.pageX - startXRef.current;
        movedDistanceRef.current = Math.abs(distance);
        let nextScroll = scrollStartRef.current - distance;

        // Wrap around dynamically while dragging using cached width
        const singleLoopWidth = loopWidthRef.current;
        if (singleLoopWidth > 0) {
            if (nextScroll >= singleLoopWidth * 2) {
                nextScroll -= singleLoopWidth;
                scrollStartRef.current -= singleLoopWidth;
            } else if (nextScroll <= 0) {
                nextScroll += singleLoopWidth;
                scrollStartRef.current += singleLoopWidth;
            }
        }
        viewport.scrollLeft = nextScroll;
        scrollAccumRef.current = viewport.scrollLeft;
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        isDraggingRef.current = false;
        if (viewportRef.current) {
            scrollAccumRef.current = viewportRef.current.scrollLeft;
        }
        setIsGrabbing(false);
        syncAnimationRef.current?.();
        try {
            (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
            // Safe fallback if pointer was not captured
        }
    };

    const handleCardClick = (e: React.MouseEvent) => {
        // Prevent opening the link if the user was actively dragging/swiping
        if (movedDistanceRef.current > 5) {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    return (
        <section id="donors" className="py-8 px-4 bg-[#0d0d0f] text-white overflow-hidden border-t border-b border-[#1f1f23] select-none">
            <div className="section-container">
                {/* Section Header */}
                <div className="section-header-row">
                    <div>
                        <div className="section-eyebrow-row">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">
                                {locales.donors.sectionSubtitle}
                            </span>
                        </div>
                        <h2 className="section-title">
                            {locales.donors.sectionTitle}
                        </h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <p className="hidden lg:block text-gray-400 text-xs max-w-sm">
                            {locales.donors.description}
                        </p>
                        <a
                            href={`mailto:${locales.contact.emailAddress}?subject=${encodeURIComponent(locales.donors.donorSubject)}`}
                            className="btn-primary px-4 py-1.5 clip-chamfer-btn select-text"
                        >
                            {locales.donors.ctaButton}
                        </a>
                    </div>
                </div>

                {/* Horizontal Marquee / Interactive Drag Scroller Viewport */}
                <div className="w-full">
                    <div className="donor-marquee-outer shadow-2xl">
                        <div
                            ref={viewportRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerUp}
                            onMouseEnter={() => {
                                isHoveredRef.current = true;
                                syncAnimationRef.current?.();
                            }}
                            onMouseLeave={() => {
                                isHoveredRef.current = false;
                                syncAnimationRef.current?.();
                            }}
                            className={`donor-marquee-viewport relative w-full overflow-x-auto bg-[#161619] py-4 px-2 ${
                                isGrabbing ? "cursor-grabbing" : "cursor-grab"
                            }`}
                            title="Click and drag or swipe to explore donors"
                        >
                            {/* Left & Right gradient fades */}
                            <div className="pointer-events-none absolute left-0 inset-y-0 w-16 bg-gradient-to-r from-[#161619] to-transparent z-10" />
                            <div className="pointer-events-none absolute right-0 inset-y-0 w-16 bg-gradient-to-l from-[#161619] to-transparent z-10" />

                            {/* Horizontal scrolling track */}
                            <div className="donor-track-horizontal flex items-center gap-4">
                                {loopedDonors.map((donor, index) => (
                                    <a
                                        key={`${donor.alt}-${index}`}
                                        href={donor.link}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={handleCardClick}
                                        draggable={false}
                                        aria-hidden={index >= donors.length || undefined}
                                        tabIndex={index >= donors.length ? -1 : undefined}
                                        className="donor-card group flex items-center justify-between gap-4 p-3 bg-[#1e1e22] hover:bg-[#28282e] border-l-4 border-transparent hover:border-[#c5050c] transition-all duration-200 flex-shrink-0 min-w-[220px] clip-chamfer-btn pointer-events-auto"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="relative w-16 h-10 flex-shrink-0 bg-white/95 p-1 rounded-sm flex items-center justify-center overflow-hidden">
                                                <Image
                                                    src={
                                                        donor.img.startsWith("/") || donor.img.startsWith("http")
                                                            ? donor.img
                                                            : getAssetWebPath("assets/donors", donor.img)
                                                    }
                                                    alt={donor.alt}
                                                    fill
                                                    sizes="64px"
                                                    draggable={false}
                                                    className="object-contain p-0.5"
                                                />
                                            </div>
                                            <span className="font-semibold text-xs sm:text-sm text-gray-200 group-hover:text-white transition-colors whitespace-nowrap">
                                                {donor.alt}
                                            </span>
                                        </div>
                                        <span className="text-xs text-[#f87171] group-hover:translate-x-0.5 transition-transform font-bold">
                                            ↗
                                        </span>
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
