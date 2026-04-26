"use client";

import { Stethoscope, Home, Upload, HeartPulse } from "lucide-react";
import RoleLayout, { type NavItem } from "../components/RoleLayout";

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/hospital", icon: Home, group: "primary" },
  { label: "Upload Reports", href: "/hospital/reports", icon: Upload, group: "primary" },
  { label: "Claim Support", href: "/hospital/claims", icon: HeartPulse, group: "primary" },
];

export default function HospitalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayout
      roleName="City Hospital"
      roleShort="HP"
      roleSubtitle="Healthcare Provider"
      roleIcon={Stethoscope}
      navItems={navItems}
      navSectionTitle="Hospital Tools"
      basePath="/hospital"
      mainTheme="light"
    >
      {children}
    </RoleLayout>
  );
}
