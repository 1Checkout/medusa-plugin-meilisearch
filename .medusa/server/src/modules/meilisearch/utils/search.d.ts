export declare const indexTypes: {
    PRODUCTS: string;
};
export declare abstract class AbstractSearchService {
    static _isSearchService: boolean;
    static isSearchService(obj: any): any;
    abstract readonly isDefault: any;
    protected readonly options_: Record<string, unknown>;
    get options(): Record<string, unknown>;
    protected constructor(cradle: any, options: any);
}
//# sourceMappingURL=search.d.ts.map