"use client";

import RoleLayout, { type NavItem } from "../components/RoleLayout";
import {
  FileCheck,
  LayoutDashboard,
  Inbox,
  BarChart3,
  FileSearch,
  Gavel,
  History,
} from "lucide-react";

const navItems: NavItem[] = [
  { label: "Command Center", href: "/underwriter", icon: LayoutDashboard, group: "primary" },
  { label: "Case Queue", href: "/underwriter/cases", icon: Inbox, group: "primary" },
  { label: "Decision Center", href: "/underwriter/decision", icon: Gavel, group: "primary", badge: "Core", badgeTone: "gold" },
  { label: "Risk Scoring", href: "/underwriter/risk", icon: BarChart3, group: "primary" },

  { label: "Evidence Panel", href: "/underwriter/evidence", icon: FileSearch, group: "secondary" },
  { label: "Decision History", href: "/underwriter/history", icon: History, group: "secondary" },
];

export default function UnderwriterLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Underwriter"
      roleShort="UW"
      roleSubtitle="Senior Reviewer"
      roleIcon={FileCheck}
      navItems={navItems}
      navSectionTitle="Decision Tools"
      basePath="/underwriter"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
