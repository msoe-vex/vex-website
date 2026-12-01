import "./dashboard.css";
import { buildPageMetadata } from "@/app/data/seo";

export const metadata = buildPageMetadata({
    title: "Dashboard",
    description: "Raider Robotics website content management dashboard.",
    path: "/dashboard",
    noIndex: true,
});

export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return children;
}
