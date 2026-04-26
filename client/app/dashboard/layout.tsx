"use client";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import dynamic from "next/dynamic";
const AIChat = dynamic(() => import("../components/AIChat"), { ssr: false });

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#030712]">
      <Sidebar />
      <div className="flex-1 ml-[260px] flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
      <AIChat />
    </div>
  );
}
