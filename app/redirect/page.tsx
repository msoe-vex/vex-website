import { buildPageMetadata } from "@/app/data/seo";
import RedirectCountdown from "./RedirectCountdown";

export const metadata = buildPageMetadata({
    title: "Redirecting",
    description: "Raider Robotics redirect.",
    path: "/redirect",
    noIndex: true,
});

export default function RickRollRedirectPage() {
    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,5,12,0.18)_0%,transparent_70%)] pointer-events-none" />

            <div className="chamfer-card-outer max-w-lg w-full z-10 shadow-2xl">
                <div className="chamfer-card-inner bg-[#161619] p-5 sm:p-6 flex flex-col items-center gap-5">
                    <div
                        className="relative w-full aspect-video shadow-xl p-[1px] bg-[#383842]"
                        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
                    >
                        <div
                            className="w-full h-full overflow-hidden bg-black flex items-center justify-center"
                            style={{
                                clipPath: "polygon(0 0, 100% 0, 100% 100%, calc(14px - 0.4px) 100%, 0 calc(100% - (14px - 0.4px)))",
                            }}
                        >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src="https://media.giphy.com/media/Ju7l5y9osyymQ/giphy.gif"
                                alt="Rick Astley"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>

                    <RedirectCountdown />
                </div>
            </div>
        </main>
    );
}
