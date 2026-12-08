import { test, expect } from '@playwright/test'
import { navigateTo } from './ai-studio.fixture'

/**
 * SEARCH TESTS — Dev Owned
 *
 * The Agents/Teams tabs host a FlotoSearchBar configured as a FIELD-
 * qualification builder (`allow-keywords=false`, `prevent-supported-api=true`).
 * Verified via MCP: free-text + Enter fires NO search request — searching
 * requires selecting a field/qualification. So Dev coverage here is limited to
 * the structural surface: the search input and filter control render and are
 * interactive. Field-qualified search RESULTS are QA territory.
 */
const SEARCH_PLACEHOLDER = 'Select field to search...'

test.describe('AI Studio — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('search bar renders and accepts text input', async ({ page }) => {
    const searchInput = page.locator(`input[placeholder="${SEARCH_PLACEHOLDER}"]`).first()
    await expect(searchInput).toBeVisible()
    await expect(searchInput).toBeEnabled()
    // STRONG: input must hold what we type
    await searchInput.fill('specialist')
    await expect(searchInput).toHaveValue('specialist')
  })

  test('filter control "All Agents" is present and enabled', async ({ page }) => {
    const filterBtn = page.getByRole('button', { name: 'All Agents' }).first()
    await expect(filterBtn).toBeVisible()
    await expect(filterBtn).toBeEnabled()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Select a field qualification + value → list filters to matching agents
// QA: Filter dropdown selection ("My Agents" etc.) → list refetches correctly
// QA: Persisted search criteria survive tab switch and reload
// QA: Search a known agent name via field search → exactly that card appears
