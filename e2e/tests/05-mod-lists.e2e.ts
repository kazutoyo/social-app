import {expect, test} from 'e2e'
import {setupApp, setupServer, signInAlice} from '../helpers.ts'

test('create moderation list and toggle mute/block subscriptions', async ({
  app,
  screen,
}) => {
  await setupServer('?users&follows&labels')
  await setupApp(app, screen)
  await signInAlice(screen)

  await screen.getByLabel('Open drawer menu').tap()
  await screen.getByTestId('menuItemButton-Settings').tap()
  await screen.getByLabel('Moderation tools').tap()
  await screen.getByTestId('moderationlistsBtn').tap()
  await screen.getByText(/New list/i).tap()

  await screen.getByTestId('editListNameInput').fill('Muted Users')
  await screen.getByTestId('editListDescriptionInput').fill('Shhh')
  await screen.getByText(/^Save$/i).tap()

  await expect(screen.getByTestId('editListNameInput')).toBeHidden({
    timeout: 15_000,
  })
  await expect(screen.getByText('Muted Users').first()).toBeVisible()
  await expect(screen.getByText('Shhh').first()).toBeVisible()

  await expect(async () => {
    await screen.getByTestId('subscribeBtn').tap()
    await expect(screen.getByText(/Mute accounts/i)).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await screen.getByText(/Mute accounts/i).tap()
  const confirmMute = screen.getByTestId('confirmBtn')
  const unmuteButton = screen.getByLabel('Unmute')
  await expect(async () => {
    if (await confirmMute.isVisible()) await confirmMute.tap()
    await expect(unmuteButton).toBeVisible({timeout: 2_000})
  }).toPass({timeout: 12_000})
  await unmuteButton.tap()

  await expect(async () => {
    await screen.getByTestId('subscribeBtn').tap()
    await expect(screen.getByText(/Block accounts/i)).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await screen.getByText(/Block accounts/i).tap()
  const confirmBlock = screen.getByTestId('confirmBtn')
  const unblockButton = screen.getByLabel('Unblock')
  await expect(async () => {
    if (await confirmBlock.isVisible()) await confirmBlock.tap()
    await expect(unblockButton).toBeVisible({timeout: 2_000})
  }).toPass({timeout: 12_000})
  await unblockButton.tap()
})
