import path from 'node:path'
import { Config } from '@remotion/cli/config'
import webpack from 'webpack'

Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(92)
Config.setCodec('h264')
Config.setCrf(18)
Config.setPixelFormat('yuv420p')
Config.setConcurrency(2)

// Plan 0019 v1.5: the gameplay video renders the real frontend components (frontend/ is not modified).
// `@/…` resolves into ../frontend; only the data layer is swapped for scripted mocks in src/mocks.
const FRONTEND = path.resolve(process.cwd(), '../frontend')
const MOCKS = path.resolve(process.cwd(), 'src/mocks')
// Plan 0025: the tutorial runs the real race engine (backend/ is not modified).
const ENGINE = path.resolve(process.cwd(), '../backend/app/Engine')
const APP_URL = process.env.DW_APP_URL || 'https://duckwek.xyz'
const OWN = (name: string) => path.resolve(process.cwd(), 'node_modules', name)

Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    modules: [path.resolve(process.cwd(), 'node_modules'), 'node_modules'],
    alias: {
      ...(config.resolve?.alias as Record<string, string>),
      '@/contexts/SessionContext$': path.join(MOCKS, 'session.tsx'),
      '@/lib/useRoomLive$': path.join(MOCKS, 'roomLive.ts'),
      '@/lib/sound$': path.join(MOCKS, 'sound.ts'),
      '@/http/realtime/socket$': path.join(MOCKS, 'socket.ts'),
      '@/http/profile/profileApi$': path.join(MOCKS, 'http.ts'),
      '@/http/rooms/roomsApi$': path.join(MOCKS, 'http.ts'),
      'next/navigation$': path.join(MOCKS, 'navigation.ts'),
      '@Engine': ENGINE,
      viem: OWN('viem'),
      '@': FRONTEND,
      // one React for both trees (frontend/ may have its own node_modules)
      react: OWN('react'),
      'react-dom': OWN('react-dom'),
      qrcode: OWN('qrcode'),
      remotion: OWN('remotion'),
    },
  },
  module: {
    ...config.module,
    rules: [
      ...(config.module?.rules ?? []),
      { test: /\.(ts|tsx)$/, include: FRONTEND, enforce: 'pre' as const, use: [path.resolve(process.cwd(), 'src/real/clock-loader.cjs')] },
    ],
  },
  plugins: [
    ...(config.plugins ?? []),
    new webpack.DefinePlugin({
      'process.env.NEXT_PUBLIC_APP_URL': JSON.stringify(APP_URL),
      'process.env.NEXT_PUBLIC_CHAIN_ID': JSON.stringify('143'),
      'process.env.NEXT_PUBLIC_EXPLORER_URL': JSON.stringify('https://monadscan.com'),
      'process.env.NEXT_PUBLIC_API_URL': JSON.stringify(''),
    }),
  ],
}))
