import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, te: (k) => k === 'visibility_and_sharing' })),
}))
vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn(),
}))
vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, text: u.name })),
}))

import FreeTextForm from '../free-text-form.vue'
import { getUsersApi } from '@/modules/users/users-api'
import { useI18n } from '@/composables/useI18n'

const mountForm = (value = {}, props = {}) =>
  shallowMount(FreeTextForm, {
    props: { value: { variant: 'default', content: '', ...value }, ...props },
  })

describe('FreeTextForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUsersApi.mockResolvedValue({ items: [{ id: 1, name: 'Cxo' }] })
  })

  it('loads cxo users and hands them to the access level', async () => {
    const wrapper = mountForm()
    await flushPromises()
    expect(getUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
    expect(wrapper.findComponent({ name: 'WidgetAccessLevel' }).props('cxoUsers')).toEqual([
      { id: 1, name: 'Cxo', text: 'Cxo' },
    ])
  })

  it('tolerates a response without items', async () => {
    getUsersApi.mockResolvedValue({})
    const wrapper = mountForm()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'WidgetAccessLevel' }).props('cxoUsers')).toEqual([])
  })

  it('uses the sharing heading when the translation exists', () => {
    expect(mountForm().find('h6').text()).toBe('visibility_and_sharing')
  })

  it('falls back to the plain visibility heading', () => {
    useI18n.mockReturnValueOnce({ t: (k) => k, te: () => false })
    expect(mountForm().find('h6').text()).toBe('visibility')
  })

  it('selects a layout variant on click', async () => {
    const value = { variant: 'default', content: '' }
    const wrapper = mountForm(value)
    const buttons = wrapper.findAll('button')
    expect(buttons).toHaveLength(2)
    await buttons[1].trigger('click')
    expect(wrapper.props('value').variant).toBe('header')
  })

  it('disables the layout buttons when disabled', () => {
    const wrapper = mountForm({}, { disabled: true })
    wrapper.findAll('button').forEach((b) => expect(b.attributes('disabled')).toBeDefined())
  })

  it('counts text length without markup and flags overflow', () => {
    const ok = mountForm({ content: '<p>abc<b>de</b></p>' })
    expect(ok.text()).toContain('5 / 600')
    const over = mountForm({ content: `<p>${'a'.repeat(601)}</p>` })
    expect(over.text()).toContain('601 / 600')
    expect(over.find('.text-\\[var\\(--secondary-red\\)\\]').exists()).toBe(true)
  })
})
