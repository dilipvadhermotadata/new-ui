import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

vi.mock('@/modules/patch/patch-api', () => ({
  getLanguageMap: vi.fn(),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@filters/bytes', () => ({ default: vi.fn((v) => `${v}B`) }))
vi.mock('@/modules/patch/components/patch-file-upload-btn.vue', () => ({
  default: { name: 'PatchFileUploadBtn', template: '<div class="stub-upload-btn" />' },
}))

import { getLanguageMap } from '@/modules/patch/patch-api'
import PanelFileDetails from '@/modules/patch/components/detail/sidebar-v2/panel-file-details.vue'

const baseResource = {
  status: 'draft',
  source: 'manual',
  platform: 'windows',
  downloadFileDetails: [
    { fileName: 'f1.msu', inStoreFileName: 'ref1', size: 1024, url: 'http://x/1', langCode: 'en' },
    { fileName: 'f2.msu', inStoreFileName: 'ref2', size: 2048, url: 'http://x/2', langCode: 'fr' },
  ],
}

describe('PanelFileDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getLanguageMap.mockResolvedValue({ languageMap: { en: 'English', fr: 'French' } })
  })

  function mountPanel(props = {}) {
    return shallowMount(PanelFileDetails, {
      props: {
        resource: baseResource,
        resourceId: 1,
        updateApi: vi.fn().mockResolvedValue({}),
        ...props,
      },
    })
  }

  it('fetches the language map on mount', () => {
    mountPanel()
    expect(getLanguageMap).toHaveBeenCalled()
  })

  it('renders a card for every file once built', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const items = wrapper.findAll('.card-list-item')
    expect(items).toHaveLength(2)
    expect(items[0].text()).toContain('f1.msu')
    expect(items[1].text()).toContain('f2.msu')
  })

  it('renders the empty state when there are no download file details', async () => {
    const wrapper = mountPanel({ resource: { ...baseResource, downloadFileDetails: [] } })
    await flushPromises()
    expect(wrapper.find('.overview-empty').exists()).toBe(true)
    expect(wrapper.find('.overview-empty').text()).toBe('no_files_found')
  })

  it('filters out empty entries from downloadFileDetails', async () => {
    const wrapper = mountPanel({
      resource: { ...baseResource, downloadFileDetails: [{}, ...baseResource.downloadFileDetails] },
    })
    await flushPromises()
    expect(wrapper.findAll('.card-list-item')).toHaveLength(2)
  })

  it('slices the visible items to the limit prop when provided', async () => {
    const wrapper = mountPanel({ limit: 1 })
    await flushPromises()
    expect(wrapper.findAll('.card-list-item')).toHaveLength(1)
  })

  it('exposes extraCount reflecting items beyond the limit', async () => {
    const wrapper = mountPanel({ limit: 1 })
    await flushPromises()
    expect(wrapper.vm.extraCount).toBe(1)
  })

  it('rebuilds the file list when resource.downloadFileDetails changes', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.setProps({
      resource: {
        ...baseResource,
        downloadFileDetails: [
          {
            fileName: 'f3.msu',
            inStoreFileName: 'ref3',
            size: 512,
            url: 'http://x/3',
            langCode: 'en',
          },
        ],
      },
    })
    await flushPromises()
    const items = wrapper.findAll('.card-list-item')
    expect(items).toHaveLength(1)
    expect(items[0].text()).toContain('f3.msu')
  })

  // The global FlotoCardList stub ignores #item; render it through a
  // ResourceRowCard stub that exposes the actions, body and row props.
  const itemStubs = {
    FlotoCardList: {
      props: ['items'],
      template:
        '<div><div v-for="item in items" :key="item.id" class="row"><slot name="item" :item="item" /></div></div>',
    },
    ResourceRowCard: {
      name: 'ResourceRowCard',
      props: ['title', 'subtitle', 'open', 'titleWrap'],
      template:
        '<div class="rrc"><div class="rrc-subtitle"><slot name="subtitle" /></div><slot name="actions" /><div v-if="open" class="rrc-body"><slot name="body" /></div></div>',
    },
  }

  function mountWithItems(props = {}) {
    return shallowMount(PanelFileDetails, {
      props: {
        resource: baseResource,
        resourceId: 1,
        updateApi: vi.fn().mockResolvedValue({}),
        ...props,
      },
      global: { stubs: itemStubs },
    })
  }

  it('shows size, language, OS version and architecture under each file', async () => {
    const wrapper = mountWithItems({
      resource: {
        ...baseResource,
        downloadFileDetails: [
          { ...baseResource.downloadFileDetails[0], osName: 'Windows 11', arch: 'bit_64' },
        ],
      },
    })
    await flushPromises()
    const specs = wrapper.findAll('.rrc-body dd').map((d) => d.text())
    expect(wrapper.findAll('.rrc-body dt').map((d) => d.text())).toEqual([
      'size',
      'language',
      'os_version',
      'architecture',
    ])
    expect(specs).toEqual(['1024B', 'English', 'Windows 11', '64 BIT'])
  })

  it('falls back to --- for missing OS version and architecture', async () => {
    const wrapper = mountWithItems()
    await flushPromises()
    const specs = wrapper.findAll('.rrc-body dd').map((d) => d.text())
    expect(specs.slice(2, 4)).toEqual(['---', '---'])
  })

  it('folds the specs into one subtitle line in the compact preview, skipping missing ones', async () => {
    const wrapper = mountWithItems({
      compact: true,
      resource: {
        ...baseResource,
        downloadFileDetails: [{ ...baseResource.downloadFileDetails[0], osName: 'Windows 11' }],
      },
    })
    await flushPromises()
    const row = wrapper.findComponent({ name: 'ResourceRowCard' })
    expect(row.props('open')).toBe(false)
    expect(wrapper.find('.rrc-body').exists()).toBe(false)
    const subtitle = wrapper.find('.rrc-subtitle').text().replace(/\s+/g, ' ')
    // Spacing around the dots comes from the real subtitle's flex gap.
    expect(subtitle).toBe('1024B·language: English·os_version: Windows 11')
  })

  it('leaves a missing size out of the compact summary but keeps --- in the grid', async () => {
    const noSize = { ...baseResource.downloadFileDetails[0], size: undefined }
    const resource = { ...baseResource, downloadFileDetails: [noSize] }

    const compact = mountWithItems({ compact: true, resource })
    await flushPromises()
    expect(compact.find('.rrc-subtitle').text().replace(/\s+/g, ' ')).toBe('language: English')

    const full = mountWithItems({ resource })
    await flushPromises()
    expect(full.findAll('.rrc-body dd')[0].text()).toBe('---')
  })

  it('emits refresh with the download_url reason after a delete completes', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountWithItems({ updateApi, resource: { ...baseResource, status: 'draft' } })
    await flushPromises()

    const deleteBtn = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.exists()).toBe(true)
    await deleteBtn.vm.$emit('confirm')
    await flushPromises()

    expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['download_url']])
  })

  it('exposes loading state that resolves to false after fetch', async () => {
    const wrapper = mountPanel()
    expect(wrapper.vm.loading).toBe(true)
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  // The global FlotoCardList stub drops the #header slot, and i18n-t has no
  // plugin here — render both so the bolded count is reachable.
  const headerStubs = {
    FlotoCardList: {
      props: ['items'],
      template: '<div><div class="list-header"><slot name="header" /></div></div>',
    },
    'i18n-t': {
      props: ['keypath', 'plural', 'tag'],
      template:
        '<span class="i18n-t" :data-keypath="keypath" :data-plural="plural"><slot name="count" /></span>',
    },
  }

  it('renders the file count bold through the i18n count slot', async () => {
    const wrapper = shallowMount(PanelFileDetails, {
      props: { resource: baseResource, resourceId: 1, updateApi: vi.fn().mockResolvedValue({}) },
      global: { stubs: headerStubs },
    })
    await flushPromises()
    const msg = wrapper.find('.i18n-t')
    expect(msg.attributes('data-keypath')).toBe('files_count')
    expect(msg.attributes('data-plural')).toBe('2')
    expect(msg.find('.detail-title').text()).toBe('2')
  })
})
