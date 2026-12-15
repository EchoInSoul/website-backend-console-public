import {
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  tableFeatures,
} from '@tanstack/react-table'

export const tanstackDataTableFeatures = tableFeatures({
  rowSelectionFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
})
