"use client";

import { useState } from "react";
import {
  Settings,
  Plus,
  Search,
  X,
  Copy,
  Edit3,
  ShieldOff,
  BookOpen,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

const tabs = [
  "Underwriting Rules",
  "Medical Rules",
  "Eligibility Rules",
  "Threshold Configuration",
] as const;

type TabType = (typeof tabs)[number];

const categories = [
  "Age-based",
  "Sum Assured",
  "Medical",
  "Occupation",
  "Lifestyle",
  "Financial",
  "Regulatory",
];

const tableColumns = [
  "Rule ID",
  "Rule Name",
  "Category",
  "Description",
  "Condition",
  "Threshold",
  "Product",
  "Version",
  "Status",
  "Actions",
];

interface RuleForm {
  name: string;
  category: string;
  description: string;
  condition: string;
  thresholdValue: string;
  products: string[];
  effectiveDate: string;
  versionNotes: string;
}

const emptyForm: RuleForm = {
  name: "",
  category: "",
  description: "",
  condition: "",
  thresholdValue: "",
  products: [],
  effectiveDate: "",
  versionNotes: "",
};

const productOptions = [
  "All Products",
  "Term Life Shield",
  "Whole Life Premium",
  "Endowment Plus",
  "ULIP Growth",
  "Health Guard",
];

export default function RulesPage() {
  const [activeTab, setActiveTab] = useState<TabType>(tabs[0]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<RuleForm>(emptyForm);

  const toggleProduct = (product: string) => {
    setForm((prev) => ({
      ...prev,
      products: prev.products.includes(product)
        ? prev.products.filter((p) => p !== product)
        : [...prev.products, product],
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Rules & Thresholds</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure underwriting rules, medical criteria, eligibility checks, and threshold values
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-slate-50 border border-slate-200 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab
                ? "bg-[#C4956A]/15 text-[#C4956A] border border-[#C4956A]/30"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50 border border-transparent"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Action bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <button
          onClick={() => {
            setForm(emptyForm);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A574] to-[#8B6247] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Add Rule
        </button>

        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rules..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-50 backdrop-blur-sm border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#C4956A]" />
          <span className="text-sm font-semibold text-slate-900">{activeTab}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200">
                {tableColumns.map((col) => (
                  <th
                    key={col}
                    className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider px-4 py-3"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody />
          </table>
        </div>
        <div className="p-6">
          <EmptyState
            icon={Settings}
            title="No Rules Configured"
            description={`Add ${activeTab.toLowerCase()} to define automated decision criteria and thresholds.`}
          />
        </div>
      </div>

      {/* Add Rule Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl mx-4 rounded-2xl bg-[#0a0f1e] border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#C4956A]" />
                <h3 className="text-lg font-semibold text-slate-900">Add New Rule</h3>
                <span className="text-xs text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full">
                  {activeTab}
                </span>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Rule Name
                  </label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Max Age Check"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#C4956A]/40"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe what this rule checks..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40 resize-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Condition Expression
                </label>
                <input
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  placeholder="e.g. applicant.age > threshold"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Threshold Value
                  </label>
                  <input
                    value={form.thresholdValue}
                    onChange={(e) => setForm({ ...form, thresholdValue: e.target.value })}
                    placeholder="e.g. 65"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    value={form.effectiveDate}
                    onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#C4956A]/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Apply to Products
                </label>
                <div className="flex flex-wrap gap-2">
                  {productOptions.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleProduct(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        form.products.includes(p)
                          ? "bg-[#C4956A]/15 text-[#C4956A] border-[#C4956A]/30"
                          : "bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-200"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Version Notes
                </label>
                <textarea
                  value={form.versionNotes}
                  onChange={(e) => setForm({ ...form, versionNotes: e.target.value })}
                  placeholder="Notes about this version of the rule..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#C4956A]/40 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4A574] to-[#8B6247] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
                Create Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
