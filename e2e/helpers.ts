import {appendFileSync} from 'node:fs'
import {expect} from 'e2e'

export async function setupServer(serverPath: string) {
  const t0 = performance.now()
  const res = await fetch(`http://127.0.0.1:1986/${serverPath}`, {
    method: 'POST',
    headers: {'Content-Type': 'text/plain'},
    body: '',
  })
  if (!res.ok) {
    throw new Error(
      `setupServer(${serverPath}) failed: ${res.status} ${await res.text()}`,
    )
  }
  const setupMs = Math.round(performance.now() - t0)
  if (process.env.E2E_SETUP_LOG) {
    appendFileSync(
      process.env.E2E_SETUP_LOG,
      JSON.stringify({serverPath, setupMs}) + '\n',
    )
  }
}

export async function setupApp(app: any, screen: any) {
  await app.clearState()
  await app.open()
  await expect(screen.getByTestId('signInButton')).toBeVisible({
    timeout: 30_000,
  })
}

export async function signInAlice(screen: any) {
  const signIn = screen.getByTestId('e2eSignInAlice')
  const loggedOut = screen.getByTestId('signInButton')
  const home = screen.getByTestId('viewHeaderHomeFeedPrefsBtn')
  let firstAttempt = true
  await expect(async () => {
    if (firstAttempt || (await loggedOut.isVisible().catch(() => false))) {
      firstAttempt = false
      await signIn.tap()
    }
    await expect(home).toBeVisible({timeout: 1_500})
  }).toPass({timeout: 25_000})
  await expect(screen.getByTestId('bottomBarHomeBtn')).toBeVisible({
    timeout: 15_000,
  })
}
