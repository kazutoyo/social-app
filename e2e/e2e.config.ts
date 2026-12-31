import {mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mobile} from '@e2e-dev/mobile'
import {petasos} from 'petasos/e2e'

if (!process.env.AGENT_DEVICE_STATE_DIR) {
  const dir = join(tmpdir(), 'agent-device')
  mkdirSync(dir, {recursive: true, mode: 0o700})
  process.env.AGENT_DEVICE_STATE_DIR = dir
}

const simulatorUdid =
  process.env.IOS_UDID || '5A77971E-D68F-463B-B7B3-3398ED8B332A'
const petasosRn =
  process.env.PETASOS_RN ||
  '/Volumes/ExternalDisk/Users/kazutoyo/.cache/petasos/host-23b2b126e7a7-sdk59-darwin-arm64'
process.env.PETASOS_RN = petasosRn

export default {
  tests: 'tests/*.e2e.ts',
  workers: 1,
  timeout: 90_000,
  targets: [
    {
      name: 'petasos',
      engine: petasos({
        platform: 'ios',
        device: 'iphone-17',
        bundle: '../petasos/build/ios.hbc',
        tester: `${petasosRn}/private/react-native-fantom/build/tester-opt/fantom_tester`,
        network(request) {
          const url = new URL(request.url)
          const local =
            url.hostname === 'localhost' || url.hostname === '127.0.0.1'
          /*
           * Tests never use chat, and the dev-env PDS takes ~1s to 401 these
           * polling requests. Answer them instantly instead.
           */
          if (local && url.pathname.includes('chat.bsky.convo')) {
            return Response.json(
              {
                error: 'AuthenticationRequired',
                message: 'chat unavailable in e2e',
              },
              {status: 401},
            )
          }
          /*
           * Geolocation, feature flags, analytics, labelers and trends hit
           * production endpoints. They are irrelevant to these tests and slow;
           * failing fast is equivalent to being offline.
           */
          if (!local) {
            return Response.json(
              {error: 'Offline', message: 'external network disabled in e2e'},
              {status: 503},
            )
          }
          return fetch(request)
        },
        allowMismatch: true,
      }),
      app: {
        linkBase: 'bluesky://',
        permissions: {
          notifications: 'grant',
          camera: 'grant',
          microphone: 'grant',
          photos: 'grant',
          contacts: 'grant',
        },
      },
    },
    {
      name: 'simulator',
      engine: mobile({
        platform: 'ios',
        device: simulatorUdid,
        videoTouches: false,
      }),
      app: {
        bundleId: 'xyz.blueskyweb.app',
        linkBase: 'bluesky://',
        launchArguments: ['-AppleLanguages', '(en)', '-AppleLocale', 'en_US'],
      },
    },
  ],
}
