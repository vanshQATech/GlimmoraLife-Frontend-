"use client";

import RoleLayout, { type NavItem } from "../components/RoleLayout";
import {
  Scale,
  LayoutDashboard,
  GitBranch,
  FolderSearch,
  AlertOctagon,
  UserCheck,
  FileBarChart,
} from "lucide-react";

const navItems: NavItem[] = [
  { label: "Console", href: "/regulator", icon: LayoutDashboard, group: "primary" },
  { label: "Decision Trace", href: "/regulator/decisions", icon: GitBranch, group: "primary" },
  { label: "Evidence Packs", href: "/regulator/evidence", icon: FolderSearch, group: "primary" },
  { label: "Reports", href: "/regulator/reports", icon: FileBarChart, group: "primary" },

  { label: "Override Monitor", href: "/regulator/overrides", icon: AlertOctagon, group: "secondary", badge: "Review", badgeTone: "gold" },
  { label: "Access Audit", href: "/regulator/access", icon: UserCheck, group: "secondary" },
];

export default function RegulatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Compliance / Audit"
      roleShort="CA"
      roleSubtitle="Regulatory Officer"
      roleIcon={Scale}
      navItems={navItems}
      navSectionTitle="Compliance Tools"
      basePath="/regulator"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
