/**
 * Inventory Stock Contracts & Validation Schemas
 * Feature: ARL-13 (008-stock-movement-ledger)
 */

export * from '../../specs/008-stock-movement-ledger/contracts/stock-contracts.ts';

export interface StockPrioritizableVariant {
  stock_quantity: number;
  min_stock_level: number;
  is_low_stock: boolean;
}

/**
 * Moves out-of-stock and low-stock variants to the top of the list for Stock In.
 * Priority order:
 * 1. Out of stock (stock_quantity === 0)
 * 2. Low stock (stock_quantity > 0 && stock_quantity <= min_stock_level), lowest stock first
 * 3. Healthy stock, preserving original catalog order
 */
export function prioritizeLowStockVariants<T extends StockPrioritizableVariant>(
  variants: readonly T[]
): T[] {
  return variants
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aOut = a.item.stock_quantity === 0;
      const bOut = b.item.stock_quantity === 0;
      if (aOut !== bOut) return aOut ? -1 : 1;

      const aLow = a.item.is_low_stock;
      const bLow = b.item.is_low_stock;
      if (aLow !== bLow) return aLow ? -1 : 1;

      if (aLow && bLow && a.item.stock_quantity !== b.item.stock_quantity) {
        return a.item.stock_quantity - b.item.stock_quantity;
      }

      return a.index - b.index;
    })
    .map(({ item }) => item);
}
