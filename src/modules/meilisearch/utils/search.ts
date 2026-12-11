// Medusa 2.23 removed these from @medusajs/utils' SearchUtils; copied from Medusa 2.12 so the plugin loads on both.

export const indexTypes = {
  PRODUCTS: 'products',
}

export abstract class AbstractSearchService {
  static _isSearchService = true

  static isSearchService(obj: any) {
    return obj?.constructor?._isSearchService
  }

  abstract readonly isDefault: any

  protected readonly options_: Record<string, unknown>

  get options() {
    return this.options_
  }

  protected constructor(cradle: any, options: any) {
    this.options_ = options
  }
}
