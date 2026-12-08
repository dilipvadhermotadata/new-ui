import { test, expect } from '@playwright/test'
import { waitForFormLoad } from './my-tasks.fixture'
import { MyTasksCreatePage } from './MyTasksListPage'

/**
 * CREATE PAGE — Dev Owned
 *
 * Happy-path render + navigation on /my-tasks/create.
 * The task form is dynamic (fields come from /module/task/form), so we
 * assert structural elements only — actual create-flow correctness is QA.
 */
test.describe('My-Tasks - Create page (Authenticated)', () => {

  test('page header is visible', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    await expect(createPage.header).toBeVisible()
  })

  test('submit button #create-btn is visible', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    await expect(createPage.submitBtn).toBeVisible()
  })

  test('cancel button #cancel-btn is visible', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    await expect(createPage.cancelBtn).toBeVisible()
  })

  test('cancel button navigates back to /my-tasks', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    await createPage.cancelBtn.click()
    // backLinkUrl default in create.vue → my-tasks route
    await page.waitForURL(/\/my-tasks(\/?|\?.*)?$/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/my-tasks(\/?|\?.*)?$/)
    await expect(page).not.toHaveURL(/\/my-tasks\/create/)
  })

  test('clicking submit on empty form does not navigate away', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    // Click submit without filling required fields. The TaskForm should
    // either show a validation error or keep us on the create page.
    await createPage.submitBtn.click()
    await page.waitForTimeout(1500)
    // STRONG: URL must still be /my-tasks/create (no successful redirect).
    await expect(page).toHaveURL(/\/my-tasks\/create/)
  })

  // ── Form Validation Surface ────────────────────────────────────────────────
  // Industry standard: required-field indicators must render and validation
  // messages must surface inline after a bad submit.

  test('Subject field is marked required with a red asterisk', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    // Ant Design renders required marker as `.ant-form-item-required` OR an
    // explicit `*` near the label. Either flavour confirms the contract.
    const subjectLabel = page.getByText(/^Subject\s*\*?$/i).first()
    await expect(subjectLabel).toBeVisible()
    const labelHtml = await subjectLabel.evaluate((el) => el.outerHTML).catch(() => '')
    const labelText = (await subjectLabel.textContent()) || ''
    const hasMarker =
      labelText.includes('*') ||
      labelHtml.includes('ant-form-item-required') ||
      labelHtml.includes('required')
    expect(hasMarker, `Subject label is missing a required marker: ${labelText}`).toBeTruthy()
  })

  test('submitting empty form surfaces an inline validation error', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    await createPage.submitBtn.click()
    await page.waitForTimeout(1500)
    // STRONG: at least one Ant Design field-explain error must be visible.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing',
    ).toBeVisible()
  })

  test('Subject input renders with placeholder "Subject"', async ({ page }) => {
    const createPage = new MyTasksCreatePage(page)
    await createPage.goto()
    await waitForFormLoad(page)
    const subjectInput = page.locator('input[placeholder="Subject"]').first()
    await expect(subjectInput).toBeVisible()
    await expect(subjectInput).toBeEditable()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create flow — fill subject + required fields → submit → new task in list
// QA: Form-rule conditional fields — fields appear/disappear by trigger field
// QA: Query-param contexts — ?moduleName=project hides end-time, shows duration
// QA: Linkage params — ?taskParentId + ?taskParentModel persist on submit
// QA: ignoreFormRules=true bypasses form-rule logic on create
