// RPC proxy check (plan 0018 §8). Test only, never imported by the app.
//   RPC_UPSTREAM_URL=http://localhost:3199 next dev -p 3100   then   node __tests__/rpc-proxy.mjs
import http from 'node:http'
const BASE = process.env.BASE || 'http://localhost:3100'
const seen = []
const upstream = http.createServer((request, response) => {
  let body = ''
  request.on('data', (chunk) => (body += chunk))
  request.on('end', () => { seen.push(body); response.setHeader('content-type', 'application/json'); response.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0x8f' })) })
}).listen(3199)
const post = (body, headers = {}) => fetch(`${BASE}/api/rpc`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
const failures = []
const check = (name, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`); if (!ok) failures.push(name) }

let response = await post({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] })
check('allowed call is forwarded unchanged', response.status === 200 && (await response.json()).result === '0x8f' && seen.length === 1 && JSON.parse(seen[0]).method === 'eth_chainId', `status ${response.status}, upstream calls ${seen.length}`)

response = await post({ jsonrpc: '2.0', id: 2, method: 'debug_traceTransaction', params: [] })
check('blocked method returns 403 and never reaches upstream', response.status === 403 && seen.length === 1, `status ${response.status}, upstream calls ${seen.length}`)

response = await post([{ jsonrpc: '2.0', id: 3, method: 'eth_call', params: [] }, { jsonrpc: '2.0', id: 4, method: 'admin_nodeInfo', params: [] }])
check('a batch with one blocked method is refused whole', response.status === 403 && seen.length === 1, `status ${response.status}, upstream calls ${seen.length}`)

response = await post(JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'eth_call', params: ['x'.repeat(20000)] }))
check('oversized body returns 413', response.status === 413 && seen.length === 1, `status ${response.status}`)

response = await post(Array.from({ length: 21 }, (_, index) => ({ jsonrpc: '2.0', id: index, method: 'eth_chainId', params: [] })))
check('batch of 21 returns 400', response.status === 400 && seen.length === 1, `status ${response.status}`)

for (const method of ['eth_sendRawTransaction', 'eth_getLogs']) {
  response = await post({ jsonrpc: '2.0', id: 6, method, params: [] })
  check(`${method} is refused`, response.status === 403 && seen.length === 1, `status ${response.status}`)
}

response = await post({ jsonrpc: '2.0', id: 7, method: 'eth_chainId', params: [] }, { origin: 'https://other.example' })
check('a request from another website is refused', response.status === 403 && seen.length === 1, `status ${response.status}`)

response = await post({ jsonrpc: '2.0', id: 8, method: 'eth_chainId', params: [] }, { origin: BASE })
check('a request from this website passes', response.status === 200 && seen.length === 2, `status ${response.status}`)

response = await post({ jsonrpc: '2.0', id: 9, method: 'eth_chainId', params: [] }, { origin: 'chrome-extension://abc' })
check('a wallet extension passes', response.status === 200 && seen.length === 3, `status ${response.status}`)

response = await fetch(BASE + '/')
check('security headers are sent', (response.headers.get('content-security-policy') ?? '').includes("frame-ancestors 'none'") && response.headers.get('x-content-type-options') === 'nosniff', response.headers.get('content-security-policy'))

response = await post('not json')
check('invalid json returns 400', response.status === 400, `status ${response.status}`)

upstream.close()
if (failures.length) { console.log(`\nFAILED: ${failures.join(', ')}`); process.exit(1) }
console.log('\nall passed')
