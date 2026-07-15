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
 * NOTE: the host app ships an app-level override at this same path (app routes
 * take precedence over plugin routes), so in practice that one serves the
 * request. This remains as a self-contained fallback if the override is absent.
 */
const MEILI_SYNC_REQUEST_KEY = 'meili:sync:requested'

export interface AdminSyncResponse {
  message: string
}

export async function POST(_req: MedusaRequest, res: MedusaResponse<AdminSyncResponse>) {
  const url = process.env.REDIS_URL
  if (!url) {
    return res.status(503).send({
      message: 'REDIS_URL is not set; cannot queue a Meilisearch sync.',
    })
  }

  const redis = new Redis(url, { maxRetriesPerRequest: null })
  redis.on('error', () => {}) // best-effort; don't crash on a transient blip
  try {
    await redis.set(MEILI_SYNC_REQUEST_KEY, new Date().toISOString())
  } catch (e: any) {
    return res.status(503).send({
      message: `Could not queue a Meilisearch sync: ${e?.message ?? e}`,
    })
  } finally {
    redis.quit().catch(() => {})
  }

  return res.send({
    message: 'Meilisearch sync requested. The worker will pick it up within ~1 minute.',
  })
}
