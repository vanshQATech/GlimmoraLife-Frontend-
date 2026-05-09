"use client";

import {
  Users,
  LayoutDashboard,
  BarChart3,
  Clock,
  AlertTriangle,
  Shuffle,
  LineChart,
} from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Control Tower", href: "/manager", icon: LayoutDashboard, group: "primary" },
  { label: "Team Workload", href: "/manager/workload", icon: BarChart3, group: "primary", badge: "Heatmap", badgeTone: "gold" },
  { label: "Case Reassignment", href: "/manager/queue", icon: Shuffle, group: "primary" },
  { label: "TAT / SLA Monitor", href: "/manager/sla", icon: Clock, group: "primary" },

  { label: "Exceptions & Escalations", href: "/manager/exceptions", icon: AlertTriangle, group: "secondary", badge: "Action", badgeTone: "gold" },
  { label: "Performance Analytics", href: "/manager/reports", icon: LineChart, group: "secondary" },
];

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Underwriting Manager"
      roleShort="UM"
      roleSubtitle="Control Tower"
      roleIcon={Users}
      navItems={navItems}
      navSectionTitle="Management"
      basePath="/manager"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
