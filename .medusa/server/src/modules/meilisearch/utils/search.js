"use strict";
// Medusa 2.23 removed these from @medusajs/utils' SearchUtils; copied from Medusa 2.12 so the plugin loads on both.
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbstractSearchService = exports.indexTypes = void 0;
exports.indexTypes = {
    PRODUCTS: 'products',
};
class AbstractSearchService {
    static isSearchService(obj) {
        return obj?.constructor?._isSearchService;
    }
    get options() {
        return this.options_;
    }
    constructor(cradle, options) {
        this.options_ = options;
    }
}
exports.AbstractSearchService = AbstractSearchService;
AbstractSearchService._isSearchService = true;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2VhcmNoLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vLi4vLi4vLi4vc3JjL21vZHVsZXMvbWVpbGlzZWFyY2gvdXRpbHMvc2VhcmNoLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7QUFBQSxvSEFBb0g7OztBQUV2RyxRQUFBLFVBQVUsR0FBRztJQUN4QixRQUFRLEVBQUUsVUFBVTtDQUNyQixDQUFBO0FBRUQsTUFBc0IscUJBQXFCO0lBR3pDLE1BQU0sQ0FBQyxlQUFlLENBQUMsR0FBUTtRQUM3QixPQUFPLEdBQUcsRUFBRSxXQUFXLEVBQUUsZ0JBQWdCLENBQUE7SUFDM0MsQ0FBQztJQU1ELElBQUksT0FBTztRQUNULE9BQU8sSUFBSSxDQUFDLFFBQVEsQ0FBQTtJQUN0QixDQUFDO0lBRUQsWUFBc0IsTUFBVyxFQUFFLE9BQVk7UUFDN0MsSUFBSSxDQUFDLFFBQVEsR0FBRyxPQUFPLENBQUE7SUFDekIsQ0FBQzs7QUFqQkgsc0RBa0JDO0FBakJRLHNDQUFnQixHQUFHLElBQUksQ0FBQSJ9