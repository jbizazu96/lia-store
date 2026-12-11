"use client";

/*
  Search and filter bar for products.
*/

import {
  Search,
  Grid3x3,
  List,
} from "lucide-react";
import {useProductCategories} from "@/hooks/useProductCategories";
import {useStoreWording} from "@/hooks/useStoreWording";
import {categoryStoreKinds} from "@/config/storeKinds";

interface ProductFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  viewMode?: "grid" | "list";
  onViewModeChange?: (mode: "grid" | "list") => void;
}

export function ProductFilters({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  sort,
  onSortChange,
  viewMode = "grid",
  onViewModeChange,
}: ProductFiltersProps) {
  const wording = useStoreWording();
  const categories = useProductCategories();
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={`Search ${wording.items} by name, category...`}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-transparent text-base sm:text-sm"
          />
        </div>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 text-sm min-w-[140px]"
        >
          <option value="all">All Categories</option>
          {categories.filter((category) => categoryStoreKinds(category.storeKinds).includes(wording.kind)).map(
             (category) => (
            <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 text-sm min-w-[120px]"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="out_of_stock">{wording.outOfStock}</option>
          {wording.countsStock && <option value="low_stock">{wording.lowStock}</option>}
          <option value="image_issues">Image Issues</option>
        </select>

        <select value={sort} onChange={(event) => onSortChange(event.target.value)} className="min-w-[145px] rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:ring-2 focus:ring-orange-500">
          <option value="name">Name A–Z</option>{wording.countsStock && <><option value="stock_asc">{wording.stockLowFirst}</option><option value="stock_desc">{wording.stockHighFirst}</option></>}<option value="price_asc">Price: Low first</option><option value="price_desc">Price: High first</option><option value="updated_desc">Recently updated</option>
        </select>

        {/* View Toggle */}
        {onViewModeChange && (
          <div className="flex items-center gap-1 bg-gray-50 border border-gray-200 rounded-xl p-1">
            <button
              onClick={() => onViewModeChange("grid")}
              className={`p-2 rounded-lg transition ${
                viewMode === "grid"
                  ? "bg-white shadow-sm text-orange-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              aria-label="Grid view"
            >
              <Grid3x3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onViewModeChange("list")}
              className={`p-2 rounded-lg transition ${
                viewMode === "list"
                  ? "bg-white shadow-sm text-orange-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
