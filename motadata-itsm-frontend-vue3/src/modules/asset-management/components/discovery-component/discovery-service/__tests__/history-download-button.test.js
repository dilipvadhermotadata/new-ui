import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

import HistoryDownloadButton from '../history-download-button.vue'

// Mirrors the real MPopover: renders ONLY the #trigger and #content named
// slots, with "Sample Popover" as the #content fallback. Under the pre-fix
// template (form in the default slot), #content fell back to "Sample Popover"
// (Issue 3). The fixed template puts the form inside <template #content>.
const MPopoverStub = {
  name: 'MPopover',
  template: `
    <div class="stub-MPopover">
      <div class="popover-trigger"><slot name="trigger" /></div>
      <div class="popover-content"><slot name="content">Sample Popover</slot></div>
    </div>`,
  methods: {
    hide() {},
    show() {},
    toggle() {},
  },
}

function mountBtn(props = {}) {
  return mount(HistoryDownloadButton, {
    props,
    global: { stubs: { MPopover: MPopoverStub } },
  })
}

describe('HistoryDownloadButton — Discovery History download', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('Issue 3: download form renders in popover #content, not the fallback', () => {
    it('does not show the "Sample Popover" fallback text', () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      expect(wrapper.find('.popover-content').text()).not.toContain('Sample Popover')
    })

    it('renders the download form (FlotoForm + format radio) inside the content slot', () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      const content = wrapper.find('.popover-content')
      expect(content.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
      expect(content.findComponent({ name: 'MRadioGroup' }).exists()).toBe(true)
    })

    it('renders the download_history trigger button', () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      expect(wrapper.find('.popover-trigger').text()).toContain('download_history')
    })
  })

  describe('Issue 4: Cancel closes the popover', () => {
    it('hide() sets isOpen to false (drives v-model:open on MPopover)', async () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      wrapper.vm.$.setupState.isOpen = true
      await nextTick()
      wrapper.vm.$.setupState.hide()
      await nextTick()
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    })

    it('clicking the Cancel button closes the popover', async () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      wrapper.vm.$.setupState.isOpen = true
      await nextTick()
      const cancelBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text().includes('cancel'))
      expect(cancelBtn).toBeTruthy()
      await cancelBtn.trigger('click')
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    })

    it('resets the format to excel each time the popover opens', async () => {
      const wrapper = mountBtn({ discoveryProcessDataId: 5 })
      wrapper.vm.$.setupState.downloadFormat = 'pdf'
      wrapper.vm.$.setupState.isOpen = true
      await nextTick()
      expect(wrapper.vm.$.setupState.downloadFormat).toBe('excel')
    })
  })

  describe('downloadDetails computed', () => {
    const excelFile = { realName: 'report.xlsx', refFileName: 'ref-xlsx' }
    const pdfFile = { realName: 'report.pdf', refFileName: 'ref-pdf' }

    it('picks the matching xlsx attachment for the default excel format', () => {
      const wrapper = mountBtn({ attachments: [excelFile, pdfFile] })
      const details = wrapper.vm.$.setupState.downloadDetails
      expect(details.url).toBe('/download/file/ref-xlsx')
      expect(details.fileName).toBe('report.xlsx')
    })

    it('picks the pdf attachment when the format switches to pdf', async () => {
      const wrapper = mountBtn({ attachments: [excelFile, pdfFile] })
      wrapper.vm.$.setupState.downloadFormat = 'pdf'
      await nextTick()
      const details = wrapper.vm.$.setupState.downloadDetails
      expect(details.url).toBe('/download/file/ref-pdf')
      expect(details.fileName).toBe('report.pdf')
    })

    it('falls back to the analytics report URL when no attachment matches', () => {
      const wrapper = mountBtn({ attachments: [], discoveryProcessDataId: 42 })
      const details = wrapper.vm.$.setupState.downloadDetails
      expect(details.url).toBe(
        '/analytics/discoveryreport?discoveryprocessdataid=42&exporttype=excel'
      )
      expect(details.fileName).toBe('discovery_report.xlsx')
    })

    it('returns undefined when there is neither an attachment nor a process id', () => {
      const wrapper = mountBtn({ attachments: [] })
      expect(wrapper.vm.$.setupState.downloadDetails).toBeUndefined()
    })
  })
})
