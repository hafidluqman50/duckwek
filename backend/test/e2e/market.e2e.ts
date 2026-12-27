import { createPublicClient, http, parseAbi, type Hex } from 'viem'
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from 'viem/accounts'
import { usdcAbi, vaultAbi } from '../../app/Chain/abis'
import { assert, call, order, revive, RPC, signIn, sleep } from './lib'

const DRAWING = '0xffc93c0878246d44341f49531a684e7844a772878d58535e8d78'
const LOOP = '0x134a2c4f2b64342823'
const LIMIT_PAUSE_MS = 15_000
const nftAbi = parseAbi(['function licenseOf(address,uint256) view returns (uint256)', 'function transferFrom(address,address,uint256)', 'function tokenURI(uint256) view returns (string)', 'error MarketOnly()'])

const randomWord = (): string => Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')

async function post(path: string, body: unknown, token: string): Promise<any> {
  for (;;) {
    try {
      return await call(path, 'POST', body, token)
    } catch (error) {
      if ((error as any).status !== 429) throw error

      await sleep(LIMIT_PAUSE_MS)
    }
  }
}

const refusalOf = (attempt: Promise<unknown>): Promise<string> => attempt.then(() => 'accepted', (error: Error) => error.message)

async function main() {
  const publicClient = createPublicClient({ transport: http(RPC) })
  const parts = process.env.PART_NFT as Hex
  const [creator, buyer] = [privateKeyToAccount(generatePrivateKey()), privateKeyToAccount(generatePrivateKey())]
  const [creatorToken, buyerToken] = await Promise.all([signIn(creator), signIn(buyer)])
  const partName = `Tail ${randomWord()}`
  const circuitName = `Loop ${randomWord()}`
  const sheet = (name: string) => ({ name, slot: 'tail', color: '#F25F5C', drawing: DRAWING, price: '3000000', speed: 2, weight: -1, boost: -1 })
  const available = (address: Hex) => publicClient.readContract({ address: process.env.VAULT as Hex, abi: vaultAbi, functionName: 'available', args: [address] }) as Promise<bigint>
  const act = async (signer: PrivateKeyAccount, token: string, action: Record<string, unknown>) => {
    const prepared = await post('/api/shop/actions/prepare', action, token)
    const signature = await signer.signTypedData(prepared.typedData)

    return post('/api/shop/actions/submit', { ...action, nonce: prepared.nonce, deadline: prepared.deadline, signature }, token)
  }

  const published = await post('/api/shop/parts', sheet(partName), creatorToken)
  const catalogPart = (await call('/api/catalog/parts')).find((part: any) => part.typeId === published.typeId)

  assert(catalogPart?.drawing === DRAWING, 'the drawn part is in the Market')
  console.log('✓ part', published.typeId, 'published without paying:', published.tx)

  const second = await post('/api/shop/parts', sheet(`Tail ${randomWord()}`), creatorToken)
  console.log('✓ the same wallet publishes a second part:', second.tx)

  assert(/already in the Market/.test(await refusalOf(post('/api/shop/parts', sheet(partName.toUpperCase()), buyerToken))), 'a used name is refused')
  assert(/another name/.test(await refusalOf(post('/api/shop/parts', sheet('Tail <b>'), buyerToken))), 'a name with < is refused')

  const bought = await order(buyerToken, { kind: 'buy_part', partTypeId: published.typeId })
  const licence = (await publicClient.readContract({ address: parts, abi: nftAbi, functionName: 'licenseOf', args: [buyer.address, BigInt(published.typeId)] })) as bigint

  assert(licence > 0n, 'the buyer holds a licence')
  assert((await available(creator.address)) === 2_550_000n, 'the creator gets 85 %')

  const picture = (await publicClient.readContract({ address: parts, abi: nftAbi, functionName: 'tokenURI', args: [licence] })) as string

  assert(picture.startsWith('data:application/json;base64,'), 'the licence has a picture')
  console.log('✓ bought:', bought.tx?.hash ?? bought.tx, '| the creator can withdraw 2.55 USDC')

  const transfer = await refusalOf(publicClient.simulateContract({ account: buyer.address, address: parts, abi: nftAbi, functionName: 'transferFrom', args: [buyer.address, creator.address, licence] }))

  assert(/MarketOnly/.test(transfer), `a licence cannot leave the Market, got ${transfer.slice(0, 120)}`)
  console.log('✓ sending the licence outside is refused')

  await act(creator, creatorToken, { kind: 'part_active', id: published.typeId, active: false })
  const lateBuyer = privateKeyToAccount(generatePrivateKey())
  const lateToken = await signIn(lateBuyer)

  assert(/not for sale/.test(await refusalOf(order(lateToken, { kind: 'buy_part', partTypeId: published.typeId }))), 'a stopped part cannot be bought')
  assert(/already like that/.test(await refusalOf(post('/api/shop/actions/prepare', { kind: 'part_active', id: published.typeId, active: false }, creatorToken))), 'a change that changes nothing is refused')
  await act(creator, creatorToken, { kind: 'part_active', id: published.typeId, active: true })
  console.log('✓ stop and sell again, signed and gasless')

  const circuit = { segments: LOOP, laps: 2, name: circuitName, rent: '1000000', promise: true }
  const prepared = await post('/api/circuits/prepare', circuit, creatorToken)
  const signature = await creator.signTypedData(prepared.typedData)
  const built = await post('/api/circuits/submit', { ...circuit, nonce: prepared.nonce, deadline: prepared.deadline, signature }, creatorToken)
  console.log('✓ circuit', built.trackId, 'published:', built.tx)

  await act(creator, creatorToken, { kind: 'track_rent', id: built.trackId, rent: '500000' })
  const rentable = (await call('/api/catalog/tracks')).find((track: any) => track.name === circuitName)

  assert(rentable?.status === 'active' && rentable.rentPrice === '500000', 'the circuit is in the Market with the new rent')

  const room = await order(lateToken, { kind: 'create_room', trackId: rentable.id, roomName: 'Market Test', maxDucks: 20, fillBots: true })

  assert((await available(creator.address)) === 2_800_000n, 'half of the 0.50 USDC rent goes to the circuit owner')
  console.log('✓ rented by another wallet, room', room.roomCode)

  const shop = await call('/api/shop/mine', 'GET', undefined, creatorToken)
  const shownPart = shop.parts.find((part: any) => part.typeId === published.typeId)

  assert(shownPart.sold === 1 && shownPart.earned === '2550000', 'My shop shows one sale')
  assert(shop.circuits[0].rooms === 1 && shop.circuits[0].earned === '250000', 'My shop shows one rental')

  const before = (await publicClient.readContract({ address: process.env.MOCK_USDC as Hex, abi: usdcAbi, functionName: 'balanceOf', args: [creator.address] })) as bigint
  const withdrawal = await call('/api/withdraw/prepare', 'POST', {}, creatorToken)
  const typedData = revive(withdrawal.typedData)
  await call('/api/withdraw/submit', 'POST', { withdrawal: withdrawal.withdrawal, signature: await creator.signTypedData(typedData) }, creatorToken)
  const after = (await publicClient.readContract({ address: process.env.MOCK_USDC as Hex, abi: usdcAbi, functionName: 'balanceOf', args: [creator.address] })) as bigint

  assert(after - before === 2_800_000n, `2.80 USDC withdrawn, got ${after - before}`)
  console.log('✓ withdrawn 2.80 USDC')

  for (const typeId of [published.typeId, second.typeId]) await act(creator, creatorToken, { kind: 'part_active', id: typeId, active: false })

  await act(creator, creatorToken, { kind: 'track_active', id: built.trackId, active: false })

  for (const wallet of [creator, buyer, lateBuyer]) assert((await publicClient.getBalance({ address: wallet.address })) === 0n, 'no wallet ever held MON')

  console.log('✓ the test items are off sale; every wallet has 0 MON')
  console.log('PASS market')
}

main().catch((error) => {
  console.error('FAIL', error)
  process.exit(1)
})
