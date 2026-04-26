"use client";

import { Building2, Home } from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/bank", icon: Home, group: "primary" },
];

export default function BankLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="Bank Partner"
      roleShort="BK"
      roleSubtitle="Payment Gateway"
      roleIcon={Building2}
      navItems={navItems}
      navSectionTitle="Payment Tools"
      basePath="/bank"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
