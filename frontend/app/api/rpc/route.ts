const ALLOWED_METHODS = new Set([
  'eth_chainId',
  'net_version',
  'eth_blockNumber',
  'eth_getBalance',
  'eth_getCode',
  'eth_getStorageAt',
  'eth_getTransactionCount',
  'eth_getTransactionByHash',
  'eth_getTransactionReceipt',
  'eth_getBlockByNumber',
  'eth_getBlockByHash',
  'eth_call',
  'eth_estimateGas',
  'eth_gasPrice',
  'eth_maxPriorityFeePerGas',
  'eth_feeHistory',
])

const MAX_BODY_BYTES = 16 * 1024
const MAX_BATCH_CALLS = 20

const refuse = (status: number, message: string, id: unknown = null) =>
  Response.json({ jsonrpc: '2.0', id, error: { code: -32600, message } }, { status })

const isOtherWebsite = (request: Request): boolean => {
  const origin = request.headers.get('origin')

  return !!origin && /^https?:/.test(origin) && new URL(origin).host !== request.headers.get('host')
}

export async function POST(request: Request): Promise<Response> {
  if (isOtherWebsite(request)) return refuse(403, 'origin not allowed')

  const upstream = process.env.RPC_UPSTREAM_URL

  if (!upstream) {
    console.error('[rpc-proxy] RPC_UPSTREAM_URL is not set')

    return refuse(503, 'rpc upstream not configured')
  }

  const text = await request.text()

  if (text.length > MAX_BODY_BYTES) return refuse(413, 'request too large')

  let body: unknown

  try {
    body = JSON.parse(text)
  } catch {
    return refuse(400, 'invalid json')
  }

  const calls = Array.isArray(body) ? body : [body]

  if (calls.length === 0 || calls.length > MAX_BATCH_CALLS) return refuse(400, 'invalid batch size')

  for (const call of calls) {
    const method = (call as { method?: unknown } | null)?.method

    if (typeof method !== 'string' || !ALLOWED_METHODS.has(method)) {
      return refuse(403, 'method not allowed', (call as { id?: unknown } | null)?.id ?? null)
    }
  }

  try {
    const response = await fetch(upstream, { method: 'POST', headers: { 'content-type': 'application/json' }, body: text, cache: 'no-store' })

    return new Response(await response.text(), { status: response.status, headers: { 'content-type': 'application/json' } })
  } catch (error) {
    console.error('[rpc-proxy] upstream request failed', (error as Error).name)

    return refuse(502, 'rpc upstream unreachable')
  }
}
