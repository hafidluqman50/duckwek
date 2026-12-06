import '@fontsource/lilita-one/400.css'
import '@fontsource/rubik/500.css'
import '@fontsource/rubik/700.css'
import '@fontsource/rubik/800.css'
import '@fontsource/rubik/900.css'
import '@fontsource/jetbrains-mono/700.css'
import { continueRender, delayRender } from 'remotion'

const handle = delayRender('fonts')
Promise.all([
  document.fonts.load('80px "Lilita One"'),
  document.fonts.load('900 40px "Rubik"'),
  document.fonts.load('800 40px "Rubik"'),
  document.fonts.load('700 40px "Rubik"'),
  document.fonts.load('700 40px "JetBrains Mono"'),
]).then(() => continueRender(handle), () => continueRender(handle))
