"use client";

import { Settings, Users, Shield, Database, Server, Globe, Key, Bell, Palette, Code, Lock, Monitor, CheckCircle2, AlertTriangle, Cpu, HardDrive } from "lucide-react";

const services = [
  { name: "api-gateway", status: "healthy", cpu: "12%", memory: "2.1GB", uptime: "45d 12h" },
  { name: "underwriting-service", status: "healthy", cpu: "34%", memory: "4.8GB", uptime: "45d 12h" },
  { name: "claims-service", status: "healthy", cpu: "28%", memory: "3.6GB", uptime: "45d 12h" },
  { name: "fraud-intelligence-service", status: "healthy", cpu: "45%", memory: "6.2GB", uptime: "44d 8h" },
  { name: "medical-intelligence-service", status: "healthy", cpu: "52%", memory: "8.4GB", uptime: "45d 12h" },
  { name: "graph-service", status: "warning", cpu: "78%", memory: "12.1GB", uptime: "45d 12h" },
  { name: "digital-twin-service", status: "healthy", cpu: "31%", memory: "5.2GB", uptime: "43d 6h" },
  { name: "model-serving-service", status: "healthy", cpu: "67%", memory: "16.4GB", uptime: "45d 12h" },
  { name: "orchestration-service", status: "healthy", cpu: "22%", memory: "2.8GB", uptime: "45d 12h" },
  { name: "notification-service", status: "healthy", cpu: "8%", memory: "1.2GB", uptime: "45d 12h" },
  { name: "compliance-service", status: "healthy", cpu: "15%", memory: "2.4GB", uptime: "45d 12h" },
  { name: "reporting-service", status: "healthy", cpu: "19%", memory: "3.1GB", uptime: "45d 12h" },
];

const users = [
  { name: "Dr. Mehra", role: "Chief Underwriter", status: "Online", lastActive: "Now" },
  { name: "Vikram R.", role: "Claims Manager", status: "Online", lastActive: "Now" },
  { name: "Priya S.", role: "Fraud Analyst", status: "Away", lastActive: "15m ago" },
  { name: "Anil K.", role: "Medical Reviewer", status: "Online", lastActive: "Now" },
  { name: "Sunita D.", role: "Compliance Officer", status: "Offline", lastActive: "2h ago" },
];

export default function AdminPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Platform Administration</h1>
        <p className="text-sm text-slate-400 mt-1">Security, governance, infrastructure monitoring, and DevSecOps controls</p>
      </div>

      {/* System Health */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "System Health", value: "99.97%", icon: Monitor, color: "emerald" },
          { label: "Active Users", value: "342", icon: Users, color: "cyan" },
          { label: "API Calls / min", value: "12.4K", icon: Code, color: "violet" },
          { label: "Storage Used", value: "4.2TB", icon: HardDrive, color: "amber" },
        ].map((s) => (
          <div key={s.label} className="stat-card glass rounded-xl p-4">
            <div className={`p-2 rounded-lg bg-${s.color}-500/10 w-fit mb-3`}>
              <s.icon className={`w-4 h-4 text-${s.color}-400`} />
            </div>
            <div className="text-xl font-bold text-white">{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Admin Sections */}
        <div className="glass rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Administration</h3>
          <div className="space-y-2">
            {[
              { label: "User Management", icon: Users, desc: "RBAC, roles, permissions" },
              { label: "Security Controls", icon: Shield, desc: "SSO, MFA, encryption" },
              { label: "API Management", icon: Key, desc: "Keys, rate limits, clients" },
              { label: "Notifications", icon: Bell, desc: "Alerts, channels, rules" },
              { label: "Environment Config", icon: Server, desc: "Deployment, scaling" },
              { label: "Data Governance", icon: Database, desc: "Retention, masking, DLP" },
            ].map((item) => (
              <button key={item.label} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-white/5 transition-all text-left group">
                <div className="p-2 rounded-lg bg-white/5 group-hover:bg-cyan-500/10 transition-colors">
                  <item.icon className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                </div>
                <div>
                  <div className="text-sm text-white">{item.label}</div>
                  <div className="text-[10px] text-slate-600">{item.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Microservices Status */}
        <div className="lg:col-span-2 glass rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/5">
            <h3 className="text-sm font-semibold text-white">Microservices Health</h3>
            <p className="text-xs text-slate-500 mt-0.5">24 services • 23 healthy • 1 warning</p>
          </div>
          <div className="overflow-y-auto max-h-[400px]">
            <div className="divide-y divide-white/5">
              {services.map((svc) => (
                <div key={svc.name} className="flex items-center gap-4 px-5 py-3 hover:bg-white/[0.02] transition-all">
                  <div className={`w-2 h-2 rounded-full ${svc.status === "healthy" ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-mono text-white">{svc.name}</span>
                  </div>
                  <div className="flex items-center gap-6 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Cpu className="w-3 h-3" />
                      <span className={parseInt(svc.cpu) > 70 ? "text-amber-400" : ""}>{svc.cpu}</span>
                    </span>
                    <span className="w-16">{svc.memory}</span>
                    <span className="w-20 text-right">{svc.uptime}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Active Users */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/5">
          <h3 className="text-sm font-semibold text-white">Active Users</h3>
        </div>
        <div className="divide-y divide-white/5">
          {users.map((u) => (
            <div key={u.name} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] transition-all">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 flex items-center justify-center text-xs font-bold text-white">
                {u.name.split(" ").map(n => n[0]).join("")}
              </div>
              <div className="flex-1">
                <div className="text-sm text-white">{u.name}</div>
                <div className="text-[10px] text-slate-600">{u.role}</div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${u.status === "Online" ? "bg-emerald-400" : u.status === "Away" ? "bg-amber-400" : "bg-slate-600"}`} />
                <span className="text-xs text-slate-500">{u.lastActive}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
