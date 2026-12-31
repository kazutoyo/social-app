# Bluesky E2E with e2e

This local suite ports seven Maestro scenarios and runs the same TypeScript tests against petasos and the iOS Simulator. The upstream Maestro workflow remains available for its other scenarios.

Run the Bluesky test fixture server from the repository root with `pnpm e2e:mock-server`. If using an existing test PostgreSQL and Redis instance with the ports defined in `dev-env/package.json`, run `pnpm --dir dev-env start:external`. Both targets use the same fixture server, so run them sequentially.

Install the dependencies with `npm ci` in this directory. The local petasos dependency currently assumes the checkout paths used in this workspace. For the petasos target, set `PETASOS_RN` to the path to the petasos host and build the bundle from the Bluesky repository root.

```sh
mkdir -p petasos/build/assets-ios
bash petasos/bundle.sh ios petasos/build/ios.js petasos/build/assets-ios
PETASOS_ALLOW_MISMATCH=1 node ../petasos/src/pack.mjs ios \
  petasos/build/ios.js petasos/build/ios.hbc --assets=petasos/build/assets-ios \
  --app=. --optimize petasos/mocks.js
```

The workspace host uses a different MMKV version from the app, so this setup enables petasos' compatibility override. For Simulator, build and install the Bluesky E2E app (`xyz.blueskyweb.app`) from the repository root with `pnpm e2e:build --configuration Release`, then set `IOS_UDID` to its simulator UDID. The config has defaults for this workspace.

```sh
npm run test:petasos
npm run test:simulator
```

## Comparison video

Use fresh output directories on each run. Use the same test selection and order in all four runs. The example includes fixture setup in the timing. Recording is separate because recording overhead differs between engines.

```sh
npm run test:petasos -- --video off --output .bench-petasos
npm run test:simulator -- --video off --output .bench-simulator
npm run test:petasos -- --video on --output .video-petasos
npm run test:simulator -- --video on --output .video-simulator
node make-comparison-video.mjs
```

If Simulator recording reports an unsafe Swift cache directory, start a fresh agent-device daemon with private state and cache directories under macOS's per-user temporary directory.

```sh
export AGENT_DEVICE_STATE_DIR="$(mktemp -d "${TMPDIR%/}/bluesky-agent.XXXXXX")"
export AGENT_DEVICE_SWIFT_CACHE_DIR="$(mktemp -d "${TMPDIR%/}/bluesky-swift.XXXXXX")"
```

The renderer requires `ffmpeg` and `ffprobe`. It rescales each clip to the duration measured with recording off. To exclude fixture setup, set `E2E_SETUP_LOG` to a fresh absolute JSONL path for each benchmark and provide those paths to the renderer using `--petasos-setup` and `--sim-setup`. If rendering a subset from larger reports, pass the exact comma-separated test paths with `--tests`.
