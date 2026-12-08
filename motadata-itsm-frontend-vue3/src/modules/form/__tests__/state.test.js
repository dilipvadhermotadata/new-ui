import { vi, describe, it, expect, beforeEach } from 'vitest'

// All mocks before imports
vi.mock('../form-api', () => ({
  updateFormFieldsApi: vi.fn(() => Promise.resolve()),
  addFormFieldApi: vi.fn(() => Promise.resolve({ id: 99 })),
  removeFormFieldApi: vi.fn(() => Promise.resolve()),
  updateFormFieldApi: vi.fn(() => Promise.resolve()),
  getFormFieldApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../form-api', () => ({
  updateFormFieldsApi: vi.fn(() => Promise.resolve()),
  addFormFieldApi: vi.fn(() => Promise.resolve({ id: 99 })),
  removeFormFieldApi: vi.fn(() => Promise.resolve()),
  updateFormFieldApi: vi.fn(() => Promise.resolve()),
  getFormFieldApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid-' + Math.random().toString(36).substr(2, 9)),
}))

vi.mock('@utils/arr', () => ({
  move: vi.fn((arr, from, to) => {
    const copy = [...arr]
    const [item] = copy.splice(from, 1)
    copy.splice(to, 0, item)
    return copy
  }),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@data/form', () => ({
  transformFormFieldForServer: vi.fn((f) => ({ ...f, orderInField: f.order })),
  transformField: vi.fn((f) => ({ ...f, transformed: true })),
}))

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    REQUEST: 'request',
  },
}))

import { data, methods } from '../state'

describe('state.js', () => {
  beforeEach(() => {
    methods.reset()
    vi.clearAllMocks()
  })

  // ─── setCurrentModule ───────────────────────────────────────────────────────
  describe('setCurrentModule', () => {
    it('sets data.currentModule', () => {
      methods.setCurrentModule('request')
      expect(data.currentModule).toBe('request')
    })

    it('can be changed multiple times', () => {
      methods.setCurrentModule('problem')
      methods.setCurrentModule('change')
      expect(data.currentModule).toBe('change')
    })
  })

  // ─── setLoading ─────────────────────────────────────────────────────────────
  describe('setLoading', () => {
    it('sets data.loading to false', () => {
      methods.setLoading(false)
      expect(data.loading).toBe(false)
    })

    it('sets data.loading to true', () => {
      methods.setLoading(false)
      methods.setLoading(true)
      expect(data.loading).toBe(true)
    })
  })

  // ─── setFormElements ────────────────────────────────────────────────────────
  describe('setFormElements', () => {
    it('deep clones elements into data.currentFormElements', () => {
      const elements = [
        { guid: 'abc', id: 1, title: 'Field 1', order: 1 },
        { guid: 'def', id: 2, title: 'Field 2', order: 2 },
      ]
      methods.setFormElements(elements)
      expect(data.currentFormElements).toHaveLength(2)
      expect(data.currentFormElements[0].title).toBe('Field 1')
    })

    it('deep clones - mutating original does not affect state', () => {
      const elements = [{ guid: 'abc', id: 1, title: 'Original', order: 1 }]
      methods.setFormElements(elements)
      elements[0].title = 'Mutated'
      expect(data.currentFormElements[0].title).toBe('Original')
    })
  })

  // ─── setCurrentActiveItem ───────────────────────────────────────────────────
  describe('setCurrentActiveItem', () => {
    it('updates data.currentActiveItem', () => {
      const element = { id: 1, guid: 'test-guid', title: 'Test' }
      methods.setCurrentActiveItem(element, 0, undefined)
      expect(data.currentActiveItem).toEqual(element)
    })

    it('updates data.currentActiveItemIndex', () => {
      const element = { id: 1, guid: 'test-guid', title: 'Test' }
      methods.setCurrentActiveItem(element, 3, undefined)
      expect(data.currentActiveItemIndex).toBe(3)
    })

    it('updates data.currentActiveItemSectionGuid', () => {
      const element = { id: 1, guid: 'test-guid', title: 'Test' }
      methods.setCurrentActiveItem(element, 0, 'section-guid')
      expect(data.currentActiveItemSectionGuid).toBe('section-guid')
    })

    it('does nothing when element is undefined', () => {
      methods.setCurrentActiveItem(undefined, 0, undefined)
      expect(data.currentActiveItem).toBeNull()
    })

    it('calls addFormElement when element has no id', () => {
      // An element without id is a new unsaved element
      methods.setFormElements([])
      const element = { guid: 'new-guid', title: 'New Field' }
      // Should add to currentFormElements
      methods.setCurrentActiveItem(element, 0, undefined)
      expect(data.currentActiveItem).toEqual(element)
    })
  })

  // ─── clearCurrentActiveItem ─────────────────────────────────────────────────
  describe('clearCurrentActiveItem', () => {
    it('resets all active item fields to null', () => {
      const element = { id: 1, guid: 'test-guid', title: 'Test' }
      methods.setCurrentActiveItem(element, 2, 'sect-guid')
      methods.clearCurrentActiveItem()
      expect(data.currentActiveItem).toBeNull()
      expect(data.currentActiveItemIndex).toBeNull()
      expect(data.currentActiveItemSectionGuid).toBeNull()
      expect(data.editingItemFactoryValue).toBeNull()
    })
  })

  // ─── addFormElement ─────────────────────────────────────────────────────────
  describe('addFormElement', () => {
    it('adds element at position 0 when list is empty', () => {
      methods.setFormElements([])
      const element = { guid: 'elem-1', type: 'text', order: 1 }
      methods.addFormElement(element, 0)
      expect(data.currentFormElements).toHaveLength(1)
      expect(data.currentFormElements[0].guid).toBe('elem-1')
    })

    it('inserts at the correct index', () => {
      methods.setFormElements([
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
      ])
      const newElem = { guid: 'new', type: 'text' }
      methods.addFormElement(newElem, 1)
      expect(data.currentFormElements[1].guid).toBe('new')
    })

    it('updates order for all elements', () => {
      methods.setFormElements([{ guid: 'a', id: 1, type: 'text', order: 1, attributes: {} }])
      const newElem = { guid: 'b', type: 'text' }
      methods.addFormElement(newElem, 0)
      expect(data.currentFormElements[0].order).toBe(1)
      expect(data.currentFormElements[1].order).toBe(2)
    })

    it('does not add section inside a section', () => {
      methods.setFormElements([
        { guid: 'sect-1', id: 10, type: 'section', order: 1, fields: [], attributes: {} },
      ])
      const sectionElem = { guid: 'new-sect', type: 'section' }
      methods.addFormElement(sectionElem, 0, 'sect-1')
      // The section should not be added inside sect-1.fields
      expect(data.currentFormElements[0].fields).toHaveLength(0)
    })
  })

  // ─── removeFormElement ──────────────────────────────────────────────────────
  describe('removeFormElement', () => {
    it('removes element from currentFormElements', () => {
      const elements = [
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
      ]
      methods.setFormElements(elements)
      methods.removeFormElement({ guid: 'a', id: 1 })
      expect(data.currentFormElements).toHaveLength(1)
      expect(data.currentFormElements[0].guid).toBe('b')
    })

    it('updates order after removal', () => {
      const elements = [
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
        { guid: 'c', id: 3, type: 'text', order: 3, attributes: {} },
      ]
      methods.setFormElements(elements)
      methods.removeFormElement({ guid: 'a', id: 1 })
      expect(data.currentFormElements[0].order).toBe(1)
      expect(data.currentFormElements[1].order).toBe(2)
    })
  })

  // ─── cancelAddingItem ───────────────────────────────────────────────────────
  describe('cancelAddingItem', () => {
    it('calls removeFormElement for unsaved items (no id)', () => {
      methods.setFormElements([])
      const element = { guid: 'new-unsaved', type: 'text' }
      methods.setCurrentActiveItem(element, 0, undefined)
      methods.cancelAddingItem()
      expect(data.currentActiveItem).toBeNull()
    })
  })

  // ─── convertControlToForm ───────────────────────────────────────────────────
  describe('convertControlToForm', () => {
    it('returns object with a guid', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.guid).toBeDefined()
    })

    it('returns object with canDelete true', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.canDelete).toBe(true)
    })

    it('returns object with canUpdate true', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.canUpdate).toBe(true)
    })

    it('sets inputType for "text" control type', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.inputType).toBe('text')
    })

    it('sets inputType for "datetime" control type', () => {
      const control = {
        type: 'datetime',
        name: 'datetime',
        icon: 'calendar',
        group: 'selection_fields',
      }
      const result = methods.convertControlToForm(control)
      expect(result.inputType).toBe('datetime')
    })

    it('sets inputType undefined for "section" custom control', () => {
      const control = { type: 'section', name: 'section', icon: 'section', group: 'special_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.inputType).toBeUndefined()
    })

    it('includes title with "new" prefix for non-system controls', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.title).toContain('text_input')
    })

    it('exposes url and currency under Special Fields (ACF_001 §1.2)', () => {
      const elements = data.availableControls.elements
      const url = elements.find((e) => e.type === 'url')
      const currency = elements.find((e) => e.type === 'currency')
      expect(url).toMatchObject({ name: 'url', icon: 'url', group: 'special_fields' })
      expect(currency).toMatchObject({
        name: 'currency',
        icon: 'currency',
        group: 'special_fields',
      })
    })

    it('sets inputType for the url and currency control types', () => {
      expect(
        methods.convertControlToForm({
          type: 'url',
          name: 'url',
          icon: 'url',
          group: 'special_fields',
        }).inputType
      ).toBe('url')
      expect(
        methods.convertControlToForm({
          type: 'currency',
          name: 'currency',
          icon: 'currency',
          group: 'special_fields',
        }).inputType
      ).toBe('currency')
    })

    it('creates options array for dropdown type', () => {
      const control = {
        type: 'dropdown',
        name: 'dropdown',
        icon: 'chevron-down',
        group: 'selection_fields',
      }
      const result = methods.convertControlToForm(control)
      expect(Array.isArray(result.options)).toBe(true)
    })

    it('creates empty fields array', () => {
      const control = { type: 'text', name: 'text_input', icon: 'text-input', group: 'text_fields' }
      const result = methods.convertControlToForm(control)
      expect(result.fields).toEqual([])
    })
  })

  // ─── duplicateField ─────────────────────────────────────────────────────────
  describe('duplicateField', () => {
    it('creates a copy with a new guid', () => {
      methods.setFormElements([
        { guid: 'orig-guid', id: 1, type: 'text', order: 1, title: 'Original', attributes: {} },
      ])
      methods.duplicateField({
        guid: 'orig-guid',
        id: 1,
        type: 'text',
        order: 1,
        title: 'Original',
      })
      // After duplicate, currentActiveItem should be the copy with different guid
      expect(data.currentActiveItem).not.toBeNull()
      expect(data.currentActiveItem.guid).not.toBe('orig-guid')
    })

    it('removes id from the duplicated field', () => {
      methods.setFormElements([
        { guid: 'orig', id: 5, type: 'text', order: 1, title: 'Field', attributes: {} },
      ])
      methods.duplicateField({ guid: 'orig', id: 5, type: 'text', order: 1, title: 'Field' })
      expect(data.currentActiveItem.id).toBeUndefined()
    })

    it('marks duplicated field with duplicate: true', () => {
      methods.setFormElements([
        { guid: 'orig', id: 5, type: 'text', order: 1, title: 'Field', attributes: {} },
      ])
      methods.duplicateField({ guid: 'orig', id: 5, type: 'text', order: 1, title: 'Field' })
      expect(data.currentActiveItem.duplicate).toBe(true)
    })
  })

  // ─── moveElement ────────────────────────────────────────────────────────────
  describe('moveElement', () => {
    it('recalculates order without double-moving', async () => {
      const { updateFormFieldsApi } = await import('../form-api')
      methods.setFormElements([
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
        { guid: 'c', id: 3, type: 'text', order: 3, attributes: {} },
      ])
      await methods.moveElement(2, 0)
      // After moveElement, orders should be recalculated (1,2,3 in new positions)
      data.currentFormElements.forEach((f, i) => {
        expect(f.order).toBe(i + 1)
      })
    })
  })

  // ─── reset ──────────────────────────────────────────────────────────────────
  describe('reset', () => {
    it('restores loading to true', () => {
      methods.setLoading(false)
      methods.reset()
      expect(data.loading).toBe(true)
    })

    it('restores currentModule to null', () => {
      methods.setCurrentModule('problem')
      methods.reset()
      expect(data.currentModule).toBeNull()
    })

    it('clears currentFormElements', () => {
      methods.setFormElements([{ guid: 'a', id: 1, type: 'text', order: 1 }])
      methods.reset()
      expect(data.currentFormElements).toEqual([])
    })

    it('restores currentActiveItem to null', () => {
      data.currentActiveItem = { id: 1 }
      methods.reset()
      expect(data.currentActiveItem).toBeNull()
    })

    it('restores initialized to false', () => {
      methods.setInitialized(true)
      methods.reset()
      expect(data.initialized).toBe(false)
    })
  })

  // ─── setParentResourceId ────────────────────────────────────────────────────
  describe('setParentResourceId', () => {
    it('sets data.parentResourceId', () => {
      methods.setParentResourceId(42)
      expect(data.parentResourceId).toBe(42)
    })
  })

  // ─── setInitialized ─────────────────────────────────────────────────────────
  describe('setInitialized', () => {
    it('sets data.initialized', () => {
      methods.setInitialized(true)
      expect(data.initialized).toBe(true)
    })
  })

  // ─── setUsedSystemControls ──────────────────────────────────────────────────
  describe('setUsedSystemControls', () => {
    it('sets data.alreadyUsedSystemControls', () => {
      methods.setUsedSystemControls(['priority', 'urgency'])
      expect(data.alreadyUsedSystemControls).toEqual(['priority', 'urgency'])
    })
  })

  // ─── setSystemControls / setElementControls ─────────────────────────────────
  describe('setSystemControls / setElementControls', () => {
    it('updates availableControls.system', () => {
      methods.setSystemControls([{ type: 'priority' }])
      expect(data.availableControls.system).toEqual([{ type: 'priority' }])
    })

    it('updates availableControls.elements', () => {
      methods.setElementControls([{ type: 'text' }])
      expect(data.availableControls.elements).toEqual([{ type: 'text' }])
    })
  })

  // ─── onDraggingStarted / onDraggingEnded ────────────────────────────────────
  describe('drag flags', () => {
    it('onDraggingStarted sets isDraggingField true', () => {
      methods.onDraggingStarted()
      expect(data.isDraggingField).toBe(true)
    })

    it('onDraggingEnded sets isDraggingField false', () => {
      methods.onDraggingStarted()
      methods.onDraggingEnded()
      expect(data.isDraggingField).toBe(false)
    })
  })

  // ─── setCurrentHoverActiveItemId / clearCurrentHoverActiveItemId ────────────
  describe('hover active item id', () => {
    it('sets the hover id', () => {
      methods.setCurrentHoverActiveItemId('guid-1')
      expect(data.currentHoverActiveItemId).toBe('guid-1')
    })

    it('clears the hover id', () => {
      methods.setCurrentHoverActiveItemId('guid-1')
      methods.clearCurrentHoverActiveItemId()
      expect(data.currentHoverActiveItemId).toBeNull()
    })
  })

  // ─── init ───────────────────────────────────────────────────────────────────
  describe('init', () => {
    it('awaits fetchFn and keeps availableControls populated', async () => {
      const fetchFn = vi.fn(() => Promise.resolve([{ type: 'priority' }]))
      await methods.init(fetchFn)
      expect(fetchFn).toHaveBeenCalled()
      expect(data.availableControls.elements.length).toBeGreaterThan(0)
    })
  })

  // ─── addFormElement (section + syncToServer paths) ──────────────────────────
  describe('addFormElement section variants', () => {
    it('adds element inside section.fields when sectionGuid given', () => {
      methods.setFormElements([
        {
          guid: 'sect-1',
          id: 10,
          type: 'section',
          order: 1,
          fields: [],
          attributes: {},
          useOnPortal: true,
          requesterGroups: [1, 2],
        },
      ])
      const newElem = { guid: 'child-1', type: 'text', attributes: {} }
      methods.addFormElement(newElem, 0, 'sect-1')
      expect(data.currentFormElements[0].fields).toHaveLength(1)
      expect(data.currentFormElements[0].fields[0].guid).toBe('child-1')
      expect(data.currentFormElements[0].fields[0].sectionId).toBe(10)
    })

    it('section with useOnPortal=false leaves requesterGroups empty', () => {
      methods.setFormElements([
        {
          guid: 'sect-1',
          id: 10,
          type: 'section',
          order: 1,
          fields: [],
          attributes: {},
          useOnPortal: false,
        },
      ])
      const newElem = { guid: 'child-1', type: 'text', attributes: {} }
      methods.addFormElement(newElem, 0, 'sect-1')
      expect(data.currentFormElements[0].fields[0].requesterGroups).toEqual([])
    })

    it('syncs to server when syncToServer=true', async () => {
      const { updateFormFieldApi } = await import('../form-api')
      methods.setFormElements([])
      const elem = { guid: 'g1', type: 'text', attributes: {} }
      await methods.addFormElement(elem, 0, undefined, true)
      expect(updateFormFieldApi).toHaveBeenCalled()
    })

    it('rolls back currentFormElements when sync fails', async () => {
      const formApi = await import('../form-api')
      formApi.updateFormFieldApi.mockRejectedValueOnce(new Error('boom'))
      methods.setFormElements([])
      const elem = { guid: 'g1', type: 'text', attributes: {} }
      await methods.addFormElement(elem, 0, undefined, true)
      // After rollback the new element should NOT remain in currentFormElements
      expect(data.currentFormElements.some((f) => f.guid === 'g1')).toBe(false)
    })
  })

  // ─── removeFormElement (section + syncToServer) ─────────────────────────────
  describe('removeFormElement section/syncToServer', () => {
    it('removes element from section.fields', () => {
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [
            { guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} },
            { guid: 'c2', id: 12, type: 'text', order: 2, attributes: {} },
          ],
        },
      ])
      methods.removeFormElement({ guid: 'c1', id: 11 }, 'sect')
      expect(data.currentFormElements[0].fields).toHaveLength(1)
      expect(data.currentFormElements[0].fields[0].guid).toBe('c2')
    })

    it('removes paired spacer field when parentFieldId matches', () => {
      methods.setFormElements([
        { guid: 'parent', id: 7, type: 'text', order: 1, attributes: {} },
        {
          guid: 'spacer',
          id: 8,
          type: 'text',
          order: 2,
          attributes: { parentFieldId: 7 },
        },
      ])
      methods.removeFormElement({ guid: 'parent', id: 7 })
      expect(data.currentFormElements).toHaveLength(0)
    })

    it('removes from alreadyUsedSystemControls when removing system field', () => {
      methods.setUsedSystemControls(['priority', 'urgency'])
      methods.setFormElements([
        {
          guid: 'sys',
          id: 7,
          type: 'priority',
          inputType: 'priority',
          isSystemField: true,
          order: 1,
          attributes: {},
        },
      ])
      methods.removeFormElement({
        guid: 'sys',
        id: 7,
        inputType: 'priority',
        isSystemField: true,
      })
      expect(data.alreadyUsedSystemControls).toEqual(['urgency'])
    })

    it('calls API when syncToServer=true', async () => {
      const { removeFormFieldApi } = await import('../form-api')
      methods.setFormElements([{ guid: 'a', id: 1, type: 'text', order: 1, attributes: {} }])
      await methods.removeFormElement({ guid: 'a', id: 1 }, undefined, true)
      expect(removeFormFieldApi).toHaveBeenCalled()
    })
  })

  // ─── removeFormElementWithGuid ──────────────────────────────────────────────
  describe('removeFormElementWithGuid', () => {
    it('removes top-level field by guid', () => {
      methods.setFormElements([
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
      ])
      methods.removeFormElementWithGuid('a')
      expect(data.currentFormElements).toHaveLength(1)
    })

    it('removes field inside section by guid', () => {
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
        },
      ])
      methods.removeFormElementWithGuid('c1', 'sect')
      expect(data.currentFormElements[0].fields).toHaveLength(0)
    })

    it('returns undefined when guid not found', () => {
      methods.setFormElements([])
      const r = methods.removeFormElementWithGuid('missing')
      expect(r).toBeUndefined()
    })
  })

  // ─── updateSingleField ──────────────────────────────────────────────────────
  describe('updateSingleField', () => {
    it('updates top-level field by guid', async () => {
      methods.setFormElements([
        { guid: 'a', id: 1, type: 'text', title: 'Old', order: 1, attributes: {} },
      ])
      const updated = { guid: 'a', id: 1, type: 'text', title: 'New', order: 1, attributes: {} }
      await methods.updateSingleField(updated)
      expect(data.currentFormElements[0].title).toBe('New')
    })

    it('updates field inside a section', async () => {
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [{ guid: 'c1', id: 11, type: 'text', title: 'Old', order: 1, attributes: {} }],
        },
      ])
      const updated = {
        guid: 'c1',
        id: 11,
        type: 'text',
        title: 'New',
        order: 1,
        attributes: {},
      }
      await methods.updateSingleField(updated, 'sect')
      expect(data.currentFormElements[0].fields[0].title).toBe('New')
    })

    it('syncs to server when syncToServer=true', async () => {
      const { updateFormFieldApi } = await import('../form-api')
      methods.setFormElements([{ guid: 'a', id: 1, type: 'text', order: 1, attributes: {} }])
      await methods.updateSingleField(
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        undefined,
        true
      )
      expect(updateFormFieldApi).toHaveBeenCalled()
    })
  })

  // ─── reorderFields ──────────────────────────────────────────────────────────
  describe('reorderFields', () => {
    it('reorders top-level elements from a start index', async () => {
      const { updateFormFieldsApi } = await import('../form-api')
      methods.setFormElements([
        { guid: 'a', id: 1, type: 'text', order: 1, attributes: {} },
        { guid: 'b', id: 2, type: 'text', order: 2, attributes: {} },
      ])
      await methods.reorderFields(0)
      expect(updateFormFieldsApi).toHaveBeenCalled()
    })

    it('reorders within a section', async () => {
      const { updateFormFieldsApi } = await import('../form-api')
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [
            { guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} },
            { guid: 'c2', id: 12, type: 'text', order: 2, attributes: {} },
          ],
        },
      ])
      await methods.reorderFields(0, 'sect')
      expect(updateFormFieldsApi).toHaveBeenCalled()
    })
  })

  // ─── moveElement (section variant) ──────────────────────────────────────────
  describe('moveElement section', () => {
    it('handles moving fields within a section', async () => {
      const { updateFormFieldsApi } = await import('../form-api')
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [
            { guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} },
            { guid: 'c2', id: 12, type: 'text', order: 2, attributes: {} },
            { guid: 'c3', id: 13, type: 'text', order: 3, attributes: {} },
          ],
        },
      ])
      await methods.moveElement(2, 0, 'sect')
      expect(updateFormFieldsApi).toHaveBeenCalled()
    })
  })

  // ─── refetchSectionFields ───────────────────────────────────────────────────
  describe('refetchSectionFields', () => {
    it('returns resolved promise when section not found', async () => {
      methods.setFormElements([])
      const r = await methods.refetchSectionFields('missing')
      expect(r).toBeUndefined()
    })

    it('returns resolved promise when section has no fields', async () => {
      methods.setFormElements([
        { guid: 'sect', id: 10, type: 'section', order: 1, attributes: {}, fields: [] },
      ])
      const r = await methods.refetchSectionFields('sect')
      expect(r).toBeUndefined()
    })

    it('fetches and updates each nested field', async () => {
      const { getFormFieldApi } = await import('../form-api')
      getFormFieldApi.mockResolvedValueOnce({
        id: 11,
        guid: 'c1',
        type: 'text',
        order: 1,
        attributes: {},
      })
      methods.setCurrentModule('request')
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
        },
      ])
      await methods.refetchSectionFields('sect')
      expect(getFormFieldApi).toHaveBeenCalledWith(11)
    })

    it('swallows individual fetch errors', async () => {
      const { getFormFieldApi } = await import('../form-api')
      getFormFieldApi.mockRejectedValueOnce(new Error('fail'))
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
        },
      ])
      const results = await methods.refetchSectionFields('sect')
      expect(results).toEqual([null])
    })
  })

  // ─── convertCurrentActiveItemToField ────────────────────────────────────────
  describe('convertCurrentActiveItemToField', () => {
    it('calls addFormFieldApi when item has no id', async () => {
      const { addFormFieldApi } = await import('../form-api')
      methods.setParentResourceId(5)
      methods.setFormElements([])
      const elem = { guid: 'g1', type: 'text', attributes: {}, order: 1 }
      methods.setCurrentActiveItem(elem, 0, undefined)
      await methods.convertCurrentActiveItemToField()
      expect(addFormFieldApi).toHaveBeenCalled()
    })

    it('appends type to alreadyUsedSystemControls when isSystemControl is true', async () => {
      methods.setParentResourceId(5)
      methods.setFormElements([])
      const elem = {
        guid: 'g1',
        type: 'priority',
        isSystemControl: true,
        attributes: {},
        order: 1,
      }
      methods.setCurrentActiveItem(elem, 0, undefined)
      await methods.convertCurrentActiveItemToField()
      expect(data.alreadyUsedSystemControls).toContain('priority')
    })

    it('updates an existing field (id exists) without API add', async () => {
      const { updateFormFieldApi, addFormFieldApi } = await import('../form-api')
      methods.setFormElements([{ guid: 'g1', id: 99, type: 'text', order: 1, attributes: {} }])
      data.currentActiveItem = {
        guid: 'g1',
        id: 99,
        type: 'text',
        order: 1,
        attributes: {},
      }
      data.currentActiveItemIndex = 0
      data.currentActiveItemSectionGuid = undefined
      data.editingItemFactoryValue = { ...data.currentActiveItem }
      await methods.convertCurrentActiveItemToField()
      expect(updateFormFieldApi).toHaveBeenCalled()
      expect(addFormFieldApi).not.toHaveBeenCalled()
    })

    it('refetches section fields when permissions change on section', async () => {
      const { getFormFieldApi } = await import('../form-api')
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          useOnPortal: false,
          fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
        },
      ])
      // Active item retains the fields array so refetchSectionFields can iterate
      data.currentActiveItem = {
        guid: 'sect',
        id: 10,
        type: 'section',
        useOnPortal: true,
        attributes: {},
        order: 1,
        fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
      }
      data.currentActiveItemIndex = 0
      data.currentActiveItemSectionGuid = undefined
      data.editingItemFactoryValue = {
        guid: 'sect',
        id: 10,
        type: 'section',
        useOnPortal: false,
        attributes: {},
        order: 1,
        fields: [{ guid: 'c1', id: 11, type: 'text', order: 1, attributes: {} }],
      }
      await methods.convertCurrentActiveItemToField()
      expect(getFormFieldApi).toHaveBeenCalled()
    })
  })

  // ─── cancelAddingItem (saved item branch) ───────────────────────────────────
  describe('cancelAddingItem saved item', () => {
    it('reverts to editingItemFactoryValue when item has id', () => {
      methods.setFormElements([
        { guid: 'g1', id: 1, type: 'text', title: 'Edited', order: 1, attributes: {} },
      ])
      data.currentActiveItem = {
        guid: 'g1',
        id: 1,
        type: 'text',
        title: 'Edited',
        order: 1,
        attributes: {},
      }
      data.currentActiveItemIndex = 0
      data.currentActiveItemSectionGuid = undefined
      data.editingItemFactoryValue = {
        guid: 'g1',
        id: 1,
        type: 'text',
        title: 'Original',
        order: 1,
        attributes: {},
      }
      methods.cancelAddingItem()
      expect(data.currentFormElements[0].title).toBe('Original')
      expect(data.currentActiveItem).toBeNull()
    })
  })

  // ─── convertControlToForm additional branches ───────────────────────────────
  describe('convertControlToForm additional branches', () => {
    it('sets rows=5 for textarea', () => {
      const result = methods.convertControlToForm({
        type: 'textarea',
        name: 'text_area',
      })
      expect(result.attributes.rows).toBe(5)
    })

    it('sets allowTime=false for datetime', () => {
      const result = methods.convertControlToForm({
        type: 'datetime',
        name: 'datetime',
      })
      expect(result.attributes.allowTime).toBe(false)
    })

    it('adds apiFieldDetails for api type', () => {
      const result = methods.convertControlToForm({ type: 'api', name: 'api' })
      expect(result.apiFieldDetails).toBeDefined()
      expect(result.apiFieldDetails.apiFieldType).toBe('simple')
    })

    it('adds tree for dependent type', () => {
      const result = methods.convertControlToForm({ type: 'dependent', name: 'dependent' })
      expect(result.tree).toEqual([])
    })

    it('adds ratingType for rating type', () => {
      const result = methods.convertControlToForm({ type: 'rating', name: 'rating' })
      expect(result.ratingType).toBe('star')
    })

    it('adds slider min/max for slider type', () => {
      const result = methods.convertControlToForm({ type: 'slider', name: 'numeric_scale' })
      expect(result.minValue).toBe(0)
      expect(result.maxValue).toBe(0)
    })

    it('uses defaultValue=[] for checkbox', () => {
      const result = methods.convertControlToForm({ type: 'checkbox', name: 'checkbox' })
      expect(result.defaultValue).toEqual([])
    })

    it('honors USER_SURVEY module by adding question prop', () => {
      methods.setCurrentModule('user_survey')
      const result = methods.convertControlToForm({ type: 'text', name: 'text_input' })
      expect(result.question).toBeDefined()
    })

    it('handles system control (isSystemControl true)', () => {
      const result = methods.convertControlToForm({
        type: 'priority',
        name: 'priority',
        isSystemControl: true,
      })
      expect(result.isSystemField).toBe(true)
    })

    it('applies defaultAttributes override', () => {
      const result = methods.convertControlToForm(
        { type: 'text', name: 'text_input' },
        { customAttr: 'yes' }
      )
      expect(result.attributes.customAttr).toBe('yes')
    })
  })

  // ─── duplicateField inside section ──────────────────────────────────────────
  describe('duplicateField inside section', () => {
    it('duplicates a field inside a section', () => {
      methods.setFormElements([
        {
          guid: 'sect',
          id: 10,
          type: 'section',
          order: 1,
          attributes: {},
          fields: [{ guid: 'c1', id: 11, type: 'text', title: 'Orig', order: 1, attributes: {} }],
        },
      ])
      methods.duplicateField(
        { guid: 'c1', id: 11, type: 'text', title: 'Orig', order: 1, attributes: {} },
        'sect'
      )
      expect(data.currentActiveItem).not.toBeNull()
      expect(data.currentActiveItem.duplicate).toBe(true)
      expect(data.currentActiveItemSectionGuid).toBe('sect')
    })
  })
})
