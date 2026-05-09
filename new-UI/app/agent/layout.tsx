"use client";

import {
  Handshake,
  LayoutDashboard,
  FilePlus,
  FileText,
  AlertTriangle,
  Users,
  Wallet,
  Bell,
  Sparkles,
  FolderOpen,
  BarChart3,
  Link2,
  Target,
  ListTodo,
  RefreshCw,
} from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/agent", icon: LayoutDashboard, group: "primary" },
  { label: "Leads", href: "/agent/leads", icon: Target, group: "primary", badge: "New", badgeTone: "gold" },
  { label: "New Proposal", href: "/agent/proposals/new", icon: FilePlus, group: "primary" },
  { label: "My Proposals", href: "/agent/proposals", icon: FileText, group: "primary" },
  { label: "My Tasks", href: "/agent/tasks", icon: ListTodo, group: "primary", badge: 5 },
  { label: "Client Portfolio", href: "/agent/clients", icon: Users, group: "primary" },
  { label: "AI Sales", href: "/agent/ai-sales", icon: Sparkles, group: "primary", badge: "AI", badgeTone: "gold" },

  { label: "Renewals", href: "/agent/renewals", icon: RefreshCw, group: "secondary", badge: "Due" },
  { label: "Missing Documents", href: "/agent/missing-docs", icon: AlertTriangle, group: "secondary", badge: "Action", badgeTone: "gold" },
  { label: "Documents", href: "/agent/documents", icon: FolderOpen, group: "secondary" },
  { label: "Partner Dashboard", href: "/agent/partner", icon: BarChart3, group: "secondary" },
  { label: "Partner Exchange", href: "/agent/exchange", icon: Link2, group: "secondary" },
  { label: "Commission", href: "/agent/commission", icon: Wallet, group: "secondary" },
  { label: "Notifications", href: "/agent/notifications", icon: Bell, group: "secondary" },
];

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Agent / Broker"
      roleShort="AG"
      roleSubtitle="Insurance Advisor"
      roleIcon={Handshake}
      navItems={navItems}
      navSectionTitle="Advisor Tools"
      basePath="/agent"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
