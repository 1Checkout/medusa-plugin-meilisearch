import { createStep, StepResponse } from '@medusajs/workflows-sdk'
import { ContainerRegistrationKeys, Modules } from '@medusajs/utils'
import * as SearchUtils from '../../modules/meilisearch/utils/search'
import { MEILISEARCH_MODULE, MeiliSearchService } from '../../modules/meilisearch'

type StepInput = {
  variantId: string
}

export const deleteVariantStep = createStep('delete-variant', async ({ variantId }: StepInput, { container }) => {
  const queryService = container.resolve(ContainerRegistrationKeys.QUERY)
  const productModuleService = container.resolve(Modules.PRODUCT)
  const meilisearchService: MeiliSearchService = container.resolve(MEILISEARCH_MODULE)

  let productId: string | null = null

  try {
    const { data: variants } = await queryService.graph({
      entity: 'product_variant',
      fields: ['product_id'],
      filters: { id: variantId },
    })

    if (variants.length && variants[0].product_id) {
      productId = variants[0].product_id
    }
  } catch {
    // Variant might be deleted
  }

  if (!productId) {
    try {
      const [variant] = await productModuleService.listProductVariants(
        { id: variantId },
        { withDeleted: true, select: ['product_id'] },
      )
      if (variant?.product_id) {
        productId = variant.product_id
      }
    } catch {
      // Variant not found
    }
  }

  if (!productId) {
    return new StepResponse({ products: [] })
  }

  const productFields = await meilisearchService.getFieldsForType(SearchUtils.indexTypes.PRODUCTS)
  const productIndexes = await meilisearchService.getIndexesByType(SearchUtils.indexTypes.PRODUCTS)

  const { data: products } = await queryService.graph({
    entity: 'product',
    fields: productFields,
    filters: { id: productId },
  })

  await Promise.all(
    products.map(async (product) => {
      if (!product.status || product.status === 'published') {
        await Promise.all(productIndexes.map((indexKey) => meilisearchService.addDocuments(indexKey, [product])))
      } else {
        await Promise.all(productIndexes.map((indexKey) => meilisearchService.deleteDocument(indexKey, product.id)))
      }
    }),
  )

  return new StepResponse({
    products,
  })
})
