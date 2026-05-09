"use client";

import { useState } from "react";
import {
  Package,
  Plus,
  Search,
  Filter,
  X,
  PackagePlus,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";

const productTypes = ["Term", "Whole", "Endowment", "ULIP", "Health"];
const statusOptions = ["Active", "Draft"];

const tableColumns = [
  "Product ID",
  "Product Name",
  "Type",
  "Status",
  "Min/Max Sum Assured",
  "Age Range",
  "Premium Range",
  "Rules Count",
  "Actions",
];

interface ProductForm {
  name: string;
  type: string;
  description: string;
  minSumAssured: string;
  maxSumAssured: string;
  minAge: string;
  maxAge: string;
  minTerm: string;
  maxTerm: string;
  medicalRequirements: string;
  eligibilityRules: string;
  active: boolean;
}

const emptyForm: ProductForm = {
  name: "",
  type: "",
  description: "",
  minSumAssured: "",
  maxSumAssured: "",
  minAge: "",
  maxAge: "",
  minTerm: "",
  maxTerm: "",
  medicalRequirements: "",
  eligibilityRules: "",
  active: true,
};

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Products & Packages</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure insurance products, eligibility criteria, and coverage parameters
        </p>
      </div>

      {/* Action bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <button
          onClick={() => {
            setForm(emptyForm);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>

        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
          />
        </div>

        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-10 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#6366F1]/40"
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-slate-50 backdrop-blur-sm border border-slate-200 overflow-hidden">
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
            icon={Package}
            title="No Products Configured"
            description="Create insurance products to define coverage options, eligibility rules, and premium structures."
          />
        </div>
      </div>

      {/* Add Product Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl mx-4 rounded-2xl bg-[#0a0f1e] border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <PackagePlus className="w-5 h-5 text-[#6366F1]" />
                <h3 className="text-lg font-semibold text-slate-900">Add New Product</h3>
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
                    Product Name
                  </label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Term Life Shield"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 appearance-none focus:outline-none focus:border-[#6366F1]/40"
                  >
                    <option value="">Select Type</option>
                    {productTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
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
                  placeholder="Product description..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Min Sum Assured
                  </label>
                  <input
                    type="number"
                    value={form.minSumAssured}
                    onChange={(e) => setForm({ ...form, minSumAssured: e.target.value })}
                    placeholder="e.g. 500000"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Max Sum Assured
                  </label>
                  <input
                    type="number"
                    value={form.maxSumAssured}
                    onChange={(e) => setForm({ ...form, maxSumAssured: e.target.value })}
                    placeholder="e.g. 50000000"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">Min Age</label>
                  <input
                    type="number"
                    value={form.minAge}
                    onChange={(e) => setForm({ ...form, minAge: e.target.value })}
                    placeholder="18"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">Max Age</label>
                  <input
                    type="number"
                    value={form.maxAge}
                    onChange={(e) => setForm({ ...form, maxAge: e.target.value })}
                    placeholder="65"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Min Term (yrs)
                  </label>
                  <input
                    type="number"
                    value={form.minTerm}
                    onChange={(e) => setForm({ ...form, minTerm: e.target.value })}
                    placeholder="5"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                    Max Term (yrs)
                  </label>
                  <input
                    type="number"
                    value={form.maxTerm}
                    onChange={(e) => setForm({ ...form, maxTerm: e.target.value })}
                    placeholder="30"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Medical Requirements
                </label>
                <textarea
                  value={form.medicalRequirements}
                  onChange={(e) => setForm({ ...form, medicalRequirements: e.target.value })}
                  placeholder="Define medical examination requirements..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40 resize-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500 font-medium mb-1.5 block">
                  Eligibility Rules
                </label>
                <textarea
                  value={form.eligibilityRules}
                  onChange={(e) => setForm({ ...form, eligibilityRules: e.target.value })}
                  placeholder="Define eligibility criteria..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#6366F1]/40 resize-none"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <div className="text-sm text-slate-900 font-medium">Product Status</div>
                  <div className="text-xs text-slate-500">
                    {form.active ? "Active - available for new applications" : "Draft - not yet available"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, active: !form.active })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    form.active ? "bg-emerald-500" : "bg-slate-600"
                  }`}
                >
                  <div
                    className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                    style={{ transform: form.active ? "translateX(22px)" : "translateX(2px)" }}
                  />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4338CA] text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity">
                Create Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
