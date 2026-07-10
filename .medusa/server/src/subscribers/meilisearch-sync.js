"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
exports.default = meilisearchSyncHandler;
const ioredis_1 = require("ioredis");
const sync_categories_1 = require("../workflows/sync-categories");
const sync_products_1 = require("../workflows/sync-products");
/**
 * Full Meilisearch (re)index, triggered by the `meilisearch.sync` event that the
 * worker-only `meili-sync-poll` cron emits after claiming the run-lock.
 *
 * Run-lock lifecycle (key/TTL mirror the app's src/lib/meili-sync.ts +
 * src/jobs/meili-sync-poll.ts): the poll ACQUIRES `meili:sync:lock` before
 * emitting; here we REFRESH it on a heartbeat while the sync runs and RELEASE it
 * in `finally`. So a completed OR failed sync frees the next requested re-sync
 * immediately — instead of blocking every "Sync Now" for the poll's multi-hour
 * safety TTL — while a hard crash (no `finally`) still frees the lock within the
 * short heartbeat TTL. Keeping the lock alive for the whole run also prevents the
 * poll from dispatching a second, concurrent sync mid-run. Every lock op is
 * best-effort: a Redis hiccup must never break the actual indexing.
 */
const MEILI_SYNC_LOCK_KEY = 'meili:sync:lock';
// Short TTL, continuously refreshed, so a hard-killed run frees the lock quickly.
const LOCK_HEARTBEAT_TTL_SECONDS = Number(process.env.MEILI_SYNC_LOCK_HEARTBEAT_TTL) || 120;
const LOCK_HEARTBEAT_INTERVAL_MS = 45_000;
async function meilisearchSyncHandler({ container }) {
    const logger = container.resolve('logger');
    let redis = null;
    let heartbeat = null;
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
        try {
            redis = new ioredis_1.Redis(redisUrl, { maxRetriesPerRequest: null });
            redis.on('error', () => { }); // best-effort; a Redis blip must not crash the worker
            // Take ownership of the lock now with the short heartbeat TTL...
            await redis.set(MEILI_SYNC_LOCK_KEY, '1', 'EX', LOCK_HEARTBEAT_TTL_SECONDS);
            // ...and keep refreshing it for as long as this run is alive.
            heartbeat = setInterval(() => {
                redis?.set(MEILI_SYNC_LOCK_KEY, '1', 'EX', LOCK_HEARTBEAT_TTL_SECONDS).catch(() => { });
            }, LOCK_HEARTBEAT_INTERVAL_MS);
            heartbeat.unref?.();
        }
        catch (err) {
            logger.warn(`[meilisearch-sync] Could not attach to Redis for run-lock refresh: ${err}`);
            redis = null;
        }
    }
    logger.info('Starting MeiliSearch indexing...');
    try {
        const { result: { totalProcessed: categoriesProcessed, totalDeleted: categoriesDeleted }, } = await (0, sync_categories_1.syncCategoriesWorkflow)(container).run({
            input: {},
        });
        logger.info(`Successfully indexed ${categoriesProcessed} categories and deleted ${categoriesDeleted} categories`);
        const { result: { totalProcessed: productsProcessed, totalDeleted: productsDeleted }, } = await (0, sync_products_1.syncProductsWorkflow)(container).run({
            input: {},
        });
        logger.info(`Successfully indexed ${productsProcessed} products and deleted ${productsDeleted} products`);
    }
    catch (error) {
        logger.error(error);
        throw error;
    }
    finally {
        if (heartbeat) {
            clearInterval(heartbeat);
        }
        if (redis) {
            try {
                await redis.del(MEILI_SYNC_LOCK_KEY);
                logger.info('[meilisearch-sync] Released run-lock; a queued re-sync can dispatch on the next poll tick.');
            }
            catch (err) {
                logger.warn(`[meilisearch-sync] Failed to release run-lock (auto-expires in <=${LOCK_HEARTBEAT_TTL_SECONDS}s): ${err}`);
            }
            finally {
                redis.quit().catch(() => { });
            }
        }
    }
}
exports.config = {
    event: 'meilisearch.sync',
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWVpbGlzZWFyY2gtc3luYy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uL3NyYy9zdWJzY3JpYmVycy9tZWlsaXNlYXJjaC1zeW5jLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7OztBQXdCQSx5Q0EyREM7QUFsRkQscUNBQStCO0FBQy9CLGtFQUFxRTtBQUNyRSw4REFBaUU7QUFFakU7Ozs7Ozs7Ozs7Ozs7R0FhRztBQUNILE1BQU0sbUJBQW1CLEdBQUcsaUJBQWlCLENBQUE7QUFDN0Msa0ZBQWtGO0FBQ2xGLE1BQU0sMEJBQTBCLEdBQUcsTUFBTSxDQUFDLE9BQU8sQ0FBQyxHQUFHLENBQUMsNkJBQTZCLENBQUMsSUFBSSxHQUFHLENBQUE7QUFDM0YsTUFBTSwwQkFBMEIsR0FBRyxNQUFNLENBQUE7QUFFMUIsS0FBSyxVQUFVLHNCQUFzQixDQUFDLEVBQUUsU0FBUyxFQUFrQjtJQUNoRixNQUFNLE1BQU0sR0FBRyxTQUFTLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxDQUFBO0lBRTFDLElBQUksS0FBSyxHQUFpQixJQUFJLENBQUE7SUFDOUIsSUFBSSxTQUFTLEdBQTBDLElBQUksQ0FBQTtJQUMzRCxNQUFNLFFBQVEsR0FBRyxPQUFPLENBQUMsR0FBRyxDQUFDLFNBQVMsQ0FBQTtJQUN0QyxJQUFJLFFBQVEsRUFBRSxDQUFDO1FBQ2IsSUFBSSxDQUFDO1lBQ0gsS0FBSyxHQUFHLElBQUksZUFBSyxDQUFDLFFBQVEsRUFBRSxFQUFFLG9CQUFvQixFQUFFLElBQUksRUFBRSxDQUFDLENBQUE7WUFDM0QsS0FBSyxDQUFDLEVBQUUsQ0FBQyxPQUFPLEVBQUUsR0FBRyxFQUFFLEdBQUUsQ0FBQyxDQUFDLENBQUEsQ0FBQyxzREFBc0Q7WUFDbEYsaUVBQWlFO1lBQ2pFLE1BQU0sS0FBSyxDQUFDLEdBQUcsQ0FBQyxtQkFBbUIsRUFBRSxHQUFHLEVBQUUsSUFBSSxFQUFFLDBCQUEwQixDQUFDLENBQUE7WUFDM0UsOERBQThEO1lBQzlELFNBQVMsR0FBRyxXQUFXLENBQUMsR0FBRyxFQUFFO2dCQUMzQixLQUFLLEVBQUUsR0FBRyxDQUFDLG1CQUFtQixFQUFFLEdBQUcsRUFBRSxJQUFJLEVBQUUsMEJBQTBCLENBQUMsQ0FBQyxLQUFLLENBQUMsR0FBRyxFQUFFLEdBQUUsQ0FBQyxDQUFDLENBQUE7WUFDeEYsQ0FBQyxFQUFFLDBCQUEwQixDQUFDLENBQUE7WUFDOUIsU0FBUyxDQUFDLEtBQUssRUFBRSxFQUFFLENBQUE7UUFDckIsQ0FBQztRQUFDLE9BQU8sR0FBRyxFQUFFLENBQUM7WUFDYixNQUFNLENBQUMsSUFBSSxDQUFDLHNFQUFzRSxHQUFHLEVBQUUsQ0FBQyxDQUFBO1lBQ3hGLEtBQUssR0FBRyxJQUFJLENBQUE7UUFDZCxDQUFDO0lBQ0gsQ0FBQztJQUVELE1BQU0sQ0FBQyxJQUFJLENBQUMsa0NBQWtDLENBQUMsQ0FBQTtJQUUvQyxJQUFJLENBQUM7UUFDSCxNQUFNLEVBQ0osTUFBTSxFQUFFLEVBQUUsY0FBYyxFQUFFLG1CQUFtQixFQUFFLFlBQVksRUFBRSxpQkFBaUIsRUFBRSxHQUNqRixHQUFHLE1BQU0sSUFBQSx3Q0FBc0IsRUFBQyxTQUFTLENBQUMsQ0FBQyxHQUFHLENBQUM7WUFDOUMsS0FBSyxFQUFFLEVBQUU7U0FDVixDQUFDLENBQUE7UUFDRixNQUFNLENBQUMsSUFBSSxDQUFDLHdCQUF3QixtQkFBbUIsMkJBQTJCLGlCQUFpQixhQUFhLENBQUMsQ0FBQTtRQUVqSCxNQUFNLEVBQ0osTUFBTSxFQUFFLEVBQUUsY0FBYyxFQUFFLGlCQUFpQixFQUFFLFlBQVksRUFBRSxlQUFlLEVBQUUsR0FDN0UsR0FBRyxNQUFNLElBQUEsb0NBQW9CLEVBQUMsU0FBUyxDQUFDLENBQUMsR0FBRyxDQUFDO1lBQzVDLEtBQUssRUFBRSxFQUFFO1NBQ1YsQ0FBQyxDQUFBO1FBQ0YsTUFBTSxDQUFDLElBQUksQ0FBQyx3QkFBd0IsaUJBQWlCLHlCQUF5QixlQUFlLFdBQVcsQ0FBQyxDQUFBO0lBQzNHLENBQUM7SUFBQyxPQUFPLEtBQUssRUFBRSxDQUFDO1FBQ2YsTUFBTSxDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsQ0FBQTtRQUNuQixNQUFNLEtBQUssQ0FBQTtJQUNiLENBQUM7WUFBUyxDQUFDO1FBQ1QsSUFBSSxTQUFTLEVBQUUsQ0FBQztZQUNkLGFBQWEsQ0FBQyxTQUFTLENBQUMsQ0FBQTtRQUMxQixDQUFDO1FBQ0QsSUFBSSxLQUFLLEVBQUUsQ0FBQztZQUNWLElBQUksQ0FBQztnQkFDSCxNQUFNLEtBQUssQ0FBQyxHQUFHLENBQUMsbUJBQW1CLENBQUMsQ0FBQTtnQkFDcEMsTUFBTSxDQUFDLElBQUksQ0FBQyw0RkFBNEYsQ0FBQyxDQUFBO1lBQzNHLENBQUM7WUFBQyxPQUFPLEdBQUcsRUFBRSxDQUFDO2dCQUNiLE1BQU0sQ0FBQyxJQUFJLENBQ1Qsb0VBQW9FLDBCQUEwQixPQUFPLEdBQUcsRUFBRSxDQUMzRyxDQUFBO1lBQ0gsQ0FBQztvQkFBUyxDQUFDO2dCQUNULEtBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxLQUFLLENBQUMsR0FBRyxFQUFFLEdBQUUsQ0FBQyxDQUFDLENBQUE7WUFDOUIsQ0FBQztRQUNILENBQUM7SUFDSCxDQUFDO0FBQ0gsQ0FBQztBQUVZLFFBQUEsTUFBTSxHQUFxQjtJQUN0QyxLQUFLLEVBQUUsa0JBQWtCO0NBQzFCLENBQUEifQ==