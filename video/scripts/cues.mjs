// Sound cues per video, in frames at 30 fps. Names are the SFX of frontend/lib/sound.ts.
// music: [fromFrame, toFrame, 'lobby' | 'race']
const range = (a, b, step) => { const out = []; for (let f = a; f < b; f += step) out.push(f); return out }

export const FPS = 30
export const CUES = {
  teaser: {
    frames: 600,
    // Own score (scripts/score-teaser.mjs, plan 0019 §3.6 / §3.8); game SFX ride 6 dB under it as accents.
    score: 'teaser', scoreGain: 0.5, sfxGain: 0.5,
    music: [],
    sfx: [[20, 'splash'], [45, 'beep'], [62, 'beep'], [100, 'quack'], [240, 'tap'], [242, 'sign'], [260, 'coin'], [295, 'sparkle'], [430, 'cheer'], [434, 'cheer'], [450, 'shutter'], [452, 'fanfare'], [512, 'sting'], [550, 'coin'], [565, 'sparkle']],
  },
  launch: {
    frames: 1080,
    music: [[0, 450, 'lobby'], [550, 660, 'race'], [780, 1080, 'lobby']],
    sfx: [[6, 'tap'], [16, 'tap'], [26, 'tap'], [120, 'tap'], [154, 'coin'], [170, 'tap'], [208, 'shutter'], [224, 'quack'], [220, 'tap'], [250, 'splash'], ...range(300, 408, 18).map((f) => [f, 'tap']), [520, 'beep'], [530, 'beep'], [540, 'beep'], [550, 'go'], [590, 'cheer'], [620, 'cheer'], [712, 'shutter'], [724, 'fanfare'], [724, 'crowd'], [780, 'tap'], [788, 'tap'], [796, 'tap'], [860, 'coin'], [930, 'sting'], [964, 'sparkle']],
  },
  // Timeline of src/real/script.ts (T): splash 0 · connect 60 · sign-in 120 · sheet 170 · join 240 · paid 290 ·
  // hatch 330 · lobby 450 · countdown 540 · race 690 (tick every 12 frames, CHEER at ticks 9/17/25/32) · photo 1170 · result 1260
  // Own score + designed SFX (scripts/score-gameplay.mjs, plan 0019 §3.7); the game SFX are not used here.
  gameplay: {
    frames: 1560,
    score: 'gameplay', scoreGain: 0.5,
    music: [],
    sfx: [],
  },
  // Story video (plan 0021): own cartoon-story score + SFX (scripts/score-story.mjs); no game SFX.
  story: {
    frames: 900,
    score: 'story', scoreGain: 0.5,
    music: [],
    sfx: [],
  },
  // Tutorial (plan 0025 v1.3, ~32 s). Frames from src/tutorial/scenario.ts TT; the race is shown at one block per
  // 5 frames, and its length comes from the real engine run (66 steps → photo at 490 + 67 × 5 = 825). Re-check if the seed changes.
  tutorial: {
    frames: 975,
    score: 'tutorial', scoreGain: 0.5,
    music: [],
    sfx: [],
    marks: {
      taps: [18, 40, 56, 84, 182, 214, 262, 312, 336, 354], coins: [88, 270, 344], sign: 226, hatch: 280, equip: 360,
      hosted: 92, player: 150, countdown: 430, race: 490, photo: 825, result: 870, end: 975, blockFrames: 5,
      cheers: [14, 15, 30, 31, 46, 47, 60, 61].flatMap((s) => [490 + s * 5 - 4, 490 + s * 5 - 2]),
    },
  },
}
