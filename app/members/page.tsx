import locales from "@/app/data/locales";
import { buildPageMetadata } from "@/app/data/seo";
import MembersGrid from "./MembersGrid";

export const metadata = buildPageMetadata({
    title: locales.members.pageTitle,
    description: locales.members.pageDescription,
    path: "/members",
});

export default function MembersPage() {
    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white py-16 px-4">
            <div className="max-w-7xl mx-auto flex flex-col gap-10">
                <div className="border-b-2 border-[#2b2b2b] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="section-eyebrow-container">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.members.pageSubtitle}</span>
                        </div>
                        <h1 className="section-title">{locales.members.pageTitle}</h1>
                    </div>
                    <p className="text-gray-400 text-sm max-w-md">{locales.members.pageDescription}</p>
                </div>

                <MembersGrid />
            </div>
        </main>
    );
}
