// Webpack loader for files under ../frontend (plan 0019 v1.5): the bare globals requestAnimationFrame,
// cancelAnimationFrame and performance resolve to the virtual clock, so only the app's components run on
// video time; Remotion itself keeps the real ones.
const path = require('node:path')
const clock = path.resolve(__dirname, 'virtual.ts').replace(/\\/g, '/')
// window.location.origin (e.g. the Hosted screen's projector link) becomes the app URL the render was asked for.
const origin = JSON.stringify(process.env.DW_APP_URL || 'https://duckwek.xyz')
module.exports = function (source) {
  source = source.replace(/window\.location\.origin/g, origin)
  return `import { requestAnimationFrame, cancelAnimationFrame, performance } from ${JSON.stringify(clock)};\n${source}`
}
