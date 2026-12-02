'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CustomerWithRollup } from '@/lib/customers/customer-contracts';
import { filterCustomers, formatCustomerBalance } from '@/lib/customers/customer-service';

type BalanceFilter = 'all' | 'with_balance' | 'no_balance';
type PurchaseFilter = 'all' | 'with_purchases' | 'no_purchases';
type CustomerSort = 'name_asc' | 'name_desc' | 'balance_desc' | 'purchases_desc';

interface CustomerTableProps {
  initialCustomers: CustomerWithRollup[];
}

export function CustomerTable({ initialCustomers }: Readonly<CustomerTableProps>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>('all');
  const [purchaseFilter, setPurchaseFilter] = useState<PurchaseFilter>('all');
  const [sortBy, setSortBy] = useState<CustomerSort>('name_asc');
  const router = useRouter();

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    balanceFilter !== 'all' ||
    purchaseFilter !== 'all' ||
    sortBy !== 'name_asc';

  const handleResetFilters = () => {
    setSearchQuery('');
    setBalanceFilter('all');
    setPurchaseFilter('all');
    setSortBy('name_asc');
  };

  const filteredCustomers = useMemo(() => {
    const searched = filterCustomers(initialCustomers, searchQuery);

    const filtered = searched.filter((c) => {
      if (balanceFilter === 'with_balance' && c.debt_balance <= 0) return false;
      if (balanceFilter === 'no_balance' && c.debt_balance > 0) return false;
      if (purchaseFilter === 'with_purchases' && c.purchase_count <= 0) return false;
      if (purchaseFilter === 'no_purchases' && c.purchase_count > 0) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'balance_desc') {
        return b.debt_balance - a.debt_balance || a.name.localeCompare(b.name);
      }
      if (sortBy === 'purchases_desc') {
        return b.purchase_count - a.purchase_count || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [initialCustomers, searchQuery, balanceFilter, purchaseFilter, sortBy]);

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[26px] font-bold text-text-primary tracking-tight leading-tight m-0">
            Customers
          </h1>
          <p className="text-[14.5px] text-text-muted mt-1 m-0">
            Your regular buyers and what they owe.
          </p>
        </div>
        <div>
          <Link
            href="/customers/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-(--r) bg-primary hover:bg-primary-hover text-text-light font-medium text-[14px] shadow-xs transition-colors"
          >
            <svg
              className="w-4 h-4 stroke-current"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add customer
          </Link>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-bg-surface border border-border rounded-(--r) shadow-xs overflow-hidden">
        {/* Toolbar with Search Input & Filters */}
        <div className="p-3.5 sm:p-4 border-b border-border bg-bg-surface flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-55 max-w-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, contact, or address"
              aria-label="Search name, contact, or address"
              className="w-full pl-9 pr-3 py-1.5 text-[14px] bg-bg-input text-text-primary border border-border rounded-(--r) focus:outline-hidden focus:border-border-focus transition-colors placeholder:text-text-muted"
            />
          </div>

          <select
            value={balanceFilter}
            onChange={(e) => setBalanceFilter(e.target.value as BalanceFilter)}
            aria-label="Filter by balance"
            className="bg-bg-input border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-hidden focus:border-border-focus cursor-pointer"
          >
            <option value="all">All balances</option>
            <option value="with_balance">With balance</option>
            <option value="no_balance">No balance</option>
          </select>

          <select
            value={purchaseFilter}
            onChange={(e) => setPurchaseFilter(e.target.value as PurchaseFilter)}
            aria-label="Filter by purchases"
            className="bg-bg-input border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-hidden focus:border-border-focus cursor-pointer"
          >
            <option value="all">All purchases</option>
            <option value="with_purchases">Has purchases</option>
            <option value="no_purchases">No purchases</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CustomerSort)}
            aria-label="Sort customers"
            className="bg-bg-input border border-border text-text-primary rounded-(--r) text-[14px] px-3 py-1.5 focus:outline-hidden focus:border-border-focus cursor-pointer"
          >
            <option value="name_asc">Sort: Name (A–Z)</option>
            <option value="name_desc">Sort: Name (Z–A)</option>
            <option value="balance_desc">Sort: Highest balance</option>
            <option value="purchases_desc">Sort: Most purchases</option>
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

        {/* Responsive Table / Cards */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px] border-collapse">
            <thead className="bg-bg-muted border-b border-border text-text-muted text-[12px] uppercase font-semibold tracking-wider">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Contact
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Address
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">
                  Purchases
                </th>
                <th scope="col" className="px-4 py-3 font-semibold text-right">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-text-muted">
                    <p className="font-semibold text-text-primary text-[15px] mb-1">
                      No matching customers
                    </p>
                    <p className="text-[13.5px]">
                      {hasActiveFilters
                        ? 'No customer records matched the current search or filters.'
                        : 'No customers registered yet. Click "Add customer" to get started.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const bal = formatCustomerBalance(customer.debt_balance);
                  return (
                    <tr
                      key={customer.id}
                      onClick={() => router.push(`/customers/${customer.id}`)}
                      className="cursor-pointer hover:bg-bg-hover transition-colors group"
                      tabIndex={0}
                      role="button"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          router.push(`/customers/${customer.id}`);
                        }
                      }}
                    >
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-text-primary group-hover:text-primary transition-colors">
                          {customer.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-text-secondary whitespace-nowrap">
                        {customer.phone}
                      </td>
                      <td className="px-4 py-3.5 text-text-muted max-w-xs truncate">
                        {customer.address || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-text-secondary">
                        {customer.purchase_count}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {bal.isIndebted ? (
                          <span className="text-danger font-semibold tabular-nums">
                            {bal.formatted}
                          </span>
                        ) : (
                          <span className="text-text-muted">-</span>
                        )}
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
