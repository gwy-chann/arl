'use client';

import React, { useState, useMemo } from 'react';
import type { InventoryVariant, StockHealthStatus } from '@/lib/inventory/types';
import { computeCapacityMeter } from '@/lib/inventory/capacity-meter';
import { useInventoryRealtime } from '@/lib/hooks/use-inventory-realtime';
import { CapacityMeter } from './capacity-meter';
import { StockStatusPill } from './stock-status-pill';
import { InventoryTabs } from './inventory-tabs';

interface InventoryTableProps {
  initialVariants: InventoryVariant[];
}

export function InventoryTable({ initialVariants }: Readonly<InventoryTableProps>) {
  const { variants } = useInventoryRealtime(initialVariants);
  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [sizeFilter, setSizeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockHealthStatus>('all');

  const productOptions = useMemo(() => {
    return Array.from(new Set(variants.map((v) => v.productName))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [variants]);

  const sizeOptions = useMemo(() => {
    return Array.from(new Set(variants.map((v) => v.sizeLabel))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [variants]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    productFilter !== 'all' ||
    sizeFilter !== 'all' ||
    statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setProductFilter('all');
    setSizeFilter('all');
    setStatusFilter('all');
  };

  const filteredVariants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return variants.filter((v) => {
      if (q) {
        const matchProduct = v.productName.toLowerCase().includes(q);
        const matchSize = v.sizeLabel.toLowerCase().includes(q) || v.size.toLowerCase().includes(q);
        const matchCategory = (v.categoryName || '').toLowerCase().includes(q);
        if (!matchProduct && !matchSize && !matchCategory) return false;
      }
      if (productFilter !== 'all' && v.productName !== productFilter) return false;
      if (sizeFilter !== 'all' && v.sizeLabel !== sizeFilter) return false;
      if (statusFilter !== 'all') {
        const evalResult = computeCapacityMeter(v.stockQuantity, v.minStockLevel);
        if (evalResult.status !== statusFilter) return false;
      }
      return true;
    });
  }, [variants, searchQuery, productFilter, sizeFilter, statusFilter]);

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="mb-4">
        <h1 className="text-[26px] font-bold text-text-primary tracking-tight leading-tight m-0">
          Inventory
        </h1>
        <p className="text-[14.5px] text-text-muted mt-1 m-0">
          Live stock for all nine variants. Sales deduct stock automatically.
        </p>
      </div>

      {/* Sub-Navigation Tabs */}
      <InventoryTabs activeTab="inventory" />

      {/* Main Table Card */}
      <div className="card bg-bg-surface border border-border rounded-(--r) shadow-xs overflow-hidden">
        {/* Search & Filter Toolbar */}
        <div className="toolbar p-3 bg-bg-base border-b border-border flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-55 max-w-sm">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product or size"
              className="w-full bg-bg-surface border border-border rounded-(--r) pl-3 pr-8 py-1.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-focus transition-colors"
              aria-label="Search product or size"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary text-[14px] leading-none"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            aria-label="Filter by product"
            className="bg-bg-surface border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="all">All products</option>
            {productOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            aria-label="Filter by size"
            className="bg-bg-surface border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="all">All sizes</option>
            {sizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | StockHealthStatus)}
            aria-label="Filter by status"
            className="bg-bg-surface border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value="all">All statuses</option>
            <option value="in-stock">In stock</option>
            <option value="getting-low">Getting low</option>
            <option value="low-stock">Low stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary bg-secondary hover:bg-secondary-hover border border-border rounded-(--r) transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Responsive Table */}
        <div className="tbl-wrap overflow-x-auto">
          <table id="itbl" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-bg-base/50 text-[12.5px] uppercase tracking-wider font-semibold text-text-muted">
                <th scope="col" className="px-4 py-3" style={{ width: '25%' }}>
                  Product
                </th>
                <th scope="col" className="px-4 py-3" style={{ width: '15%' }}>
                  Size
                </th>
                <th scope="col" className="px-4 py-3 text-right" style={{ width: '15%' }}>
                  In stock
                </th>
                <th scope="col" className="px-4 py-3 text-right" style={{ width: '15%' }}>
                  Minimum
                </th>
                <th scope="col" className="px-4 py-3" style={{ width: '20%' }}>
                  Level
                </th>
                <th scope="col" className="px-4 py-3" style={{ width: '15%' }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredVariants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-text-muted text-[14.5px]">
                    {searchQuery.trim()
                      ? `No variants match "${searchQuery}"`
                      : 'No variants match the selected filters.'}
                  </td>
                </tr>
              ) : (
                filteredVariants.map((v) => {
                  const evalResult = computeCapacityMeter(v.stockQuantity, v.minStockLevel);

                  return (
                    <tr
                      key={v.id}
                      data-s={`${v.productName} ${v.sizeLabel}`}
                      className="hover:bg-bg-hover transition-colors"
                    >
                      <td className="px-4 py-3.5 text-text-primary font-bold text-[15px]">
                        {v.productName}
                      </td>
                      <td className="px-4 py-3.5 text-text-secondary text-[14.5px]">
                        {v.sizeLabel}
                      </td>
                      <td className="num px-4 py-3.5 text-right font-bold text-[15px] text-text-primary">
                        {v.stockQuantity}
                      </td>
                      <td className="num px-4 py-3.5 text-right text-[14.5px] text-text-secondary">
                        {v.minStockLevel}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <CapacityMeter
                            percentage={evalResult.percentage}
                            isLow={evalResult.isLow}
                            ariaLabel={`${v.productName} ${v.sizeLabel} capacity`}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StockStatusPill
                          status={evalResult.status}
                          label={evalResult.statusLabel}
                          variant={evalResult.statusVariant}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
