"use client";

import { Upload, FileText, CreditCard, HeartPulse, Inbox } from "lucide-react";
import { cardCls, PageHeader, StatusPill } from "../../components/CustomerUI";

const categories = [
  { label: "Identity Documents", description: "Aadhaar, PAN, Passport, Voter ID", icon: FileText, tile: "bg-[#E8ECFB] text-[#4A5FC1]" },
  { label: "Financial Documents", description: "Income proof, bank statements, ITR", icon: CreditCard, tile: "bg-[#E7F4EE] text-[#0f4a3a]" },
  { label: "Medical Documents", description: "Health reports, lab results, prescriptions", icon: HeartPulse, tile: "bg-[#FDE8E0] text-[#8a3a24]" },
];

interface UploadedDocument { name: string; category: string; uploadDate: string; status: string; }

const uploadedDocuments: UploadedDocument[] = [];

export default function DocumentsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Documents"
        subtitle="Upload and manage identity, financial and medical proofs"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <div key={cat.label} className={`${cardCls} p-5`}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${cat.tile}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{cat.label}</h3>
                  <p className="text-[11px] text-slate-500">{cat.description}</p>
                </div>
              </div>
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-[#C4956A]/40 hover:bg-[#C4956A]/5 transition-all cursor-pointer">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs text-slate-600 font-medium">Drag & drop files here</p>
                <p className="text-[11px] text-slate-400 mt-1">or click to browse</p>
                <p className="text-[10px] text-slate-400 mt-2">PDF, JPG, PNG up to 10 MB</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${cardCls} overflow-hidden`}>
        <div className="px-6 py-5">
          <h2 className="text-lg font-bold text-slate-900">Uploaded documents</h2>
        </div>
        <div className="grid grid-cols-5 gap-2 px-6 py-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-100 bg-slate-50/60">
          <span>Document Name</span>
          <span>Category</span>
          <span>Upload Date</span>
          <span>Status</span>
          <span>Actions</span>
        </div>

        {uploadedDocuments.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {uploadedDocuments.map((doc, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 px-6 py-4 items-center hover:bg-slate-50/70 transition-colors">
                <span className="text-sm text-slate-900">{doc.name}</span>
                <span className="text-xs text-slate-600">{doc.category}</span>
                <span className="text-xs text-slate-500">{doc.uploadDate}</span>
                <StatusPill tone="ok">{doc.status}</StatusPill>
                <span className="text-xs text-[#8B6247] cursor-pointer hover:underline">View</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-16 text-center">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No documents uploaded</p>
            <p className="text-xs text-slate-400 mt-1">Use the categories above to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
