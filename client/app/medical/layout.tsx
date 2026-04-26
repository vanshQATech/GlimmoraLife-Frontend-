"use client";

import RoleLayout, { type NavItem } from "../components/RoleLayout";
import {
  Stethoscope,
  LayoutDashboard,
  Inbox,
  ScanText,
  Calendar,
  AlertTriangle,
  FileText,
  GitCompareArrows,
} from "lucide-react";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/medical", icon: LayoutDashboard, group: "primary" },
  { label: "Review Queue", href: "/medical/cases", icon: Inbox, group: "primary" },
  { label: "Contradictions", href: "/medical/contradictions", icon: GitCompareArrows, group: "primary", badge: "USP", badgeTone: "gold" },
  { label: "Medical Summary", href: "/medical/summary", icon: FileText, group: "primary" },

  { label: "Medical Chronology", href: "/medical/timeline", icon: Calendar, group: "secondary" },
  { label: "OCR Viewer", href: "/medical/ocr", icon: ScanText, group: "secondary" },
  { label: "Risk Alerts", href: "/medical/risk-flags", icon: AlertTriangle, group: "secondary" },
];

export default function MedicalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Medical Reviewer"
      roleShort="MR"
      roleSubtitle="Medical Analyst"
      roleIcon={Stethoscope}
      navItems={navItems}
      navSectionTitle="Review Tools"
      basePath="/medical"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
