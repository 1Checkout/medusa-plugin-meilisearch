import { MedusaRequest, MedusaResponse } from '@medusajs/framework'
import { Redis } from 'ioredis'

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
const MEILI_SYNC_REQUEST_KEY = 'meili:sync:requested'

export interface AdminSyncResponse {
  message: string
  redisHost: string
}

function redisHost(): string {
  try {
    return new URL(process.env.REDIS_URL ?? '').host || 'unset'
  } catch {
    return 'unparseable'
  }
}

export async function POST(_req: MedusaRequest, res: MedusaResponse<AdminSyncResponse>) {
  const host = redisHost()
  const url = process.env.REDIS_URL
  if (!url) {
    return res.status(503).send({
      message: 'REDIS_URL is not set; cannot queue a Meilisearch sync.',
      redisHost: host,
    })
  }

  const redis = new Redis(url, { maxRetriesPerRequest: null })
  redis.on('error', () => {}) // best-effort; don't crash on a transient blip
  try {
    await redis.set(MEILI_SYNC_REQUEST_KEY, new Date().toISOString())
  } catch (e: any) {
    return res.status(503).send({
      message: `Could not queue a Meilisearch sync: ${e?.message ?? e}`,
      redisHost: host,
    })
  } finally {
    redis.quit().catch(() => {})
  }

  return res.send({
    message: 'Meilisearch sync requested. The worker will pick it up within ~1 minute.',
    redisHost: host,
  })
}
