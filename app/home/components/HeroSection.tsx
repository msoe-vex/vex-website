"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import HeaderBackground, { reset_mouse_position, set_mouse_position } from "./HeaderBackground";
import RandomFeature from "@/app/util/featured_images";

export default function HeroSection({ children }: { children?: ReactNode }) {
    const [isLogoAnimating, setIsLogoAnimating] = useState(false);
    const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
        };
    }, []);

    const handleLogoClick = () => {
        setIsLogoAnimating(true);
        if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = setTimeout(() => setIsLogoAnimating(false), 650);
    };

    return (
        <section
            onMouseMove={set_mouse_position}
            onMouseLeave={reset_mouse_position}
            className="main-header-div relative overflow-hidden"
        >
            {/* Background cycling images */}
            <RandomFeature id="header-images" className="absolute inset-0 z-0" />

            {/* Binary tree canvas animation overlay */}
            <HeaderBackground id="header-background" classes="w-full h-full absolute inset-0 z-10 pointer-events-none" />

            {/* Hero Foreground Content: Interactive Hover Logo + Angled Mission Box */}
            <div className="relative z-20 flex flex-col items-center justify-between min-h-[560px] sm:min-h-[660px] lg:min-h-[740px] pt-8 pb-10 px-4">
                {/* Centered Logo with hover red transition and dynamic click pulse */}
                <div
                    onClick={handleLogoClick}
                    className={`relative group cursor-pointer select-none w-72 sm:w-96 md:w-[440px] h-28 sm:h-36 drop-shadow-[0_12px_24px_rgba(0,0,0,0.9)] transition-transform duration-200 active:scale-95 ${
                        isLogoAnimating ? "hero-logo-clicked" : ""
                    }`}
                    title="Click to pulse!"
                >
                    <Image
                        src="/branding/RR_Logo_White.png"
                        alt="Raider Robotics"
                        fill
                        fetchPriority="high"
                        loading="eager"
                        sizes="(max-width: 640px) 288px, (max-width: 768px) 384px, 440px"
                        className="object-contain transition-opacity duration-300 group-hover:opacity-0"
                    />
                    <Image
                        src="/branding/RR_Logo.png"
                        alt="Raider Robotics"
                        fill
                        sizes="(max-width: 640px) 288px, (max-width: 768px) 384px, 440px"
                        className="object-contain opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:scale-105"
                    />
                </div>

                {children}
            </div>
        </section>
    );
}
