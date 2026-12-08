/**
 * Test type: Component — pdf-preview.vue
 * Covers content branches, drag-drop add/move/remove, and full-preview HTML pass-through.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import PdfPreview from '../pdf-preview.vue'

function build(props = {}) {
  return mount(PdfPreview, {
    props: {
      content: '<p>Hello</p>',
      zoom: 100,
      fields: [],
      insertSignatureAsHtml: false,
      contentOnlyForExport: false,
      isPreview: false,
      ...props,
    },
  })
}

describe('pdf-preview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the wrapper container', () => {
    const wrapper = build()
    expect(wrapper.find('.pdf-preview-container').exists()).toBe(true)
  })

  it('isFullPreviewHtml is true when content includes positioned-signature-field', () => {
    const wrapper = build({
      content: '<div class="positioned-signature-field"></div>',
    })
    expect(wrapper.vm.isFullPreviewHtml).toBe(true)
    expect(wrapper.find('[class~="pdf-content-wrapper"]').exists()).toBe(true)
  })

  it('isFullPreviewHtml is true when content includes pdf-content-wrapper', () => {
    const wrapper = build({
      content: '<div class="pdf-content-wrapper">x</div>',
    })
    expect(wrapper.vm.isFullPreviewHtml).toBe(true)
  })

  it('isFullPreviewHtml is false for plain content', () => {
    const wrapper = build({ content: '<p>plain</p>' })
    expect(wrapper.vm.isFullPreviewHtml).toBe(false)
  })

  it('getFieldsForPage returns only fields with matching pageIndex', () => {
    const wrapper = build({
      fields: [
        { id: 'a', x: 0, y: 0, pageIndex: 0, signerName: 'A' },
        { id: 'b', x: 0, y: 0, pageIndex: 1, signerName: 'B' },
      ],
    })
    expect(wrapper.vm.getFieldsForPage(0).map((f) => f.id)).toEqual(['a'])
    expect(wrapper.vm.getFieldsForPage(1).map((f) => f.id)).toEqual(['b'])
  })

  it('getDocuSignAnchorLabel prefers signerAlias, then signerName, then signerRole, then "Signer 1"', () => {
    const wrapper = build()
    expect(wrapper.vm.getDocuSignAnchorLabel({ signerAlias: 'A' })).toBe('A')
    expect(wrapper.vm.getDocuSignAnchorLabel({ signerName: 'B' })).toBe('B')
    expect(wrapper.vm.getDocuSignAnchorLabel({ signerRole: 'C' })).toBe('C')
    expect(wrapper.vm.getDocuSignAnchorLabel({})).toBe('Signer 1')
    expect(wrapper.vm.getDocuSignAnchorLabel(null)).toBe('Signer 1')
  })

  it('removeField filters by id, emits update:fields and field-removed', () => {
    const wrapper = build({
      fields: [
        { id: 'a', x: 0, y: 0, pageIndex: 0 },
        { id: 'b', x: 0, y: 0, pageIndex: 0 },
      ],
    })
    wrapper.vm.removeField('a')
    expect(wrapper.emitted('update:fields')[0][0]).toEqual([{ id: 'b', x: 0, y: 0, pageIndex: 0 }])
    expect(wrapper.emitted('field-removed')[0][0]).toBe('a')
  })

  it('handleDrop adds a new field when no draggedField is set', () => {
    const wrapper = build()
    const fakeEvt = makeDropEvent({
      json: { id: 's1', name: 'Alice', role: 'Signer 1' },
      clientX: 200,
      clientY: 300,
      rect: { left: 0, top: 0, width: 800, height: 1100 },
    })
    wrapper.vm.handleDrop(fakeEvt, 0)
    const updated = wrapper.emitted('update:fields')[0][0]
    expect(updated).toHaveLength(1)
    expect(updated[0].signerId).toBe('s1')
    expect(updated[0].pageIndex).toBe(0)
  })

  it('handleDrop emits insert-signature-html when insertSignatureAsHtml is true', () => {
    const wrapper = build({ insertSignatureAsHtml: true })
    const fakeEvt = makeDropEvent({
      json: { id: 's1', name: 'A', role: 'Signer 1' },
      clientX: 100,
      clientY: 100,
      rect: { left: 0, top: 0, width: 800, height: 1100 },
    })
    wrapper.vm.handleDrop(fakeEvt, 0)
    expect(wrapper.emitted('insert-signature-html')[0][0]).toMatchObject({
      signerId: 's1',
      signerName: 'A',
    })
  })

  it('handleDrop moves an existing field when draggedField is set', () => {
    const initial = { id: 'a', x: 0, y: 0, width: 150, height: 60, pageIndex: 0, signerName: 'A' }
    const wrapper = build({ fields: [initial] })
    wrapper.vm.draggedField = initial
    const fakeEvt = makeDropEvent({
      json: null,
      clientX: 150,
      clientY: 200,
      rect: { left: 0, top: 0, width: 800, height: 1100 },
    })
    wrapper.vm.handleDrop(fakeEvt, 1)
    const updated = wrapper.emitted('update:fields')[0][0]
    expect(updated[0].pageIndex).toBe(1)
    expect(updated[0].x).toBe(150)
    expect(updated[0].y).toBe(200)
  })

  it('handleDrop keeps a field inside the page content area (margins)', () => {
    const initial = { id: 'a', x: 0, y: 0, width: 150, height: 60, pageIndex: 0, signerName: 'A' }
    const wrapper = build({ fields: [initial] })
    wrapper.vm.draggedField = initial
    const margin = (57 * 4) / 3
    wrapper.vm.handleDrop(
      makeDropEvent({
        json: null,
        clientX: 5,
        clientY: 1095,
        rect: { left: 0, top: 0, width: 800, height: 1100 },
      }),
      0
    )
    const [moved] = wrapper.emitted('update:fields')[0][0]
    expect(moved.x).toBe(margin)
    expect(moved.y).toBe(1100 - margin - 60)
  })

  it('handleDragOver / handleDragLeave toggle isDraggingOver', () => {
    const wrapper = build()
    wrapper.vm.handleDragOver({}, 1)
    expect(wrapper.vm.isDraggingOver).toBe(true)
    expect(wrapper.vm.currentDragPage).toBe(1)
    wrapper.vm.handleDragLeave()
    expect(wrapper.vm.isDraggingOver).toBe(false)
    expect(wrapper.vm.currentDragPage).toBeNull()
  })

  it('handleFieldDragStart records draggedField and grab offset', () => {
    const wrapper = build()
    const evt = {
      dataTransfer: { effectAllowed: '' },
      clientX: 60,
      clientY: 40,
      // field rendered top-left at (40, 20) at 100% zoom; grab point is 20px in, 20px down
      currentTarget: { getBoundingClientRect: () => ({ left: 40, top: 20 }) },
    }
    wrapper.vm.handleFieldDragStart(evt, { id: 'x', width: 150, height: 60 }, 0)
    expect(wrapper.vm.draggedField.id).toBe('x')
    expect(wrapper.vm.draggedFieldOffset).toEqual({ x: 20, y: 20 })
    expect(evt.dataTransfer.effectAllowed).toBe('move')
  })

  it('drag start + drop places the moved field at the preview position, not under the cursor', () => {
    // Regression: dropping a moved field used to put its top-left under the cursor,
    // ignoring where inside the field it was grabbed. It must subtract the grab offset.
    const initial = { id: 'a', x: 0, y: 0, width: 150, height: 60, pageIndex: 0, signerName: 'A' }
    const wrapper = build({ fields: [initial] })
    // Grab the field 30px from its left edge and 15px from its top
    wrapper.vm.handleFieldDragStart(
      {
        dataTransfer: { effectAllowed: '' },
        clientX: 30,
        clientY: 15,
        currentTarget: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
      },
      initial,
      0
    )
    // Drop with the cursor at (200, 300)
    const dropEvt = makeDropEvent({
      json: null,
      clientX: 200,
      clientY: 300,
      rect: { left: 0, top: 0, width: 800, height: 1100 },
    })
    wrapper.vm.handleDrop(dropEvt, 1)
    const updated = wrapper.emitted('update:fields')[0][0]
    // Field top-left = cursor (200,300) minus grab offset (30,15)
    expect(updated[0].x).toBe(170)
    expect(updated[0].y).toBe(285)
    expect(updated[0].pageIndex).toBe(1)
  })

  it('handleFieldDragEnd clears draggedField', () => {
    const wrapper = build()
    wrapper.vm.draggedField = { id: 'x' }
    wrapper.vm.handleFieldDragEnd()
    expect(wrapper.vm.draggedField).toBeNull()
  })

  it('exposes renderedPages, $el, and getBoundingClientRect via defineExpose', () => {
    const wrapper = build()
    expect(wrapper.vm.renderedPages).toBeDefined()
    expect(wrapper.vm.pdfPages).toBeDefined()
    expect(typeof wrapper.vm.getBoundingClientRect).toBe('function')
  })
})

function makeDropEvent({ json, clientX, clientY, rect }) {
  const target = {
    getBoundingClientRect: () => rect,
  }
  return {
    currentTarget: target,
    clientX,
    clientY,
    dataTransfer: {
      getData: (type) => {
        if (type === 'application/json') return json ? JSON.stringify(json) : ''
        return ''
      },
    },
  }
}

/**
 * The rendered page and field markup: drag handlers wired onto the page, the
 * signature field's anchor label and remove control, and the page footer. These
 * only exist once a field is actually rendered onto a page.
 */
describe('pdf-preview rendered page and fields', () => {
  const field = (over = {}) => ({
    id: 'f1',
    pageIndex: 0,
    x: 10,
    y: 20,
    width: 120,
    height: 40,
    signerId: 's1',
    signerAlias: 'Signer A',
    ...over,
  })

  const mountWithField = (props = {}) => build({ fields: [field()], ...props })

  beforeEach(() => vi.clearAllMocks())

  it('renders a signature field onto its page', () => {
    const wrapper = mountWithField()
    expect(wrapper.find('.signature-field-ui').exists()).toBe(true)
  })

  it('labels the field with its DocuSign anchor', () => {
    const wrapper = mountWithField()
    const anchor = wrapper.find('.docusign-anchor-text')
    expect(anchor.exists()).toBe(true)
    expect(anchor.attributes('data-docusign-anchor')).toBe(anchor.text())
  })

  it('shows the page number footer', () => {
    const wrapper = mountWithField()
    expect(wrapper.find('.pdf-page-number').text()).toMatch(/^Page 1 of \d+$/)
  })

  it('removes a field from its close icon', async () => {
    const wrapper = mountWithField()

    await wrapper.findComponent({ name: 'MIcon' }).trigger('click')

    expect(wrapper.emitted('update:fields').at(-1)[0]).toEqual([])
    expect(wrapper.emitted('field-removed')).toHaveLength(1)
  })

  it('hides the remove icon and drag handle in preview mode', () => {
    const editable = mountWithField({ isPreview: false })
    expect(editable.findComponent({ name: 'MIcon' }).exists()).toBe(true)
    expect(editable.find('[draggable="true"]').exists()).toBe(true)

    const preview = mountWithField({ isPreview: true })
    expect(preview.findComponent({ name: 'MIcon' }).exists()).toBe(false)
    expect(preview.find('[draggable="true"]').exists()).toBe(false)
  })

  it('starts and ends a field drag from the field element', async () => {
    const wrapper = mountWithField()
    const el = wrapper.find('[draggable="true"]')
    const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn(), effectAllowed: '' }

    await el.trigger('dragstart', { dataTransfer, clientX: 50, clientY: 60 })
    expect(wrapper.vm.draggedField).toMatchObject({ id: 'f1', signerId: 's1' })

    await el.trigger('dragend')
    expect(wrapper.vm.draggedField).toBeNull()
  })

  it('does not start a field drag in preview mode', async () => {
    const wrapper = mountWithField({ isPreview: true })
    // no draggable element at all, so a drag simply cannot begin
    expect(wrapper.find('[draggable="true"]').exists()).toBe(false)
    expect(wrapper.vm.draggedField).toBeNull()
  })

  it('highlights the page while a field is dragged over it, and clears on leave', async () => {
    const wrapper = mountWithField()
    const page = wrapper.find('.pdf-page')

    await page.trigger('dragover')
    expect(wrapper.vm.isDraggingOver).toBe(true)

    await page.trigger('dragleave')
    expect(wrapper.vm.isDraggingOver).toBe(false)
  })

  it('ignores page drag events in preview mode', async () => {
    const wrapper = mountWithField({ isPreview: true })

    await wrapper.find('.pdf-page').trigger('dragover')

    expect(wrapper.vm.isDraggingOver).toBe(false)
  })

  it('ignores page drag events when rendering for export only', async () => {
    const wrapper = mountWithField({ contentOnlyForExport: true, isPreview: false })

    const page = wrapper.find('.pdf-page')
    if (page.exists()) {
      await page.trigger('dragover')
    }

    expect(wrapper.vm.isDraggingOver).toBe(false)
  })
})
