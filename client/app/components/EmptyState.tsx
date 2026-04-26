"use client";

import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export default function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="glass rounded-2xl p-12 text-center">
      <Icon className="w-10 h-10 text-slate-500 mx-auto mb-3" />
      <div className="text-sm font-medium text-white">{title}</div>
      <p className="text-xs text-slate-400 mt-1">{description}</p>
    </div>
  );
}
