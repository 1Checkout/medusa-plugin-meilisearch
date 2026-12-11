import { createStep, StepResponse } from '@medusajs/workflows-sdk'
import { ContainerRegistrationKeys } from '@medusajs/utils'
import * as SearchUtils from '../../modules/meilisearch/utils/search'
import { ProductDTO, RemoteQueryFilters } from '@medusajs/types'
import { MEILISEARCH_MODULE, MeiliSearchService } from '../../modules/meilisearch'

export type StepInput = {
  filters?: RemoteQueryFilters<'product'>
  batchSize?: number
}

export const syncProductsStep = createStep(
  'sync-products',
  async ({ filters, batchSize = 5000 }: StepInput, { container }) => {
    const queryService = container.resolve(ContainerRegistrationKeys.QUERY)
    const meilisearchService: MeiliSearchService = container.resolve(MEILISEARCH_MODULE)

    const productFields = await meilisearchService.getFieldsForType(SearchUtils.indexTypes.PRODUCTS)
    const productIndexes = await meilisearchService.getIndexesByType(SearchUtils.indexTypes.PRODUCTS)

    const allProductIds: ProductDTO[] = []

    // Keyset pagination by id (ASC). OFFSET paging re-scans and discards every
    // preceding row on each batch (O(n²)) and is fatal on a multi-million-row
    // catalog; seeking by `id > lastId` keeps each batch a bounded index range
    // scan, so the full sync stays linear and completes in a predictable time.
    let lastId: string | undefined = undefined
    let hasMore = true

    while (hasMore) {
      const { data: products } = await queryService.graph({
        entity: 'product',
        fields: productFields,
        filters: {
          status: 'published',
          ...filters,
          ...(lastId ? { id: { $gt: lastId } } : {}),
        } as RemoteQueryFilters<'product'>,
        pagination: {
          take: batchSize,
          order: { id: 'ASC' },
        },
      })

      if (products.length === 0) {
        hasMore = false
        break
      }

      await Promise.all(productIndexes.map((index) => meilisearchService.addDocuments(index, products)))

      allProductIds.push(...products.map((p) => p.id))
      lastId = products[products.length - 1].id

      if (products.length < batchSize) {
        hasMore = false
      }
    }

    const validProductIds = new Set(allProductIds)
    const productsToDelete = new Set<string>()

    for (const index of productIndexes) {
      let indexOffset = 0
      let hasMoreIndexed = true

      while (hasMoreIndexed) {
        const indexedResult = await meilisearchService.search(index, '', {
          attributesToRetrieve: ['id'],
          paginationOptions: {
            offset: indexOffset,
            limit: batchSize,
          },
        })

        if (indexedResult.hits.length === 0) {
          hasMoreIndexed = false
          break
        }

        indexedResult.hits.forEach((hit) => {
          if (!validProductIds.has(hit.id)) {
            productsToDelete.add(hit.id)
          }
        })

        indexOffset += batchSize

        if (indexedResult.hits.length < batchSize) {
          hasMoreIndexed = false
        }
      }
    }

    if (productsToDelete.size > 0) {
      const orphanedIds = Array.from(productsToDelete)

      for (let i = 0; i < orphanedIds.length; i += batchSize) {
        const batch = orphanedIds.slice(i, i + batchSize)
        await Promise.all(productIndexes.map((index) => meilisearchService.deleteDocuments(index, batch)))
      }
    }

    return new StepResponse({
      totalProcessed: allProductIds.length,
      totalDeleted: productsToDelete.size,
    })
  },
)
