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
 * NOTE: the host app ships an app-level override at this same path (app routes
 * take precedence over plugin routes), so in practice that one serves the
 * request. This remains as a self-contained fallback if the override is absent.
 */
const MEILI_SYNC_REQUEST_KEY = 'meili:sync:requested';
async function POST(_req, res) {
    const url = process.env.REDIS_URL;
    if (!url) {
        return res.status(503).send({
            message: 'REDIS_URL is not set; cannot queue a Meilisearch sync.',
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
        });
    }
    finally {
        redis.quit().catch(() => { });
    }
    return res.send({
        message: 'Meilisearch sync requested. The worker will pick it up within ~1 minute.',
    });
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvYXBpL2FkbWluL21laWxpc2VhcmNoL3N5bmMvcm91dGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFzQkEsb0JBdUJDO0FBNUNELHFDQUErQjtBQUUvQjs7Ozs7Ozs7Ozs7O0dBWUc7QUFDSCxNQUFNLHNCQUFzQixHQUFHLHNCQUFzQixDQUFBO0FBTTlDLEtBQUssVUFBVSxJQUFJLENBQUMsSUFBbUIsRUFBRSxHQUFzQztJQUNwRixNQUFNLEdBQUcsR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQTtJQUNqQyxJQUFJLENBQUMsR0FBRyxFQUFFLENBQUM7UUFDVCxPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDO1lBQzFCLE9BQU8sRUFBRSx3REFBd0Q7U0FDbEUsQ0FBQyxDQUFBO0lBQ0osQ0FBQztJQUVELE1BQU0sS0FBSyxHQUFHLElBQUksZUFBSyxDQUFDLEdBQUcsRUFBRSxFQUFFLG9CQUFvQixFQUFFLElBQUksRUFBRSxDQUFDLENBQUE7SUFDNUQsS0FBSyxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFLEdBQUUsQ0FBQyxDQUFDLENBQUEsQ0FBQywrQ0FBK0M7SUFDM0UsSUFBSSxDQUFDO1FBQ0gsTUFBTSxLQUFLLENBQUMsR0FBRyxDQUFDLHNCQUFzQixFQUFFLElBQUksSUFBSSxFQUFFLENBQUMsV0FBVyxFQUFFLENBQUMsQ0FBQTtJQUNuRSxDQUFDO0lBQUMsT0FBTyxDQUFNLEVBQUUsQ0FBQztRQUNoQixPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDO1lBQzFCLE9BQU8sRUFBRSx1Q0FBdUMsQ0FBQyxFQUFFLE9BQU8sSUFBSSxDQUFDLEVBQUU7U0FDbEUsQ0FBQyxDQUFBO0lBQ0osQ0FBQztZQUFTLENBQUM7UUFDVCxLQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsS0FBSyxDQUFDLEdBQUcsRUFBRSxHQUFFLENBQUMsQ0FBQyxDQUFBO0lBQzlCLENBQUM7SUFFRCxPQUFPLEdBQUcsQ0FBQyxJQUFJLENBQUM7UUFDZCxPQUFPLEVBQUUsMEVBQTBFO0tBQ3BGLENBQUMsQ0FBQTtBQUNKLENBQUMifQ==