"use client";

import {
  Shield,
  LayoutDashboard,
  Users,
  Lock,
  Package,
  Settings,
  ScrollText,
  Eye,
  Plug,
  FileCheck,
} from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Platform Overview", href: "/admin", icon: LayoutDashboard, group: "primary" },
  { label: "Users & Roles", href: "/admin/users", icon: Users, group: "primary" },
  { label: "Permissions", href: "/admin/permissions", icon: Lock, group: "primary" },
  { label: "Products & Plans", href: "/admin/products", icon: Package, group: "primary" },
  { label: "Rules Engine", href: "/admin/rules", icon: Settings, group: "primary", badge: "Core", badgeTone: "gold" },

  { label: "Audit Log", href: "/admin/audit", icon: ScrollText, group: "secondary" },
  { label: "Compliance", href: "/admin/compliance", icon: FileCheck, group: "secondary" },
  { label: "Integrations", href: "/admin/integrations", icon: Plug, group: "secondary" },
  { label: "Access Review", href: "/admin/access", icon: Eye, group: "secondary" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Company Admin"
      roleShort="AD"
      roleSubtitle="System Administrator"
      roleIcon={Shield}
      navItems={navItems}
      navSectionTitle="Administration"
      basePath="/admin"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
