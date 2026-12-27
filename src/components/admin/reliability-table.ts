export const STACKED_TABLE = {
  table: 'block w-full text-left @2xl:table',
  head: 'sr-only @2xl:not-sr-only @2xl:table-header-group',
  headCell: 'py-2 pr-4 align-bottom',
  body: 'block @2xl:table-row-group',
  row: 'block py-4 hover:bg-transparent @2xl:table-row @2xl:py-0 @2xl:hover:bg-paper-2',
  rowHead:
    'block px-0 align-top font-semibold text-ink @2xl:table-cell @2xl:py-3 @2xl:pl-3 @2xl:pr-4',
  cell: 'mt-2 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 px-0 align-top before:text-sm before:text-muted before:content-[attr(data-label)] @2xl:mt-0 @2xl:table-cell @2xl:py-3 @2xl:pr-4 @2xl:before:content-none',
}
