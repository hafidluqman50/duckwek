// Silent stand-in for frontend/lib/sound.ts (the soundtrack is rendered offline, scripts/render-sfx.mjs).
const noop = () => {}
export const sound = { sfxOn: true, musicOn: true, volume: 0.6, load: noop, save: noop, setVolume: noop, unlock: () => null, play: noop, music: noop, toggleSfx: noop, toggleMusic: noop }
