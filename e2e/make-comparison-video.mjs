#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

function arg(flag) {
  const i = process.argv.indexOf(flag)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const petasosBenchDir = resolve(arg('--petasos-bench') || '.bench-petasos')
const simBenchDir = resolve(arg('--sim-bench') || '.bench-simulator')
const petasosVideoDir = resolve(arg('--petasos-video') || '.video-petasos')
const simVideoDir = resolve(arg('--sim-video') || '.video-simulator')
const outMp4 = resolve(arg('--out-mp4') || 'bluesky-petasos-vs-simulator.mp4')
const outGif = resolve(arg('--out-gif') || 'bluesky-petasos-vs-simulator.gif')
const petasosSetupFile = arg('--petasos-setup') ? resolve(arg('--petasos-setup')) : undefined
const simSetupFile = arg('--sim-setup') ? resolve(arg('--sim-setup')) : undefined

function readSetupMs(file) {
  if (!file) return []
  return readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line).setupMs ?? 0)
}

function readSelected(dir, setupFile) {
  const report = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))
  const results = report.run.results.filter(r => r.selected)
  const setupMs = readSetupMs(setupFile)
  if (setupFile && (results.length !== setupMs.length ||
    results.some(result => result.attempts.length !== 1))) {
    throw new Error(`Setup timings do not match the attempts in ${dir}`)
  }
  return results.map((r, index) => {
    const attempt = r.attempts.at(-1)
    const videoArt = attempt?.artifacts?.find(a => a.kind === 'video')
    return {
      file: r.file,
      title: r.titlePath.join(' > '),
      status: r.status,
      durationMs: attempt?.durationMs ?? 0,
      setupMs: setupMs[index] ?? 0,
      videoPath: videoArt ? join(dir, 'results', videoArt.path) : null,
    }
  })
}

function probeDurationSec(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    file,
  ], { encoding: 'utf8' }).trim()
  return Math.max(0.1, Number(out))
}

const requestedFiles = arg('--tests')?.split(',')
const selected = (dir, setupFile) => readSelected(dir, setupFile).filter(result =>
  !requestedFiles || requestedFiles.includes(result.file),
)
const identity = result => JSON.stringify([result.file, result.title])
const pBench = selected(petasosBenchDir, petasosSetupFile)
const sBench = selected(simBenchDir, simSetupFile)
const pVid = selected(petasosVideoDir)
const sVid = selected(simVideoDir)

const expected = pBench.map(identity)
if (!expected.length || [sBench, pVid, sVid].some(results =>
  JSON.stringify(results.map(identity)) !== JSON.stringify(expected),
)) {
  throw new Error('Expected identical tests in the same order in all four reports')
}
if (requestedFiles?.some(file => !pBench.some(result => result.file === file))) {
  throw new Error('A requested test is missing from the reports')
}
if (Boolean(petasosSetupFile) !== Boolean(simSetupFile)) {
  throw new Error('Provide setup timings for both targets or neither')
}
for (const r of [...pBench, ...sBench, ...pVid, ...sVid]) {
  if (r.status !== 'passed') {
    throw new Error(`Expected all tests passed, got ${r.status} for ${r.file}`)
  }
}

const N = pBench.length
const tmp = mkdtempSync(resolve('.video-build-'))

const PHONE_W = 312
const PHONE_H = 678
const FPS = 30

function buildScaledTrack(label, benchList, vidList) {
  const scaledClips = []
  const segments = []
  let totalSec = 0
  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i]
    const v = vidList[i]
    if (!v.videoPath || !existsSync(v.videoPath)) {
      throw new Error(`Missing video for ${label} test ${v.file}: ${v.videoPath}`)
    }
    const targetSec = (b.durationMs - b.setupMs) / 1000
    if (!Number.isFinite(targetSec) || targetSec < 1 / FPS) {
      throw new Error(`Invalid benchmark duration for ${label} test ${b.file}`)
    }
    const rawSec = probeDurationSec(v.videoPath)
    const speedFactor = targetSec / rawSec
    const start = totalSec
    totalSec += targetSec
    segments.push({ title: b.title, start, end: totalSec })

    const clipOut = join(tmp, `${label}_${String(i).padStart(2, '0')}.mp4`)
    execFileSync('ffmpeg', [
      '-y', '-i', v.videoPath,
      '-vf', `setpts=(${speedFactor.toFixed(6)})*PTS,fps=${FPS},scale=${PHONE_W}:${PHONE_H}:force_original_aspect_ratio=decrease,pad=${PHONE_W}:${PHONE_H}:(ow-iw)/2:(oh-ih)/2:color=#0b0e11,setsar=1`,
      '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-t', targetSec.toFixed(3),
      clipOut,
    ], { stdio: 'pipe' })
    scaledClips.push(clipOut)
    console.log(`[${label}] ${b.file}: raw=${rawSec.toFixed(2)}s -> target=${targetSec.toFixed(2)}s`)
  }

  const listFile = join(tmp, `${label}_concat.txt`)
  writeFileSync(listFile, scaledClips.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join('\n') + '\n')
  const trackOut = join(tmp, `${label}_track.mp4`)
  execFileSync('ffmpeg', [
    '-y', '-f', 'concat', '-safe', '0', '-i', listFile,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p',
    trackOut,
  ], { stdio: 'pipe' })
  return { trackOut, totalSec, segments }
}

const pTrack = buildScaledTrack('petasos', pBench, pVid)
const sTrack = buildScaledTrack('simulator', sBench, sVid)

const pSec = pTrack.totalSec
const sSec = sTrack.totalSec
const holdSec = 2.8
const maxSec = Math.max(pSec, sSec)
const totalVideoSec = maxSec + holdSec
const speedup = sSec / pSec

const W = 1280
const H = 880
const LEFT_X = 188
const RIGHT_X = 780
const PHONE_Y = 128
const LEFT_CX = LEFT_X + PHONE_W / 2
const RIGHT_CX = RIGHT_X + PHONE_W / 2

const FONT_SANS = '/System/Library/Fonts/SFNS.ttf'
const FONT_MONO = '/System/Library/Fonts/SFNSMono.ttf'

const esc = s => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'")

const pDoneText = `${N} tests passed in ${pSec.toFixed(2)}s`
const sDoneText = `${N} tests passed in ${sSec.toFixed(1)}s`
const timingScope = petasosSetupFile ? 'Fixture setup excluded.' : 'Fixture setup included.'
const captionText = `Bluesky e2e · ${N} shared tests · Footage scaled to unrecorded test times. ${timingScope}`
const badgeText = `${speedup.toFixed(1)}x speedup`

function scenarioLabels(segments, centerX) {
  return segments.map(({title, start, end}) =>
    `drawtext=fontfile='${FONT_SANS}':text='${esc(title)}':fontcolor=#c6d0dc:fontsize=15:x=${centerX}-text_w/2:y=106:` +
    `enable='gte(t,${start.toFixed(3)})*lt(t,${end.toFixed(3)})',`,
  ).join('')
}

const filterComplex = [
  `color=c=#0b0e11:s=${W}x${H}:r=${FPS}:d=${totalVideoSec.toFixed(3)}[bg]`,
  `[0:v]tpad=stop_mode=clone:stop_duration=${(totalVideoSec - pSec + 1).toFixed(3)}[p_pad]`,
  `[1:v]tpad=stop_mode=clone:stop_duration=${(totalVideoSec - sSec + 1).toFixed(3)}[s_pad]`,
  `[bg]drawbox=x=${LEFT_X - 2}:y=${PHONE_Y - 2}:w=${PHONE_W + 4}:h=${PHONE_H + 4}:color=#2b313a:t=2,` +
    `drawbox=x=${RIGHT_X - 2}:y=${PHONE_Y - 2}:w=${PHONE_W + 4}:h=${PHONE_H + 4}:color=#2b313a:t=2[framed]`,
  `[framed][p_pad]overlay=${LEFT_X}:${PHONE_Y}:shortest=1[ov1]`,
  `[ov1][s_pad]overlay=${RIGHT_X}:${PHONE_Y}:shortest=1[ov2]`,
  `[ov2]` +
    `drawtext=fontfile='${FONT_SANS}':text='petasos (headless)':fontcolor=#f0f4f8:fontsize=30:x=${LEFT_CX}-text_w/2:y=30,` +
    `drawtext=fontfile='${FONT_SANS}':text='iOS Simulator':fontcolor=#f0f4f8:fontsize=30:x=${RIGHT_CX}-text_w/2:y=30,` +
    `drawtext=fontfile='${FONT_MONO}':text='%{eif\\:trunc(t)\\:d}.%{eif\\:mod(trunc(t*100),100)\\:d\\:2}s':fontcolor=#9aa4b2:fontsize=24:x=${LEFT_CX}-text_w/2:y=78:enable='lt(t,${pSec.toFixed(3)})',` +
    `drawtext=fontfile='${FONT_MONO}':text='${esc(pDoneText)}':fontcolor=#6ee7b7:fontsize=24:x=${LEFT_CX}-text_w/2:y=78:enable='gte(t,${pSec.toFixed(3)})',` +
    `drawtext=fontfile='${FONT_MONO}':text='%{eif\\:trunc(t)\\:d}.%{eif\\:mod(trunc(t*100),100)\\:d\\:2}s':fontcolor=#9aa4b2:fontsize=24:x=${RIGHT_CX}-text_w/2:y=78:enable='lt(t,${sSec.toFixed(3)})',` +
    `drawtext=fontfile='${FONT_MONO}':text='${esc(sDoneText)}':fontcolor=#6ee7b7:fontsize=24:x=${RIGHT_CX}-text_w/2:y=78:enable='gte(t,${sSec.toFixed(3)})',` +
    scenarioLabels(pTrack.segments, LEFT_CX) +
    scenarioLabels(sTrack.segments, RIGHT_CX) +
    `drawtext=fontfile='${FONT_SANS}':text='${esc(badgeText)}':fontcolor=#34d399:fontsize=34:x=(w-text_w)/2:y=430:enable='gte(t,${sSec.toFixed(3)})',` +
    `drawtext=fontfile='${FONT_SANS}':text='${esc(captionText)}':fontcolor=#8b949e:fontsize=16:x=(w-text_w)/2:y=${H - 40}[out]`,
].join(';')

console.log(`Rendering MP4 (${totalVideoSec.toFixed(2)}s, ${speedup.toFixed(2)}x speedup)...`)
execFileSync('ffmpeg', [
  '-y',
  '-i', pTrack.trackOut,
  '-i', sTrack.trackOut,
  '-filter_complex', filterComplex,
  '-map', '[out]',
  '-t', totalVideoSec.toFixed(3),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart',
  outMp4,
], { stdio: 'inherit' })

console.log(`Rendering GIF (720px wide, 12fps)...`)
const palette = join(tmp, 'palette.png')
const gifSpeed = totalVideoSec > 25 ? (totalVideoSec / 20) : 1
const gifVf = gifSpeed > 1
  ? `setpts=PTS/${gifSpeed.toFixed(4)},fps=12,scale=720:-1:flags=lanczos`
  : `fps=12,scale=720:-1:flags=lanczos`
execFileSync('ffmpeg', ['-y', '-i', outMp4, '-vf', `${gifVf},palettegen=stats_mode=diff`, palette], { stdio: 'pipe' })
execFileSync('ffmpeg', ['-y', '-i', outMp4, '-i', palette, '-lavfi', `${gifVf} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=3`, outGif], { stdio: 'pipe' })

console.log(`DONE!\nMP4: ${outMp4}\nGIF: ${outGif}\npetasos: ${pSec.toFixed(2)}s | simulator: ${sSec.toFixed(2)}s | speedup: ${speedup.toFixed(2)}x`)
