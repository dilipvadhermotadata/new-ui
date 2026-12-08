/**
 * Test type: Regression guards for the Phase 1 cleanup.
 *
 * Each test states the user-visible behaviour a Phase 1 commit fixed, so the
 * bug flips these red if it ever returns. Written against behaviour, not
 * internals -- none of these assert "function X was called".
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// hoisted: vi.mock factories run before module-scope consts are initialised
const { errorNotification } = vi.hoisted(() => ({ errorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification,
    successNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
    patch: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}))
vi.mock('@motadata/ui', () => ({ errorNotification: vi.fn(), successToast: vi.fn() }))

import api from '@api'
import routes from '../advanced-workflow-routes'
import { publishWorkflowApi, transformSupportedNodeActionData } from '../advanced-workflow-api'

// The real transform runs here (only HTTP is mocked), so give it a valid graph.
const WORKFLOW = { id: 1, name: 'Publish me', type: 'event', nodes: [], connections: [] }

beforeEach(() => {
  vi.clearAllMocks()
})

// ── 296bb45: the unreachable demo route was deleted ────────────────────────
describe('AW-04 / test route removal', () => {
  const childNames = routes[0].children.map((r) => r.name)

  it('no longer exposes a workflow-test route', () => {
    expect(childNames).not.toContain('admin.advanced-workflow.test')
    expect(routes[0].children.map((r) => r.path)).not.toContain('workflow-test')
  })

  it('still exposes the three routes users actually reach', () => {
    expect(childNames).toEqual([
      'admin.advanced-workflow',
      'admin.advanced-workflow.create',
      'admin.advanced-workflow.edit',
    ])
  })
})

// ── 772752e: publish errors reached callers as undefined ───────────────────
describe('AW-17a / publish failure keeps its cause', () => {
  it('rejects with the server error so a caller can read why publishing failed', async () => {
    const serverError = { response: { data: { userMessage: 'Version conflict' } } }
    api.patch.mockRejectedValue(serverError)

    // Before the fix this rejected with undefined -- the reason was destroyed
    // at the API boundary and no caller could ever surface it.
    await expect(publishWorkflowApi('request', WORKFLOW)).rejects.toBe(serverError)
  })

  it('still notifies the user with the server message', async () => {
    const { errorNotification: uiError } = await import('@motadata/ui')
    api.patch.mockRejectedValue({ response: { data: { userMessage: 'Version conflict' } } })

    await expect(publishWorkflowApi('request', WORKFLOW)).rejects.toBeTruthy()
    expect(uiError).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Version conflict' })
    )
  })
})

// ── 772752e: the permanently empty tab, and the mutated response ───────────
describe('AW-06 / AW-20a / node action support data', () => {
  const apiShape = () => ({
    actions: { request: ['create_entry'] },
    flows: { if_else: ['condition'] },
  })

  it('offers no empty app_actions tab to the picker', () => {
    const tabs = transformSupportedNodeActionData(apiShape())
    expect(tabs.map((t) => t.key)).not.toContain('app_actions')
  })

  it('still offers every tab that has content', () => {
    const tabs = transformSupportedNodeActionData(apiShape())
    expect(tabs.map((t) => t.key)).toEqual(['all', 'flows', 'actions'])
    expect(tabs.find((t) => t.key === 'flows').categories.some((c) => c.key === 'loop')).toBe(true)
  })

  it('leaves the caller’s response object untouched', () => {
    const response = apiShape()
    transformSupportedNodeActionData(response)
    expect(response.flows).toEqual({ if_else: ['condition'] })
  })

  it('is safe to call twice on the same object', () => {
    const response = apiShape()
    const first = transformSupportedNodeActionData(response)
    const second = transformSupportedNodeActionData(response)
    expect(second.map((t) => t.key)).toEqual(first.map((t) => t.key))
  })
})

// ── ffa826f: the _setup redirect used to fail silently ─────────────────────
describe('AW-17b / _setup redirect failure is visible', () => {
  const mountList = async (router, query) => {
    vi.resetModules()
    vi.doMock('vue-router', () => ({
      useRouter: () => router,
      useRoute: () => ({ params: { moduleName: 'request' }, query, meta: {} }),
    }))
    const { default: Component } = await import('../views/list.vue')
    return shallowMount(Component, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: { template: '<div />', props: ['fetchFn'] },
          FlotoLink: { template: '<a />' },
          FlotoModuleTabs: { template: '<div />' },
          FlotoDeleteBtn: { template: '<div />' },
          AutomationFilterPicker: { template: '<div />' },
        },
      },
    })
  }

  it('tells the user when the onboarding redirect fails', async () => {
    const router = { push: vi.fn(), replace: vi.fn(() => Promise.reject(new Error('no route'))) }
    const wrapper = await mountList(router, { _setup: '1' })

    await wrapper.vm.getWorkflows(10, 0)
    await new Promise((r) => setTimeout(r, 0))

    // Before the fix this was `catch (e) {}` -- the user stayed on the list
    // with no indication anything had gone wrong.
    expect(errorNotification).toHaveBeenCalled()
    vi.doUnmock('vue-router')
  })

  it('stays quiet when the redirect succeeds', async () => {
    const router = { push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }
    const wrapper = await mountList(router, { _setup: '1' })

    await wrapper.vm.getWorkflows(10, 0)
    await new Promise((r) => setTimeout(r, 0))

    expect(router.replace).toHaveBeenCalled()
    expect(errorNotification).not.toHaveBeenCalled()
    vi.doUnmock('vue-router')
  })

  it('survives a redirect that throws synchronously', async () => {
    // vue-router resolves the target location synchronously, so an unroutable
    // name throws before there is a promise to .catch. That throw happens inside
    // the list's own .then, so an unguarded call rejected the whole fetch and
    // the list rendered nothing instead of merely skipping the redirect.
    const router = {
      push: vi.fn(),
      replace: vi.fn(() => {
        throw new Error('No match for {name:"advanced-workflow.create"}')
      }),
    }
    const wrapper = await mountList(router, { _setup: '1' })

    let rejected = false
    await wrapper.vm.getWorkflows(10, 0).catch(() => {
      rejected = true
    })

    expect(rejected).toBe(false)
    expect(errorNotification).toHaveBeenCalled()
    vi.doUnmock('vue-router')
  })

  it('does not redirect at all without the _setup flag', async () => {
    const router = { push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }
    const wrapper = await mountList(router, {})

    await wrapper.vm.getWorkflows(10, 0)
    await new Promise((r) => setTimeout(r, 0))

    expect(router.replace).not.toHaveBeenCalled()
    expect(errorNotification).not.toHaveBeenCalled()
    vi.doUnmock('vue-router')
  })
})
