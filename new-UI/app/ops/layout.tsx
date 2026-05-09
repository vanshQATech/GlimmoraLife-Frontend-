"use client";

import {
  Wrench,
  LayoutDashboard,
  Inbox,
  ClipboardCheck,
  FileSearch,
  AlertTriangle,
  MessageSquare,
  Clock,
  GitBranch,
} from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/ops", icon: LayoutDashboard, group: "primary" },
  { label: "Intake Validation", href: "/ops/validation", icon: ClipboardCheck, group: "primary", badge: "USP", badgeTone: "gold" },
  { label: "Work Queue", href: "/ops/queue", icon: Inbox, group: "primary" },
  { label: "Case Routing", href: "/ops/routing", icon: GitBranch, group: "primary" },
  { label: "Document Checklist", href: "/ops/documents", icon: FileSearch, group: "primary" },

  { label: "SLA Monitor", href: "/ops/sla", icon: Clock, group: "secondary" },
  { label: "Exceptions", href: "/ops/exceptions", icon: AlertTriangle, group: "secondary", badge: "Action", badgeTone: "gold" },
  { label: "Missing Info Requests", href: "/ops/missing-info", icon: MessageSquare, group: "secondary" },
];

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Operations"
      roleShort="OP"
      roleSubtitle="Case Coordinator"
      roleIcon={Wrench}
      navItems={navItems}
      navSectionTitle="Ops Tools"
      basePath="/ops"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
