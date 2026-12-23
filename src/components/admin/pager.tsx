interface PagerProps {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function Pager({ page, pageCount, onPageChange }: PagerProps) {
  if (pageCount <= 1) return null
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-sm">
      <button type="button" className="btn btn-secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pageCount}
      </span>
      <button type="button" className="btn btn-secondary" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}
