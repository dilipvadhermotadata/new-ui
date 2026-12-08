import {
  test,
  expect,
  ADMIN_URL,
  LOGGED_IN_USER_MODULES,
  actionPicker,
  buildRule,
  chooseOption,
  createRule,
  deleteRule,
  fetchActionTargets,
  getLoggedInUser,
  navigateAndCaptureBearer,
  navigateTo,
  openPicker,
  openRuleEditor,
  quarantineExistingRules,
  readFieldByLabel,
  readFromSourceSections,
  waitForFieldByLabel,
} from './form-rule-execution.fixture'

/**
 * Improvement 41970 / LUM_001 — Logged-in User field mapping via Form Rules.
 *
 * Set Value > From must offer a "Logged-in User Fields" section alongside
 * "Requester Fields", scoped to Request / Problem / Change, filtered by field
 * type, and must resolve at runtime against the logged-in user rather than the
 * ticket's requester.
 */

const REQUESTER_SECTION = 'Requester Fields'
const LOGGED_IN_SECTION = 'Logged-in User Fields'

/** Drive the builder to Set Value > <target> > From and open the source list. */
async function openFromSourceList(page, targetLabel) {
  await openRuleEditor(page)
  await page.getByRole('button', { name: 'Add Action' }).click()

  await openPicker(actionPicker(page, 0))
  await chooseOption(page, 'Set Value')

  await openPicker(actionPicker(page, 1))
  await chooseOption(page, targetLabel)

  await openPicker(page.locator('input[title="To"]'))
  await chooseOption(page, 'From')

  await page.locator('#value-input .ant-input-suffix').click()
}

test.describe('LUM_001 — Set Value > From offers Logged-in User Fields', () => {
  for (const moduleName of LOGGED_IN_USER_MODULES) {
    test(`${moduleName}: Location target lists both Requester and Logged-in User sections`, async ({
      page,
    }) => {
      await navigateTo(page, `${ADMIN_URL}/${moduleName}`)
      await openFromSourceList(page, 'Location')

      const sections = await readFromSourceSections(page)
      expect(Object.keys(sections)).toContain(LOGGED_IN_SECTION)
      expect(Object.keys(sections)).toContain(REQUESTER_SECTION)
      expect(sections[LOGGED_IN_SECTION]).toContain('Location')
    })
  }

  test('request: a user-type target offers Manager under Logged-in User Fields, plus a Request Fields section', async ({
    page,
  }) => {
    await navigateTo(page, `${ADMIN_URL}/request`)
    await openFromSourceList(page, 'Requester')

    const sections = await readFromSourceSections(page)
    expect(sections[LOGGED_IN_SECTION]).toContain('Manager')
    expect(Object.keys(sections)).toContain('Request Fields')
    expect(sections['Request Fields']).toContain('Assignee')
  })

  test('request: text target filters sources to text-typed fields only', async ({ page }) => {
    await navigateTo(page, `${ADMIN_URL}/request`)
    await openFromSourceList(page, 'req New Text Input')

    const sections = await readFromSourceSections(page)
    const sources = sections[LOGGED_IN_SECTION]
    expect(sources).toEqual(expect.arrayContaining(['Contact No.', 'Email', 'Name', 'Logon Name']))
    // Location is a location-typed source — it must not cross-map onto text.
    expect(sources).not.toContain('Location')
  })

  test('task is out of scope — Set Value offers no From option at all', async ({ page }) => {
    await navigateTo(page, `${ADMIN_URL}/task`)
    await openRuleEditor(page)
    await page.getByRole('button', { name: 'Add Action' }).click()

    await openPicker(actionPicker(page, 0))
    await chooseOption(page, 'Set Value')
    await openPicker(actionPicker(page, 1))
    await chooseOption(page, 'Assignee')

    await expect(page.locator('input[title="To"]')).toBeDisabled()
  })
})

test.describe('LUM_001 — runtime resolution', () => {
  let bearer
  let restoreRules
  let seededRuleId

  test.beforeEach(async ({ page }) => {
    bearer = await navigateAndCaptureBearer(page, `${ADMIN_URL}/request`)
    restoreRules = await quarantineExistingRules(page, bearer, 'request')
  })

  test.afterEach(async ({ page }) => {
    if (seededRuleId) {
      await deleteRule(page, bearer, seededRuleId)
      seededRuleId = null
    }
    if (restoreRules) await restoreRules()
  })

  test('Location populates from the logged-in user, not a literal source key', async ({ page }) => {
    const me = await getLoggedInUser(page)
    test.skip(
      !me.locationId,
      'logged-in user has no Location on their profile — nothing to resolve'
    )

    const targets = await fetchActionTargets(page, bearer, 'request')
    const locationLabel = targets.locationId
    expect(locationLabel, 'locationId must be an action target').toBeTruthy()

    seededRuleId = await createRule(
      page,
      bearer,
      'request',
      buildRule({
        name: 'e2e LUM — location from logged-in user',
        event: 'on_form_load',
        actions: [
          {
            actionType: 'set_value',
            fieldKey: 'locationId',
            fieldValue: 'logged_in_user.locationId',
            setFieldActionType: 'from',
          },
        ],
      })
    )

    await navigateTo(page, '/t/request/create')
    await waitForFieldByLabel(page, locationLabel)
    await expect
      .poll(async () => (await readFieldByLabel(page, locationLabel)).value, { timeout: 30000 })
      .toBeTruthy()

    const rendered = (await readFieldByLabel(page, locationLabel)).value
    // The bug this guards: an unresolved mapping writes the raw source key.
    expect(rendered).not.toBe('logged_in_user.locationId')

    const expectedName = await page.evaluate((id) => {
      const state =
        document.querySelector('#app').__vue_app__.config.globalProperties.$pinia.state.value
      for (const k of Object.keys(state.location || {})) {
        const v = state.location[k]
        if (!Array.isArray(v)) continue
        const hit = v.find((o) => o && o.id === id)
        if (hit) return hit.name
      }
      return null
    }, me.locationId)

    expect(rendered).toBe(expectedName)
  })

  test('a logged_in_user mapping resolves with no requester on the form', async ({ page }) => {
    const me = await getLoggedInUser(page)
    test.skip(!me.departmentId, 'logged-in user has no Department on their profile')

    const targets = await fetchActionTargets(page, bearer, 'request')

    seededRuleId = await createRule(
      page,
      bearer,
      'request',
      buildRule({
        name: 'e2e LUM — department from logged-in user',
        event: 'on_form_load',
        actions: [
          {
            actionType: 'set_value',
            fieldKey: 'departmentId',
            fieldValue: 'logged_in_user.departmentId',
            setFieldActionType: 'from',
          },
        ],
      })
    )

    await navigateTo(page, '/t/request/create')
    await waitForFieldByLabel(page, targets.departmentId)

    // Requester is still empty here, so anything resolved through the requester
    // context would come back blank. A populated Department proves the
    // logged_in_user branch reads its own context.
    const requester = await readFieldByLabel(page, targets.requester)
    expect(requester.value).toBe('')

    await expect
      .poll(async () => (await readFieldByLabel(page, targets.departmentId)).value, {
        timeout: 30000,
      })
      .toBeTruthy()
  })
})
