import { SubscriberArgs, type SubscriberConfig } from '@medusajs/framework'
import { Redis } from 'ioredis'
import { syncCategoriesWorkflow } from '../workflows/sync-categories'
import { syncProductsWorkflow } from '../workflows/sync-products'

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
const MEILI_SYNC_LOCK_KEY = 'meili:sync:lock'
// Short TTL, continuously refreshed, so a hard-killed run frees the lock quickly.
const LOCK_HEARTBEAT_TTL_SECONDS = Number(process.env.MEILI_SYNC_LOCK_HEARTBEAT_TTL) || 120
const LOCK_HEARTBEAT_INTERVAL_MS = 45_000

export default async function meilisearchSyncHandler({ container }: SubscriberArgs) {
  const logger = container.resolve('logger')

  let redis: Redis | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  const redisUrl = process.env.REDIS_URL
  if (redisUrl) {
    try {
      redis = new Redis(redisUrl, { maxRetriesPerRequest: null })
      redis.on('error', () => {}) // best-effort; a Redis blip must not crash the worker
      // Take ownership of the lock now with the short heartbeat TTL...
      await redis.set(MEILI_SYNC_LOCK_KEY, '1', 'EX', LOCK_HEARTBEAT_TTL_SECONDS)
      // ...and keep refreshing it for as long as this run is alive.
      heartbeat = setInterval(() => {
        redis?.set(MEILI_SYNC_LOCK_KEY, '1', 'EX', LOCK_HEARTBEAT_TTL_SECONDS).catch(() => {})
      }, LOCK_HEARTBEAT_INTERVAL_MS)
      heartbeat.unref?.()
    } catch (err) {
      logger.warn(`[meilisearch-sync] Could not attach to Redis for run-lock refresh: ${err}`)
      redis = null
    }
  }

  logger.info('[meili-sync] Full sync triggered — starting indexing…')

  try {
    const {
      result: { totalProcessed: categoriesProcessed, totalDeleted: categoriesDeleted },
    } = await syncCategoriesWorkflow(container).run({
      input: {},
    })
    logger.info(`[meili-sync] Indexed ${categoriesProcessed} categories (deleted ${categoriesDeleted}).`)

    const {
      result: { totalProcessed: productsProcessed, totalDeleted: productsDeleted },
    } = await syncProductsWorkflow(container).run({
      input: {},
    })
    logger.info(
      `[meili-sync] Full sync complete: indexed ${productsProcessed} products (deleted ${productsDeleted}), ` +
        `${categoriesProcessed} categories (deleted ${categoriesDeleted}).`
    )
  } catch (error) {
    logger.error(`[meili-sync] Full sync failed: ${error}`)
    throw error
  } finally {
    if (heartbeat) {
      clearInterval(heartbeat)
    }
    if (redis) {
      try {
        await redis.del(MEILI_SYNC_LOCK_KEY)
        logger.info('[meilisearch-sync] Released run-lock; a queued re-sync can dispatch on the next poll tick.')
      } catch (err) {
        logger.warn(
          `[meilisearch-sync] Failed to release run-lock (auto-expires in <=${LOCK_HEARTBEAT_TTL_SECONDS}s): ${err}`
        )
      } finally {
        redis.quit().catch(() => {})
      }
    }
  }
}

export const config: SubscriberConfig = {
  event: 'meilisearch.sync',
}
