import {setTimeout} from 'node:timers/promises'
import {expect, test} from 'e2e'
import {setupApp, setupServer, signInAlice} from '../helpers.ts'

test('open post report dialog and submit spam report', async ({
  app,
  screen,
}) => {
  await setupServer('?users&follows&posts')
  await setupApp(app, screen)
  await signInAlice(screen)

  await expect(screen.getByTestId('viewHeaderHomeFeedPrefsBtn')).toBeVisible()
  const reportItem = screen.getByTestId('postDropdownReportBtn')
  const category = screen.getByTestId('report:category:Misleading')
  await screen.getByTestId('postDropdownBtn').first().tap()
  await expect(reportItem).toBeVisible()
  // iOS exposes the menu rows in accessibility before the sheet reaches their tap coordinates.
  await setTimeout(600)
  await reportItem.tap()
  await expect(category).toBeVisible({timeout: 5_000})
  // Same as above: nodes are exposed while the sheet is still animating, and
  // the sheet resizes again once a category is selected.
  await setTimeout(600)
  await category.tap()
  const spam = screen.getByTestId('report:option:Spam')
  await expect(spam).toBeVisible({timeout: 5_000})
  await setTimeout(600)
  await spam.tap()
  const submit = screen.getByTestId('report:submit')
  await expect(submit).toBeVisible({timeout: 5_000})
  await setTimeout(600)
  await submit.tap()
  await expect(screen.getByTestId('report:dialog')).toBeHidden()
})
