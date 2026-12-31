import {expect, test} from 'e2e'
import {setupApp, setupServer, signInAlice} from '../helpers.ts'

test('follow, unfollow, mute and unmute a user on profile screen', async ({
  app,
  screen,
}) => {
  await setupServer('?users&posts&feeds')
  await setupApp(app, screen)
  await signInAlice(screen)

  await expect(async () => {
    await screen.getByLabel('Search').tap()
    await expect(screen.getByTestId('searchScreenInput')).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await screen.getByTestId('searchScreenInput').fill('b')
  await screen.getByTestId('searchAutoCompleteResult-bob.test').tap()
  await expect(screen.getByTestId('profileView')).toBeVisible()

  await screen.getByTestId('followBtn').tap()
  await expect(screen.getByTestId('unfollowBtn')).toBeVisible()
  await screen.getByTestId('unfollowBtn').tap()
  await expect(screen.getByTestId('followBtn')).toBeVisible()

  await screen.getByTestId('profileHeaderDropdownBtn').tap()
  await screen.getByTestId('profileHeaderDropdownMuteBtn').tap()
  await expect(screen.getByText(/Account Muted/i)).toBeVisible()

  await screen.getByTestId('profileHeaderDropdownBtn').tap()
  await screen.getByTestId('profileHeaderDropdownMuteBtn').tap()
  await expect(screen.getByText(/Account Muted/i)).toBeHidden()
})
