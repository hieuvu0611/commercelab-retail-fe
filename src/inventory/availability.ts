import { LOW_STOCK_THRESHOLD, type StockState } from '@/types/inventory'

/** The state of a SKU with `available` units for sale. */
export function stateFromAvailable(available: number): StockState {
  if (available <= 0) return 'OUT'
  return available <= LOW_STOCK_THRESHOLD ? 'LOW' : 'IN_STOCK'
}
