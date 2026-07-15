import { MedusaRequest, MedusaResponse } from '@medusajs/framework';
export interface AdminSyncResponse {
    message: string;
    redisHost: string;
}
export declare function POST(_req: MedusaRequest, res: MedusaResponse<AdminSyncResponse>): Promise<MedusaResponse<AdminSyncResponse>>;
//# sourceMappingURL=route.d.ts.map