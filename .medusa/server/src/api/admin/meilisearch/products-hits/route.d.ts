import z from 'zod';
import { SearchResponse } from 'meilisearch';
import { MedusaRequest, MedusaResponse } from '@medusajs/framework';
export declare const AdminSearchProductsSchema: z.ZodObject<{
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
export type AdminSearchProductsParams = z.infer<typeof AdminSearchProductsSchema>;
export type AdminProductsHitsResponse = SearchResponse & {
    hybridSearch?: boolean;
    semanticRatio?: number;
};
export declare function POST(req: MedusaRequest<any, AdminSearchProductsParams>, res: MedusaResponse<AdminProductsHitsResponse>): Promise<void>;
//# sourceMappingURL=route.d.ts.map