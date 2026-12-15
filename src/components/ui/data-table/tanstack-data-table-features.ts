import {
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table'

export const tanstackDataTableFeatures = tableFeatures({
  rowSelectionFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
})
