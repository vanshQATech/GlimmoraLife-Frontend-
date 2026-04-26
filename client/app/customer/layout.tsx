"use client";

import {
  User,
  LayoutDashboard,
  FilePlus,
  FileText,
  Upload,
  Clock,
  Bell,
  ShoppingBag,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  LifeBuoy,
} from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  // Primary group
  { label: "Dashboard", href: "/customer", icon: LayoutDashboard, group: "primary" },
  { label: "Buy Insurance", href: "/customer/buy", icon: ShoppingBag, group: "primary" },
  { label: "New Application", href: "/customer/apply", icon: FilePlus, group: "primary" },
  { label: "My Applications", href: "/customer/applications", icon: FileText, group: "primary" },
  { label: "My Policies", href: "/customer/policies", icon: ShieldCheck, group: "primary" },
  { label: "Claims", href: "/customer/claims", icon: ShieldAlert, group: "primary" },

  // Secondary ("MAIN") group — with subtle badges
  { label: "Payments", href: "/customer/payments", icon: CreditCard, group: "secondary", badge: 2 },
  { label: "Documents", href: "/customer/documents", icon: Upload, group: "secondary" },
  { label: "Status Tracker", href: "/customer/status", icon: Clock, group: "secondary" },
  { label: "Notifications", href: "/customer/notifications", icon: Bell, group: "secondary", badge: "3 new", badgeTone: "gold" },
  { label: "Support", href: "/customer/support", icon: LifeBuoy, group: "secondary" },
];

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleLayout
      roleName="Customer"
      roleShort="CU"
      roleSubtitle="Policyholder"
      roleIcon={User}
      navItems={navItems}
      navSectionTitle="Customer Menu"
      basePath="/customer"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
