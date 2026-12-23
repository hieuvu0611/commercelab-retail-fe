export interface Paged<T> {
  items: T[]
  total: number
  pageCount: number
}

export function toPaged<T>(items: T[], metadata?: { total: number; pageCount: number }): Paged<T> {
  return { items, total: metadata?.total ?? items.length, pageCount: metadata?.pageCount ?? 1 }
}
