import {expect, test} from 'e2e'
import {setupApp, setupServer, signInAlice} from '../helpers.ts'

test('compose text post, reply, and quote post', async ({app, screen}) => {
  await setupServer('?users')
  await setupApp(app, screen)
  await signInAlice(screen)

  // Publish text post
  await expect(screen.getByTestId('composeFAB')).toBeVisible()
  await screen.getByTestId('composeFAB').tap()
  await screen.getByTestId('composerTextInput').fill('Post text only')
  await screen.getByTestId('composerPublishBtn').tap()
  await expect(screen.getByTestId('composePostView')).toBeHidden({
    timeout: 15_000,
  })

  // Publish post with link card (retry tap in case iOS toast/sheet transition is still settling)
  await expect(async () => {
    await screen.getByTestId('composeFAB').tap()
    await expect(screen.getByTestId('composerTextInput')).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await screen
    .getByTestId('composerTextInput')
    .fill('Post with a https://example.com link card')
  await screen.getByTestId('composerPublishBtn').tap()
  await expect(screen.getByTestId('composePostView')).toBeHidden({
    timeout: 15_000,
  })

  await expect(async () => {
    await screen.getByTestId('bottomBarProfileBtn').tap()
    await expect(screen.getByTestId('profileView')).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await expect(screen.getByText(/Post with a .*link card/).first()).toBeVisible(
    {timeout: 15_000},
  )

  // Reply to post
  await expect(async () => {
    await screen.getByTestId('replyBtn').first().tap()
    await expect(screen.getByTestId('composerPublishBtn')).toBeVisible({
      timeout: 3_000,
    })
  }).toPass({timeout: 15_000})
  await screen.getByTestId('composerTextInput').fill('Reply text only')
  await screen.getByTestId('composerPublishBtn').tap()
  await expect(screen.getByTestId('composePostView')).toBeHidden({
    timeout: 15_000,
  })

  // Quote post
  await expect(async () => {
    await screen.getByTestId('repostBtn').first().tap()
    await expect(screen.getByTestId('quoteBtn')).toBeVisible({timeout: 3_000})
  }).toPass({timeout: 15_000})
  await screen.getByTestId('quoteBtn').tap()
  await expect(screen.getByTestId('composerPublishBtn')).toBeVisible()
  await screen.getByTestId('composerTextInput').fill('QP text only')
  await screen.getByTestId('composerPublishBtn').tap()
  await expect(screen.getByTestId('composePostView')).toBeHidden({
    timeout: 15_000,
  })
  await expect(screen.getByTestId('composeFAB')).toBeVisible()
})
