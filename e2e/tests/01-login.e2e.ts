import {expect, test} from 'e2e'
import {setupApp, setupServer} from '../helpers.ts'

test('sign in with custom PDS server', async ({app, screen}) => {
  await setupServer('?users')
  await setupApp(app, screen)

  await screen.getByTestId('e2eOpenLoggedOutView').tap()
  await screen.getByTestId('signInButton').tap()

  await screen.getByTestId('selectServiceButton').tap()
  await screen.getByTestId('manualSelectBtn').tap()
  await screen
    .getByTestId('customServerTextInput')
    .fill('http://localhost:3000')
  await screen.getByTestId('doneBtn').tap()

  await screen.getByTestId('loginUsernameInput').fill('Alice')
  await screen.getByTestId('loginPasswordInput').fill('hunter2')
  await screen.getByTestId('loginNextButton').tap()

  await expect(screen.getByText('Following')).toBeVisible({timeout: 30_000})
})
