import { MiniDuck } from '@/components/duck/DuckSvg'
import { PhoneScene } from './PhoneScene'

const STEPS = [
  { number: 1, title: 'Scan the QR', body: "The projector shows the room's QR. Connect a wallet and sign once. No MON needed: the relayer pays gas.", short: 'Connect and sign once. The relayer pays gas.', background: 'bg-white' },
  { number: 2, title: 'Hatch your duck', body: 'One duck per wallet. It starts as an egg and hatches on your first paid race.', short: 'One duck per wallet. The egg hatches on your first paid race.', background: 'bg-duck' },
  { number: 3, title: 'Race the room', body: 'Pay a 0.10 USDC ticket. Every Monad block moves every duck one step. Tap CHEER to push yours.', short: '0.10 USDC ticket. One block, one step. Tap CHEER.', background: 'bg-monad' },
]

const EGG = (
  <svg viewBox="0 0 60 76" width="40" style={{ display: 'block' }}><path d="M30 4C14 4 6 30 6 48c0 16 11 26 24 26s24-10 24-26C54 30 46 4 30 4z" fill="#fff" stroke="#000" strokeWidth="5" /><path className="sc-crack" d="M14 40l9 8 6-10 8 10 9-8" fill="none" stroke="#000" strokeWidth="4" strokeLinejoin="round" /></svg>
)

function Scene({ number }: { number: number }) {
  if (number === 1) {
    return (
      <PhoneScene className="relative flex h-14 items-center gap-3.5 rounded-[14px] border-[3px] border-black bg-lilac-soft px-3.5">
        <div className="sc-pulse h-[34px] w-[34px] rounded-md border-[3px] border-black bg-[repeating-conic-gradient(#1E1446_0_25%,#ffffff_0_50%)] bg-[length:10px_10px]" />
        <div className="h-0 flex-1 border-t-[3px] border-dashed border-ink" />
        <div className="sc-check flex h-[30px] w-[30px] items-center justify-center rounded-full border-[3px] border-black bg-lime font-black">✓</div>
      </PhoneScene>
    )
  }

  if (number === 2) {
    return (
      <PhoneScene className="relative flex h-16 items-end justify-center rounded-[14px] border-[3px] border-black bg-white pb-1.5">
        <div className="sc-wobble w-10">{EGG}</div>
      </PhoneScene>
    )
  }

  return (
    <PhoneScene run="230px" className="relative h-14 overflow-hidden rounded-[14px] border-[3px] border-black bg-ink">
      <div className="absolute bottom-2.5 left-2.5 right-[30px] border-t-[3px] border-dashed border-lilac" />
      <div className="absolute inset-y-0 right-0 w-[22px] bg-[repeating-conic-gradient(#ffffff_0_25%,#000000_0_50%)] bg-[length:11px_11px]" />
      <div className="sc-run absolute bottom-2 left-2 w-12"><MiniDuck color="#FFC93C" width="100%" /></div>
    </PhoneScene>
  )
}

export function HowItWorks() {
  return (
    <section id="how" data-how className="border-y-[6px] border-black bg-ink">
      <div data-how-pin className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-9 md:gap-10 md:px-6 md:py-[90px]">
        <div className="flex flex-col gap-2">
          <div className="text-[13px] font-black tracking-[3px] text-lilac md:text-base md:tracking-[4px]">HOW IT WORKS</div>
          <h2 className="stk m-0 font-display text-[42px] font-normal leading-none text-duck md:text-[clamp(44px,5vw,72px)]">Scan. Hatch. Race.</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] md:gap-6">
          {STEPS.map((step) => (
            <div key={step.number} data-how-card className={`${step.background} flex flex-col gap-2.5 rounded-[22px] border-4 border-black p-4 text-ink shadow-[0_7px_0_#000] md:gap-3.5 md:rounded-[30px] md:border-[5px] md:p-7 md:shadow-[0_10px_0_#000]`}>
              <div className="flex items-center gap-3 md:block">
                <div className={`flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full border-[3px] border-black font-display text-[22px] md:h-16 md:w-16 md:border-4 md:text-[34px] ${step.number === 1 ? 'bg-duck' : 'bg-white'}`}>{step.number}</div>
                <div className="font-display text-[26px] md:mt-3.5 md:text-4xl">{step.title}</div>
              </div>
              <p className="m-0 text-sm font-bold leading-[1.45] md:text-[17px] md:leading-normal"><span className="md:hidden">{step.short}</span><span className="hidden md:inline">{step.body}</span></p>
              <Scene number={step.number} />
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="relative hidden h-[84px] rounded-[22px] border-4 border-black bg-monad md:block">
          <div className="absolute inset-x-6 bottom-3 h-1 border-t-[3px] border-dashed border-ink" />
          <div data-how-egg className="absolute bottom-3 left-[8%] w-14">
            <svg viewBox="0 0 60 76" width="100%"><path d="M30 4C14 4 6 30 6 48c0 16 11 26 24 26s24-10 24-26C54 30 46 4 30 4z" fill="#fff" stroke="#000" strokeWidth="5" /><path data-how-crack d="M14 40l9 8 6-10 8 10 9-8" fill="none" stroke="#000" strokeWidth="4" strokeLinejoin="round" opacity="0" /></svg>
          </div>
          <div data-how-duck className="absolute bottom-3 left-[8%] w-[72px] opacity-0">
            <MiniDuck color="#FFC93C" width="100%" />
          </div>
        </div>
      </div>
    </section>
  )
}
