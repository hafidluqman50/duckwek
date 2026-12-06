// Copies frontend/app/globals.css without the Tailwind directives, so the real components get the app's own
// classes and keyframes (anim-*, dw-btn, stroke-*). Output: src/real/app.generated.css (git-ignored).
import { readFileSync, writeFileSync } from 'node:fs'

const css = readFileSync('../frontend/app/globals.css', 'utf8')
const vars = [...css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gim)].map((m) => `  ${m[1]}: ${m[2]};`).join('\n')
const body = css
  .replace(/@import\s+"tailwindcss";?/g, '')
  .replace(/@custom-variant[^;]+;/g, '')
  .replace(/@theme\s*\{[\s\S]*?\n\}/, '')
  .replace(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n\}/g, '')
writeFileSync('src/real/app.generated.css', `:root {\n${vars}\n}\n${body}`)
console.log('synced', body.length, 'bytes')
