'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import type {
  ProductVariantDTO,
  ProductWithVariants,
} from '@/specs/006-multi-variant-product-catalog/contracts/product-contracts';
import {
  formatPeso,
  getSizeLabel,
} from '@/specs/006-multi-variant-product-catalog/contracts/product-contracts';

type DeleteDecision = 'variant-only' | 'product-only' | 'category-only' | 'both';
type ModalStep = 'choose' | 'select-variant' | 'confirm';

interface DeleteProductModalProps {
  isOpen: boolean;
  product: ProductWithVariants | null;
  categoryProductCount?: number;
  onClose: () => void;
  onDeleteVariantOnly: (
    product: ProductWithVariants,
    variant: ProductVariantDTO
  ) => Promise<void>;
  onDeleteProductOnly: (product: ProductWithVariants) => Promise<void>;
  onDeleteCategoryOnly: (categoryName: string, categoryId?: string | null) => Promise<void>;
  onDeleteBoth: (product: ProductWithVariants) => Promise<void>;
}

interface ConfirmCopy {
  headline: string;
  description: string;
  confirmLabel: string;
}

function formatLinkedProductsClause(categoryProductCount: number): string {
  if (categoryProductCount <= 1) return '';
  const otherCount = categoryProductCount - 1;
  const noun = otherCount === 1 ? 'product' : 'products';
  return ` and ${otherCount} other linked ${noun}`;
}

function getDeleteConfirmCopy(
  pendingAction: DeleteDecision | null,
  productName: string,
  hasCategory: boolean,
  categoryName: string,
  categoryProductCount: number,
  variantCount: number,
  selectedVariant: ProductVariantDTO | null
): ConfirmCopy {
  switch (pendingAction) {
    case 'variant-only': {
      const sizeLabel = selectedVariant ? getSizeLabel(selectedVariant.size) : '';
      return {
        headline: `Are you sure you want to delete ${productName} (${sizeLabel})?`,
        description:
          variantCount <= 1
            ? `This removes the last packaging variant (${sizeLabel}) from ${productName}. The product record will remain with no variants configured.`
            : `This permanently removes only the ${sizeLabel} variant of ${productName}. All other packaging sizes will remain in the catalog.`,
        confirmLabel: 'Yes, delete variant',
      };
    }
    case 'product-only':
      return {
        headline: `Are you sure you want to delete ${productName}?`,
        description: hasCategory
          ? `This permanently removes ${productName} and all of its packaging sizes. The category "${categoryName}" will remain in the system.`
          : `This permanently removes ${productName} and all of its packaging sizes from the catalog.`,
        confirmLabel: 'Yes, delete product',
      };
    case 'category-only': {
      const linkedClause = formatLinkedProductsClause(categoryProductCount);
      return {
        headline: `Are you sure you want to delete the category "${categoryName}"?`,
        description: `This permanently deletes "${categoryName}". ${productName}${linkedClause} will become uncategorized.`,
        confirmLabel: 'Yes, delete category',
      };
    }
    case 'both':
      return {
        headline: `Are you sure you want to delete ${productName} and "${categoryName}"?`,
        description: `This permanently removes ${productName} (including all packaging sizes) and deletes the category "${categoryName}".`,
        confirmLabel: 'Yes, delete both',
      };
    default:
      return {
        headline: `Are you sure you want to delete ${productName}?`,
        description: 'This action cannot be undone.',
        confirmLabel: 'Yes, delete',
      };
  }
}

function getDeleteModalTitle(step: ModalStep, productName: string): string {
  if (step === 'select-variant') {
    return `Select variant of ${productName} to delete`;
  }
  if (step === 'confirm') {
    return 'Confirm Deletion';
  }
  return `Delete ${productName}?`;
}

export function DeleteProductModal(props: Readonly<DeleteProductModalProps>) {
  if (!props.isOpen || !props.product) return null;

  return (
    <DeleteProductModalInner
      key={props.product.id}
      {...props}
      product={props.product}
    />
  );
}

interface DeleteProductModalInnerProps extends Omit<DeleteProductModalProps, 'product'> {
  product: ProductWithVariants;
}

function DeleteProductModalInner({
  isOpen,
  product,
  categoryProductCount = 1,
  onClose,
  onDeleteVariantOnly,
  onDeleteProductOnly,
  onDeleteCategoryOnly,
  onDeleteBoth,
}: Readonly<DeleteProductModalInnerProps>) {
  const [step, setStep] = useState<ModalStep>('choose');
  const [pendingAction, setPendingAction] = useState<DeleteDecision | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hasCategory = Boolean(product.category_name || product.category_id);
  const categoryName = product.category_name || 'Uncategorized';
  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;

  const handleClose = () => {
    if (isDeleting) return;
    setStep('choose');
    setPendingAction(null);
    setSelectedVariant(null);
    onClose();
  };

  const openConfirmation = (decision: DeleteDecision, variant: ProductVariantDTO | null = null) => {
    setPendingAction(decision);
    setSelectedVariant(variant);
    setStep('confirm');
  };

  const handleConfirmDelete = async () => {
    if (!pendingAction) return;

    try {
      setIsDeleting(true);
      if (pendingAction === 'variant-only' && selectedVariant) {
        await onDeleteVariantOnly(product, selectedVariant);
      } else if (pendingAction === 'product-only') {
        await onDeleteProductOnly(product);
      } else if (pendingAction === 'category-only') {
        await onDeleteCategoryOnly(categoryName, product.category_id);
      } else if (pendingAction === 'both') {
        await onDeleteBoth(product);
      }
      setStep('choose');
      setPendingAction(null);
      setSelectedVariant(null);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmCopy = getDeleteConfirmCopy(
    pendingAction,
    product.name,
    hasCategory,
    categoryName,
    categoryProductCount,
    variants.length,
    selectedVariant
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={getDeleteModalTitle(step, product.name)}
      maxWidth="md"
    >
      <div className="flex flex-col gap-4">
        {/* STEP 1: Choose what to delete */}
        {step === 'choose' && (
          <div className="flex flex-col gap-4">
            {hasCategory ? (
              <p className="text-[13.5px] text-text-muted m-0 leading-relaxed">
                <strong className="text-text-primary font-semibold">{product.name}</strong> is in category{' '}
                <span className="font-semibold text-text-primary">
                  &ldquo;{categoryName}&rdquo;
                </span>
                {categoryProductCount > 1 && (
                  <span> ({categoryProductCount} products in this category)</span>
                )}. Please choose what you want to delete:
              </p>
            ) : (
              <p className="text-[13.5px] text-text-muted m-0 leading-relaxed">
                Please choose what you want to delete for{' '}
                <strong className="text-text-primary font-semibold">{product.name}</strong>:
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              {/* Option 0: Delete a variant only */}
              {hasVariants && (
                <button
                  type="button"
                  onClick={() => setStep('select-variant')}
                  disabled={isDeleting}
                  className="w-full text-left p-3.5 rounded-(--r) border border-border bg-bg-surface hover:bg-bg-hover hover:border-border-focus transition-all cursor-pointer group disabled:opacity-50"
                  data-testid="delete-variant-only-btn"
                >
                  <div>
                    <div className="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">
                      Delete a variant only
                    </div>
                    <p className="text-[12.5px] text-text-muted m-0 mt-0.5">
                      Remove a single packaging size from{' '}
                      <strong className="text-text-secondary">{product.name}</strong> ({variants.length}{' '}
                      {variants.length === 1 ? 'variant' : 'variants'} available).
                    </p>
                  </div>
                </button>
              )}

              {/* Option 1: Delete product only */}
              <button
                type="button"
                onClick={() => openConfirmation('product-only')}
                disabled={isDeleting}
                className="w-full text-left p-3.5 rounded-(--r) border border-border bg-bg-surface hover:bg-bg-hover hover:border-border-focus transition-all cursor-pointer group disabled:opacity-50"
                data-testid="delete-product-only-btn"
              >
                <div>
                  <div className="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">
                    Delete product only
                  </div>
                  <p className="text-[12.5px] text-text-muted m-0 mt-0.5">
                    {hasCategory ? (
                      <>
                        Removes only <strong className="text-text-secondary">{product.name}</strong> and all its sizes. The category &ldquo;{categoryName}&rdquo; remains in the system.
                      </>
                    ) : (
                      <>
                        Removes <strong className="text-text-secondary">{product.name}</strong> and all of its packaging sizes from the catalog.
                      </>
                    )}
                  </p>
                </div>
              </button>

              {/* Option 2: Delete category only */}
              {hasCategory && (
                <button
                  type="button"
                  onClick={() => openConfirmation('category-only')}
                  disabled={isDeleting}
                  className="w-full text-left p-3.5 rounded-(--r) border border-border bg-bg-surface hover:bg-bg-hover hover:border-border-focus transition-all cursor-pointer group disabled:opacity-50"
                  data-testid="delete-category-only-btn"
                >
                  <div>
                    <div className="text-sm font-semibold text-text-primary group-hover:text-accent transition-colors">
                      Delete category only
                    </div>
                    <p className="text-[12.5px] text-text-muted m-0 mt-0.5">
                      Deletes category &ldquo;{categoryName}&rdquo;. <strong className="text-text-secondary">{product.name}</strong> and any linked products become uncategorized.
                    </p>
                  </div>
                </button>
              )}

              {/* Option 3: Delete both product and category */}
              {hasCategory && (
                <button
                  type="button"
                  onClick={() => openConfirmation('both')}
                  disabled={isDeleting}
                  className="w-full text-left p-3.5 rounded-(--r) border border-danger-border/40 bg-danger-light/30 hover:bg-danger-light hover:border-danger-border transition-all cursor-pointer group disabled:opacity-50"
                  data-testid="delete-both-btn"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-danger">
                        Delete both product and category
                      </div>
                      <p className="text-[12.5px] text-danger/80 m-0 mt-0.5">
                        Removes <strong className="font-semibold">{product.name}</strong> and permanently deletes the category &ldquo;{categoryName}&rdquo;.
                      </p>
                    </div>
                    <span className="shrink-0 text-danger font-bold text-base">
                      &times;
                    </span>
                  </div>
                </button>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-border mt-1">
              <button
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
                className="px-4 py-2 rounded-(--r) bg-secondary hover:bg-secondary-hover text-text-primary border border-border text-[13.5px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Pick a specific variant to delete */}
        {step === 'select-variant' && (
          <div className="flex flex-col gap-4">
            <p className="text-[13.5px] text-text-muted m-0 leading-relaxed">
              Choose which packaging size of{' '}
              <strong className="text-text-primary font-semibold">{product.name}</strong> you want to remove:
            </p>

            <div className="flex flex-col gap-2">
              {variants.map((variant) => (
                <button
                  key={variant.id || `${product.id}-${variant.size}`}
                  type="button"
                  onClick={() => openConfirmation('variant-only', variant)}
                  disabled={isDeleting}
                  className="w-full text-left p-3.5 rounded-(--r) border border-border bg-bg-surface hover:bg-danger-light/30 hover:border-danger-border/50 transition-all cursor-pointer group disabled:opacity-50"
                  data-testid={`select-variant-delete-${variant.size}`}
                >
                  <div>
                    <div className="text-sm font-semibold text-text-primary group-hover:text-danger transition-colors">
                      {getSizeLabel(variant.size)}
                    </div>
                    <div className="text-[12.5px] text-text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>Price: {formatPeso(variant.selling_price)}</span>
                      <span>In stock: {variant.stock_quantity}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border mt-1">
              <button
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
                className="px-4 py-2 rounded-(--r) bg-secondary hover:bg-secondary-hover text-text-primary border border-border text-[13.5px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Final "Are you sure?" validation confirmation for ALL decisions */}
        {step === 'confirm' && (
          <div className="flex flex-col gap-4" data-testid="delete-confirm-step">
            <div className="rounded-(--r) border border-danger-border/40 bg-danger-light/30 p-4 flex items-start gap-3">
              <svg
                className="w-5 h-5 text-danger shrink-0 mt-0.5 stroke-current"
                viewBox="0 0 24 24"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-text-primary m-0 leading-snug">
                  {confirmCopy.headline}
                </p>
                <p className="text-[13px] text-text-secondary m-0 leading-relaxed">
                  {confirmCopy.description}
                </p>
                <p className="text-xs text-danger font-medium m-0 mt-1">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
                className="px-4 py-2 rounded-(--r) bg-secondary hover:bg-secondary-hover text-text-primary border border-border text-[13.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-(--r) bg-danger hover:bg-danger-hover text-text-light text-[13.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                data-testid="confirm-delete-btn"
              >
                {isDeleting ? 'Deleting...' : confirmCopy.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
