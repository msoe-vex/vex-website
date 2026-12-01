import type { Metadata } from "next";
import "./local.css";
import HeroSection from "./components/HeroSection";
import MissionStatement from "./components/MissionStatement";
import DonorScroller from "./components/DonorScroller";
import ProjectShowcase from "./components/ProjectShowcase";
import MemberPreview from "./components/MemberPreview";
import SubFooter from "../components/subfooter";

export const metadata: Metadata = {
    alternates: { canonical: "/" },
};

export default function Home() {
    return (
        <main className="w-full bg-[#0d0d0d] text-white">
            {/* HERO FEATURE SECTION */}
            <HeroSection>
                <MissionStatement />
            </HeroSection>

            {/* DONOR SCROLLER */}
            <DonorScroller />

            {/* PROJECTS & ROBOTS SHOWCASE */}
            <ProjectShowcase />

            {/* MEMBER PREVIEW (3 Random Active Eboard Members) */}
            <MemberPreview />

            {/* CONTACT US SECTION */}
            <SubFooter />
        </main>
    );
}
