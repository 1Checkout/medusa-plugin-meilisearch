"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const ioredis_1 = require("ioredis");
/**
 * POST /admin/meilisearch/sync
 *
 * Requests a full Meilisearch (re)index. The API runs in `server` worker-mode,
 * where an emitted event has no consumer and is silently dropped — so this must
 * NOT emit. Instead it records the request in Redis under `meili:sync:requested`;
 * the worker-only cron `meili-sync-poll` (in the host app) claims it and performs
 * the reindex on the worker.
 *
 * This mirrors the host app's /admin/meilisearch/request-sync route so the admin
 * "Sync Now" button works whether it targets this route or that one. `redisHost`
 * is returned (no credentials) so a Redis mismatch between API and worker is
 * visible.
 */
const MEILI_SYNC_REQUEST_KEY = 'meili:sync:requested';
function redisHost() {
    try {
        return new URL(process.env.REDIS_URL ?? '').host || 'unset';
    }
    catch {
        return 'unparseable';
    }
}
async function POST(_req, res) {
    const host = redisHost();
    const url = process.env.REDIS_URL;
    if (!url) {
        return res.status(503).send({
            message: 'REDIS_URL is not set; cannot queue a Meilisearch sync.',
            redisHost: host,
        });
    }
    const redis = new ioredis_1.Redis(url, { maxRetriesPerRequest: null });
    redis.on('error', () => { }); // best-effort; don't crash on a transient blip
    try {
        await redis.set(MEILI_SYNC_REQUEST_KEY, new Date().toISOString());
    }
    catch (e) {
        return res.status(503).send({
            message: `Could not queue a Meilisearch sync: ${e?.message ?? e}`,
            redisHost: host,
        });
    }
    finally {
        redis.quit().catch(() => { });
    }
    return res.send({
        message: 'Meilisearch sync requested. The worker will pick it up within ~1 minute.',
        redisHost: host,
    });
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvYXBpL2FkbWluL21laWxpc2VhcmNoL3N5bmMvcm91dGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFnQ0Esb0JBMkJDO0FBMURELHFDQUErQjtBQUUvQjs7Ozs7Ozs7Ozs7OztHQWFHO0FBQ0gsTUFBTSxzQkFBc0IsR0FBRyxzQkFBc0IsQ0FBQTtBQU9yRCxTQUFTLFNBQVM7SUFDaEIsSUFBSSxDQUFDO1FBQ0gsT0FBTyxJQUFJLEdBQUcsQ0FBQyxPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsSUFBSSxFQUFFLENBQUMsQ0FBQyxJQUFJLElBQUksT0FBTyxDQUFBO0lBQzdELENBQUM7SUFBQyxNQUFNLENBQUM7UUFDUCxPQUFPLGFBQWEsQ0FBQTtJQUN0QixDQUFDO0FBQ0gsQ0FBQztBQUVNLEtBQUssVUFBVSxJQUFJLENBQUMsSUFBbUIsRUFBRSxHQUFzQztJQUNwRixNQUFNLElBQUksR0FBRyxTQUFTLEVBQUUsQ0FBQTtJQUN4QixNQUFNLEdBQUcsR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQTtJQUNqQyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDVCxPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDO1lBQzFCLE9BQU8sRUFBRSx3REFBd0Q7WUFDakUsU0FBUyxFQUFFLElBQUk7U0FDaEIsQ0FBQyxDQUFBO0lBQ0osQ0FBQztJQUVELE1BQU0sS0FBSyxHQUFHLElBQUksZUFBSyxDQUFDLEdBQUcsRUFBRSxFQUFFLG9CQUFvQixFQUFFLElBQUksRUFBRSxDQUFDLENBQUE7SUFDNUQsS0FBSyxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFLEdBQUUsQ0FBQyxDQUFDLENBQUEsQ0FBQywrQ0FBK0M7SUFDM0UsSUFBSSxDQUFDO1FBQ0gsTUFBTSxLQUFLLENBQUMsR0FBRyxDQUFDLHNCQUFzQixFQUFFLElBQUksSUFBSSxFQUFFLENBQUMsV0FBVyxFQUFFLENBQUMsQ0FBQTtJQUNuRSxDQUFDO0lBQUMsT0FBTyxDQUFNLEVBQUUsQ0FBQztRQUNoQixPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDO1lBQzFCLE9BQU8sRUFBRSx1Q0FBdUMsQ0FBQyxFQUFFLE9BQU8sSUFBSSxDQUFDLEVBQUU7WUFDakUsU0FBUyxFQUFFLElBQUk7U0FDaEIsQ0FBQyxDQUFBO0lBQ0osQ0FBQztZQUFTLENBQUM7UUFDVCxLQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxHQUFFLENBQUMsQ0FBQyxDQUFBO0lBQzlCLENBQUM7SUFFRCxPQUFPLEdBQUcsQ0FBQyxJQUFJLENBQUM7UUFDZCxPQUFPLEVBQUUsMEVBQTBFO1FBQ25GLFNBQVMsRUFBRSxJQUFJO0tBQ2hCLENBQUMsQ0FBQTtBQUNKLENBQUMifQ==