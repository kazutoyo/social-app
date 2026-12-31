import {expect, test} from 'e2e'
import {setupApp, setupServer, signInAlice} from '../helpers.ts'

test('edit and clear profile display name and bio', async ({app, screen}) => {
  await setupServer('?users&posts&feeds')
  await setupApp(app, screen)
  await signInAlice(screen)

  await screen.getByTestId('bottomBarProfileBtn').tap()

  // Open and cancel edit profile modal
  await screen.getByTestId('profileHeaderEditProfileButton').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeVisible()
  await screen.getByTestId('editProfileCancelBtn').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeHidden({
    timeout: 15_000,
  })

  // Edit display name and description
  await screen.getByTestId('profileHeaderEditProfileButton').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeVisible()
  await screen.getByTestId('editProfileDisplayNameInput').fill('Alicia')
  await screen
    .getByTestId('editProfileDescriptionInput')
    .fill('One cool hacker')
  await screen.getByTestId('editProfileSaveBtn').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeHidden({
    timeout: 15_000,
  })

  await expect(screen.getByTestId('profileHeaderDisplayName')).toHaveText(
    /Alicia/,
  )

  // Clear display name back to handle
  await screen.getByTestId('profileHeaderEditProfileButton').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeVisible()
  await screen.getByTestId('editProfileDisplayNameInput').fill('')
  await screen.getByTestId('editProfileSaveBtn').tap()
  await expect(screen.getByTestId('editProfileModal')).toBeHidden({
    timeout: 15_000,
  })

  await expect(screen.getByTestId('profileHeaderDisplayName')).toHaveText(
    /alice\.test/,
  )
})
