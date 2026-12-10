import z from 'zod';
import { SearchResponse } from 'meilisearch';
import { MedusaRequest, MedusaResponse } from '@medusajs/framework';
export declare const StoreSearchCategoriesSchema: z.ZodObject<{
    query: z.ZodString;
    limit: z.ZodDefault<z.ZodNumber>;
    offset: z.ZodDefault<z.ZodNumber>;
    language: z.ZodOptional<z.ZodString>;
    semanticSearch: z.ZodDefault<z.ZodBoolean>;
    semanticRatio: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    semanticSearch: boolean;
    semanticRatio: number;
    offset: number;
    limit: number;
    query: string;
    language?: string | undefined;
}, {
    query: string;
    language?: string | undefined;
    semanticSearch?: boolean | undefined;
    semanticRatio?: number | undefined;
    offset?: number | undefined;
    limit?: number | undefined;
}>;
export type StoreSearchCategoriesParams = z.infer<typeof StoreSearchCategoriesSchema>;
export type CategoriesHitsResponse = SearchResponse & {
    hybridSearch?: boolean;
    semanticRatio?: number;
};
export declare function GET(req: MedusaRequest<any, StoreSearchCategoriesParams>, res: MedusaResponse<CategoriesHitsResponse>): Promise<void>;
//# sourceMappingURL=route.d.ts.map