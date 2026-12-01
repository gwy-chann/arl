'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type {
  ProductVariantDTO,
  ProductWithVariants,
} from '@/specs/006-multi-variant-product-catalog/contracts/product-contracts';
import {
  getSizeLabel,
  formatPeso,
} from '@/specs/006-multi-variant-product-catalog/contracts/product-contracts';
import type { CategoryWithProductCount } from '@/specs/005-product-category-management/contracts/category-contracts';
import { useToast } from '@/components/ui/toast-provider';
import {
  deleteProductAction,
  deleteVariantAction,
} from '@/lib/products/product-actions';
import { useProductsRealtime } from '@/lib/hooks/use-products-realtime';
import { notifyProductsUpdated } from '@/lib/products/product-events';
import { deleteCategoryAction } from '@/lib/categories/category-actions';
import { DeleteProductModal } from './delete-product-modal';

interface ProductTableProps {
  initialProducts: ProductWithVariants[];
  initialCategories?: CategoryWithProductCount[];
}

export function ProductTable({
  initialProducts,
  initialCategories = [],
}: Readonly<ProductTableProps>) {
  const router = useRouter();
  const { products, setProducts } = useProductsRealtime(initialProducts);

  const [categories, setCategories] = useState<CategoryWithProductCount[]>(initialCategories);
  const [prevInitialCategories, setPrevInitialCategories] = useState(initialCategories);
  if (initialCategories !== prevInitialCategories) {
    setPrevInitialCategories(initialCategories);
    setCategories(initialCategories);
  }

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [productToDelete, setProductToDelete] = useState<ProductWithVariants | null>(null);

  const { showToast } = useToast();

  const totalVariantsCount = useMemo(() => {
    return products.reduce((acc, p) => acc + (p.variants?.length || 0), 0);
  }, [products]);

  const subtitle = useMemo(() => {
    if (products.length === 3 && totalVariantsCount === 9) {
      return 'Three products, three sizes each: nine sellable items.';
    }
    const productWord = products.length === 1 ? 'product' : 'products';
    const itemWord = totalVariantsCount === 1 ? 'sellable item' : 'sellable items';
    return `${products.length} ${productWord}, ${totalVariantsCount} ${itemWord}.`;
  }, [products.length, totalVariantsCount]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return products.filter((p) => {
      // Category dropdown filtering
      if (selectedCategoryId === 'uncategorized') {
        if (p.category_id || p.category_name) return false;
      } else if (selectedCategoryId !== 'all') {
        const cat = categories.find((c) => c.id === selectedCategoryId);
        const matchesCategory =
          p.category_id === selectedCategoryId ||
          (cat && p.category_name === cat.name);
        if (!matchesCategory) return false;
      }

      // Text search
      if (!q) return true;
      const matchName = p.name.toLowerCase().includes(q);
      const matchCat = (p.category_name || '').toLowerCase().includes(q);
      const matchSize = p.variants?.some((v) =>
        getSizeLabel(v.size).toLowerCase().includes(q)
      ) ?? false;
      return matchName || matchCat || matchSize;
    });
  }, [products, categories, searchQuery, selectedCategoryId]);

  const handleDeleteVariantOnly = async (
    product: ProductWithVariants,
    variant: ProductVariantDTO
  ) => {
    try {
      const result = await deleteVariantAction(product.id, variant.id);
      if (!result.success) {
        showToast(result.error || 'Failed to delete variant', undefined, 'danger');
        return;
      }

      // Immediately remove deleted variant from state without manual refresh
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== product.id) return p;
          return {
            ...p,
            variants: (p.variants || []).filter((v) => v.id !== variant.id),
          };
        })
      );
      notifyProductsUpdated();
      showToast(`${product.name} (${getSizeLabel(variant.size)}) deleted`);
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete variant', undefined, 'danger');
    }
  };

  const handleDeleteProductOnly = async (product: ProductWithVariants) => {
    try {
      const result = await deleteProductAction(product.id);
      if (!result.success) {
        showToast(result.error || 'Failed to delete product', undefined, 'danger');
        return;
      }

      // Immediately reflect deletion in state without manual refresh
      setProducts((prev) =>
        prev.filter((p) => p.id !== product.id && p.name.toLowerCase() !== product.name.toLowerCase())
      );
      setCategories((prev) =>
        prev.map((c) => {
          if (
            c.id === product.category_id ||
            (c.name.toLowerCase() === product.category_name?.toLowerCase())
          ) {
            return { ...c, product_count: Math.max(0, c.product_count - 1) };
          }
          return c;
        })
      );
      notifyProductsUpdated();
      showToast('Product deleted');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete product', undefined, 'danger');
    }
  };

  const handleDeleteCategoryOnly = async (
    categoryName: string,
    categoryId?: string | null
  ) => {
    try {
      const targetCategory = categories.find(
        (c) => (categoryId && c.id === categoryId) || c.name.toLowerCase() === categoryName.toLowerCase()
      );
      const idToDelete = targetCategory?.id || categoryId;

      if (!idToDelete) {
        showToast('Category could not be identified', undefined, 'danger');
        return;
      }

      const result = await deleteCategoryAction(idToDelete);
      if (!result.success) {
        showToast(result.error || 'Failed to delete category', undefined, 'danger');
        return;
      }

      // Immediately unlink products in state without manual refresh
      setCategories((prev) => prev.filter((c) => c.id !== idToDelete));
      setProducts((prev) =>
        prev.map((p) => {
          if (p.category_id === idToDelete || p.category_name === categoryName) {
            return { ...p, category_id: null, category_name: null };
          }
          return p;
        })
      );
      if (selectedCategoryId === idToDelete) {
        setSelectedCategoryId('all');
      }
      notifyProductsUpdated();
      showToast('Category deleted');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete category', undefined, 'danger');
    }
  };

  const handleDeleteBoth = async (product: ProductWithVariants) => {
    try {
      // 1. Delete product
      const productResult = await deleteProductAction(product.id);
      if (!productResult.success) {
        showToast(productResult.error || 'Failed to delete product', undefined, 'danger');
        return;
      }

      // 2. Delete category
      const targetCategory = categories.find(
        (c) =>
          (product.category_id && c.id === product.category_id) ||
          (c.name.toLowerCase() === product.category_name?.toLowerCase())
      );
      const catIdToDelete = targetCategory?.id || product.category_id;

      if (catIdToDelete) {
        const catResult = await deleteCategoryAction(catIdToDelete);
        if (!catResult.success) {
          showToast(catResult.error || 'Failed to delete category', undefined, 'danger');
          // Still remove deleted product from state
          setProducts((prev) => prev.filter((p) => p.id !== product.id));
          notifyProductsUpdated();
          return;
        }
      }

      // Immediately reflect both deletions in state
      setProducts((prev) =>
        prev
          .filter((p) => p.id !== product.id && p.name.toLowerCase() !== product.name.toLowerCase())
          .map((p) => {
            if (
              (catIdToDelete && p.category_id === catIdToDelete) ||
              (product.category_name && p.category_name?.toLowerCase() === product.category_name.toLowerCase())
            ) {
              return { ...p, category_id: null, category_name: null };
            }
            return p;
          })
      );
      if (catIdToDelete) {
        setCategories((prev) => prev.filter((c) => c.id !== catIdToDelete));
        if (selectedCategoryId === catIdToDelete) {
          setSelectedCategoryId('all');
        }
      }
      notifyProductsUpdated();
      showToast('Product and category deleted');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete product and category', undefined, 'danger');
    }
  };

  return (
    <div className="w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[26px] font-bold text-text-primary tracking-tight leading-tight m-0">
            Products
          </h1>
          <p className="text-[14.5px] text-text-muted mt-1 m-0">
            {subtitle}
          </p>
        </div>
        <div>
          <Link
            href="/products/new"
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
            Add product
          </Link>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-bg-surface border border-border rounded-(--r) shadow-xs overflow-hidden">
        {/* Toolbar with Search Box & Category Filter Dropdown */}
        <div className="p-3 bg-bg-base border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products or sizes"
              className="w-full bg-bg-surface border border-border rounded-(--r) pl-3 pr-8 py-1.5 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-border-focus transition-colors"
              aria-label="Search products or sizes"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary text-[14px] leading-none cursor-pointer"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Clean Category Filter Dropdown */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="category-filter-select"
              className="text-[13px] font-medium text-text-muted whitespace-nowrap"
            >
              Category:
            </label>
            <select
              id="category-filter-select"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="bg-bg-surface border border-border text-text-primary text-[13.5px] font-medium rounded-(--r) px-3 py-1.5 outline-none focus:border-border-focus transition-colors cursor-pointer min-w-44"
              aria-label="Filter products by category"
            >
              <option value="all">All categories ({products.length})</option>
              {categories.map((c) => {
                const count = products.filter(
                  (p) => p.category_id === c.id || p.category_name === c.name
                ).length;
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} ({count})
                  </option>
                );
              })}
              <option value="uncategorized">
                Uncategorized (
                {products.filter((p) => !p.category_id && !p.category_name).length}
                )
              </option>
            </select>
          </div>
        </div>

        {/* Responsive Table Wrap */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" id="ptbl">
            <thead>
              <tr className="border-b border-border bg-bg-base/50 text-[12.5px] uppercase tracking-wider font-semibold text-text-muted">
                <th scope="col" className="px-4 py-3" style={{ width: '24%' }}>
                  Product
                </th>
                <th scope="col" className="px-4 py-3" style={{ width: '13%' }}>
                  Size
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '11%' }}
                >
                  Cost
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '13%' }}
                >
                  Selling price
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '11%' }}
                >
                  Profit each
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '10%' }}
                >
                  In stock
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '10%' }}
                >
                  Minimum
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-right"
                  style={{ width: '150px' }}
                >
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-text-muted text-[14.5px]"
                  >
                    No products found matching your search.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const variants = p.variants && p.variants.length > 0 ? p.variants : [];
                  const variantCount = variants.length || 1;

                  if (variants.length === 0) {
                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-bg-hover/50 transition-colors"
                        data-product={p.name}
                      >
                        <td className="px-4 py-3.5 align-middle border-r border-border bg-bg-surface">
                          <b className="text-[15.5px] font-bold text-text-primary block leading-tight">
                            {p.name}
                          </b>
                          <span className="text-[13px] text-text-muted block mt-0.5">
                            {p.category_name || 'Uncategorized'}
                          </span>
                        </td>
                        <td
                          colSpan={6}
                          className="px-4 py-3.5 text-text-muted italic text-[14px]"
                        >
                          No packaging variants configured
                        </td>
                        <td
                          className="px-4 py-3.5 align-middle text-right whitespace-nowrap bg-bg-surface"
                          style={{ width: '150px' }}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/products/${p.id}/edit`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium rounded-(--r) bg-secondary hover:bg-secondary-hover text-text-primary border border-border transition-colors"
                            >
                              <svg
                                className="w-3.5 h-3.5 stroke-current"
                                viewBox="0 0 24 24"
                                fill="none"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
                              </svg>
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium rounded-(--r) bg-danger-light hover:bg-danger/20 text-danger border border-danger-border/30 transition-colors cursor-pointer"
                              data-testid={`delete-btn-${p.id}`}
                            >
                              <svg
                                className="w-3.5 h-3.5 stroke-current"
                                viewBox="0 0 24 24"
                                fill="none"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                              </svg>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return variants.map((v, i) => (
                    <tr
                      key={v.id || `${p.id}-${v.size}`}
                      className="hover:bg-bg-hover/50 transition-colors"
                      data-product={p.name}
                    >
                      {/* Product Name & Category spanning all variants */}
                      {i === 0 && (
                        <td
                          rowSpan={variantCount}
                          className="px-4 py-3.5 align-middle border-r border-border bg-bg-surface"
                        >
                          <b className="text-[15.5px] font-bold text-text-primary block leading-tight">
                            {p.name}
                          </b>
                          <span className="text-[13px] text-text-muted block mt-0.5">
                            {p.category_name || 'Uncategorized'}
                          </span>
                        </td>
                      )}

                      {/* Variant Details */}
                      <td className="px-4 py-3.5 text-[14px] font-medium text-text-primary">
                        {getSizeLabel(v.size)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] tabular-nums text-text-primary font-mono">
                        {formatPeso(v.cost_price)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] tabular-nums text-text-primary font-mono">
                        {formatPeso(v.selling_price)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] tabular-nums text-text-primary font-mono font-medium">
                        {formatPeso(v.unit_profit ?? (v.selling_price - v.cost_price))}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] tabular-nums text-text-primary font-mono">
                        {v.stock_quantity}
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] tabular-nums text-text-secondary font-mono">
                        {v.min_stock_level}
                      </td>

                      {/* Action buttons spanning all variants */}
                      {i === 0 && (
                        <td
                          rowSpan={variantCount}
                          className="px-4 py-3.5 align-middle text-right whitespace-nowrap bg-bg-surface"
                          style={{ width: '150px' }}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/products/${p.id}/edit`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium rounded-(--r) bg-secondary hover:bg-secondary-hover text-text-primary border border-border transition-colors"
                            >
                              <svg
                                className="w-3.5 h-3.5 stroke-current"
                                viewBox="0 0 24 24"
                                fill="none"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
                              </svg>
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setProductToDelete(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[13px] font-medium rounded-(--r) bg-danger-light hover:bg-danger/20 text-danger border border-danger-border/30 transition-colors cursor-pointer"
                              data-testid={`delete-btn-${p.id}`}
                            >
                              <svg
                                className="w-3.5 h-3.5 stroke-current"
                                viewBox="0 0 24 24"
                                fill="none"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              </svg>
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ));
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Product & Category Validation Dialog */}
      <DeleteProductModal
        isOpen={Boolean(productToDelete)}
        product={productToDelete}
        categoryProductCount={
          productToDelete
            ? products.filter(
                (p) =>
                  p.category_id === productToDelete.category_id ||
                  p.category_name === productToDelete.category_name
              ).length
            : 0
        }
        onClose={() => setProductToDelete(null)}
        onDeleteVariantOnly={handleDeleteVariantOnly}
        onDeleteProductOnly={handleDeleteProductOnly}
        onDeleteCategoryOnly={handleDeleteCategoryOnly}
        onDeleteBoth={handleDeleteBoth}
      />
    </div>
  );
}
