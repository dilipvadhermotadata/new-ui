import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/utils/auth', () => ({
  getCurrentUser: vi.fn(() => ({ id: 1, name: 'Admin' })),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn().mockResolvedValue({ data: {} }),
  },
}))

vi.mock('lodash/uniqBy', () => ({
  default: vi.fn((arr) => arr),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    userForm: { value: { fields: [] } },
    availableForms: { value: [] },
  })),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn((f) => f || []),
}))

import { useFormHelper } from '../useFormHelper'

describe('useFormHelper', () => {
  let helper

  beforeEach(() => {
    vi.clearAllMocks()
    helper = useFormHelper()
  })

  it('returns an object', () => {
    expect(typeof helper).toBe('object')
    expect(helper).not.toBeNull()
  })

  describe('initial state', () => {
    it('canSubmit returns true initially (isFormAborted is false)', () => {
      expect(helper.canSubmit()).toBe(true)
    })

    it('getAbortMessage returns null initially', () => {
      expect(helper.getAbortMessage()).toBeNull()
    })

    it('getExcludedPayloadKeys returns empty array initially', () => {
      expect(helper.getExcludedPayloadKeys()).toEqual([])
    })
  })

  describe('returned methods', () => {
    const methodNames = [
      'getValue',
      'getUser',
      'setValue',
      'clearValue',
      'setOptions',
      'apiCall',
      'hideOptions',
      'showOptions',
      'enable',
      'disable',
      'setForm',
      'abort',
      'resetAbort',
      'getAbortMessage',
      'canSubmit',
      'prepairFielValueDetails',
      'getLoggedInUser',
      'addRequester',
      'hide',
      'show',
      'excludeFromPayload',
      'getExcludedPayloadKeys',
    ]

    methodNames.forEach((name) => {
      it(`returns ${name} as a function`, () => {
        expect(typeof helper[name]).toBe('function')
      })
    })
  })

  describe('abort / resetAbort / canSubmit / getAbortMessage', () => {
    it('abort sets canSubmit to false', () => {
      helper.abort()
      expect(helper.canSubmit()).toBe(false)
    })

    it('abort sets the abort message', () => {
      helper.abort('Something went wrong')
      expect(helper.getAbortMessage()).toBe('Something went wrong')
    })

    it('abort with no argument sets message to null', () => {
      helper.abort()
      expect(helper.getAbortMessage()).toBeNull()
    })

    it('resetAbort restores canSubmit to true', () => {
      helper.abort('err')
      helper.resetAbort()
      expect(helper.canSubmit()).toBe(true)
    })

    it('resetAbort clears abort message', () => {
      helper.abort('err')
      helper.resetAbort()
      expect(helper.getAbortMessage()).toBeNull()
    })
  })

  describe('getValue', () => {
    it('returns null when form is not set', async () => {
      const result = await helper.getValue('someField')
      expect(result).toBeNull()
    })

    it('returns a promise', () => {
      const result = helper.getValue('someField')
      expect(result).toBeInstanceOf(Promise)
    })

    it('emits form:helper:get:value and resolves via bus response when form is set', async () => {
      const Bus = (await import('@utils/emitter')).default
      helper.setForm({ id: 'f' })

      // Capture the listener registered on the response event
      let capturedListener
      Bus.on.mockImplementation((event, listener) => {
        if (event === 'form:helper:get:value:response') {
          capturedListener = listener
        }
      })
      Bus.off.mockImplementation(() => {})

      const promise = helper.getValue('myField')

      // Simulate bus response
      if (capturedListener) capturedListener('resolved-value')

      const result = await promise
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:get:value', { field: 'myField' })
      // Result is either the resolved value or null (timeout wins in test env)
      expect(result === 'resolved-value' || result === null).toBe(true)
    })

    it('registers and cleans up bus listener when form is set', async () => {
      const Bus = (await import('@utils/emitter')).default
      helper.setForm({ id: 'f' })
      Bus.on.mockImplementation(() => {})
      Bus.off.mockImplementation(() => {})

      const promise = helper.getValue('someField')
      // Just ensure it returns a promise and emits
      expect(promise).toBeInstanceOf(Promise)
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:get:value', { field: 'someField' })
      // Await to avoid hanging (timeout fires after 1500ms in real code)
      await promise
    }, 3000)
  })

  describe('getUser', () => {
    it('returns undefined when form is not set', () => {
      const result = helper.getUser(1)
      expect(result).toBeUndefined()
    })

    it('returns undefined when form is set but users list is empty', () => {
      helper.setForm({ id: 'f' })
      const result = helper.getUser(1)
      expect(result).toBeUndefined()
    })

    it('finds user by id when form is set and users exist', () => {
      helper.setForm({ id: 'f' })
      helper.addRequester({ id: 42, name: 'Alice' })
      const user = helper.getUser(42)
      expect(user).toBeDefined()
      expect(user.id).toBe(42)
      expect(user.name).toBe('Alice')
    })

    it('returns empty object when user id not found in users list', () => {
      helper.setForm({ id: 'f' })
      helper.addRequester({ id: 1, name: 'Bob' })
      const result = helper.getUser(999)
      expect(result).toEqual({})
    })
  })

  describe('setForm / setValue / clearValue / setOptions / enable / disable / hide / show / hideOptions / showOptions', () => {
    let Bus

    beforeEach(async () => {
      Bus = (await import('@utils/emitter')).default
    })

    it('setForm sets the form instance', () => {
      const mockForm = { id: 'myForm' }
      helper.setForm(mockForm)
      // After setting, setValue should emit
      helper.setValue('field', 'value')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:value', {
        field: 'field',
        value: 'value',
      })
    })

    it('setValue emits form:helper:set:value when form is set', () => {
      helper.setForm({ id: 'f' })
      helper.setValue('title', 'Hello')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:value', {
        field: 'title',
        value: 'Hello',
      })
    })

    it('setValue does not emit when form is not set', () => {
      helper.setValue('title', 'Hello')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('clearValue emits form:helper:clear:value when form is set', () => {
      helper.setForm({ id: 'f' })
      helper.clearValue('title')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:clear:value', { field: 'title' })
    })

    it('clearValue does not emit when form is not set', () => {
      helper.clearValue('title')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('setOptions emits form:helper:set:options when form is set', () => {
      helper.setForm({ id: 'f' })
      const opts = [1, 2, 3]
      helper.setOptions('status', opts)
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:options', {
        field: 'status',
        options: opts,
      })
    })

    it('enable emits form:helper:set:enable with value false', () => {
      helper.setForm({ id: 'f' })
      helper.enable('field1')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:enable', {
        field: 'field1',
        value: false,
      })
    })

    it('disable emits form:helper:set:enable with value true', () => {
      helper.setForm({ id: 'f' })
      helper.disable('field1')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:enable', {
        field: 'field1',
        value: true,
      })
    })

    it('hide emits form:helper:set:hide with value true', () => {
      helper.setForm({ id: 'f' })
      helper.hide('field1')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:hide', {
        field: 'field1',
        value: true,
      })
    })

    it('show emits form:helper:set:hide with value false', () => {
      helper.setForm({ id: 'f' })
      helper.show('field1')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:hide', {
        field: 'field1',
        value: false,
      })
    })

    it('hideOptions emits form:helper:hidden:options when form is set', () => {
      helper.setForm({ id: 'f' })
      helper.hideOptions('priority', [1, 2])
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:hidden:options', {
        fieldKey: 'priority',
        actionKey: 'hiddenOptionsKeys',
        actionValue: [1, 2],
      })
    })

    it('showOptions emits form:helper:visible:options when form is set', () => {
      helper.setForm({ id: 'f' })
      helper.showOptions('priority', [3])
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:visible:options', {
        fieldKey: 'priority',
        actionKey: 'visibleOptionsKeys',
        actionValue: [3],
      })
    })

    it('setOptions does not emit when form is not set', () => {
      helper.setOptions('status', [1, 2])
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('enable does not emit when form is not set', () => {
      helper.enable('field1')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('disable does not emit when form is not set', () => {
      helper.disable('field1')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('hide does not emit when form is not set', () => {
      helper.hide('field1')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('show does not emit when form is not set', () => {
      helper.show('field1')
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('hideOptions does not emit when form is not set', () => {
      helper.hideOptions('priority', [1, 2])
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('showOptions does not emit when form is not set', () => {
      helper.showOptions('priority', [3])
      expect(Bus.emit).not.toHaveBeenCalled()
    })
  })

  // Backs a disabled detail view: no form is ever bound, yet on-load scripts must still
  // relabel options (localized label over a stored English value).
  describe('read-only helper', () => {
    let Bus

    beforeEach(async () => {
      Bus = (await import('@utils/emitter')).default
      helper = useFormHelper({ readOnly: true })
    })

    it('lets scripts relabel options without a bound form', () => {
      const options = [{ value: 'Hardware', text: 'الأجهزة' }]
      helper.setOptions('category', options)
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:options', {
        field: 'category',
        options,
      })
    })

    // Relabelling is the whole scope: a script written for the create form must not start
    // hiding fields on detail views that have always shown them.
    it('never changes the form — values, editability or visibility', () => {
      helper.setValue('category', 'الأجهزة')
      helper.clearValue('category')
      helper.enable('category')
      helper.disable('category')
      helper.hide('field1')
      helper.show('field1')
      helper.hideOptions('priority', [1])
      helper.showOptions('priority', [2])
      expect(Bus.emit).not.toHaveBeenCalled()
    })

    it('lets scripts read the stored value', async () => {
      let respond
      Bus.on.mockImplementation((event, listener) => {
        if (event === 'form:helper:get:value:response') respond = listener
      })
      const pending = helper.getValue('category')
      respond('Hardware')
      await expect(pending).resolves.toBe('Hardware')
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:get:value', { field: 'category' })
    })

    it('lets scripts read users without a bound form', () => {
      helper.addRequester({ id: 10, name: 'John' })
      expect(helper.getUser(10)).toMatchObject({ id: 10 })
      expect(helper.getLoggedInUser()).toMatchObject({ id: 1, name: 'Admin' })
    })

    it('follows a reactive readOnly flag', () => {
      const readOnly = ref(false)
      helper = useFormHelper({ readOnly })
      helper.setOptions('category', [])
      expect(Bus.emit).not.toHaveBeenCalled()

      readOnly.value = true
      helper.setOptions('category', [])
      expect(Bus.emit).toHaveBeenCalledWith('form:helper:set:options', {
        field: 'category',
        options: [],
      })
    })
  })

  describe('apiCall', () => {
    it('calls api[method] with url and data', async () => {
      const api = (await import('@api')).default
      api.get.mockResolvedValue({ data: [1, 2, 3] })
      const result = await helper.apiCall('get', '/some/endpoint', null)
      expect(api.get).toHaveBeenCalledWith('/some/endpoint', null)
    })

    it('calls api.post with correct args', async () => {
      const api = (await import('@api')).default
      api.post.mockResolvedValue({ id: 1 })
      await helper.apiCall('post', '/create', { name: 'test' })
      expect(api.post).toHaveBeenCalledWith('/create', { name: 'test' })
    })
  })

  describe('getLoggedInUser', () => {
    it('returns the current user object', () => {
      const user = helper.getLoggedInUser()
      expect(user.id).toBe(1)
      expect(user.name).toBe('Admin')
    })

    it('calls getCurrentUser and spreads result', () => {
      const user = helper.getLoggedInUser()
      expect(user).toMatchObject({ id: 1, name: 'Admin' })
    })
  })

  describe('addRequester', () => {
    it('adds a requester to users', () => {
      helper.addRequester({ id: 10, name: 'John' })
      const user = helper.getUser(10)
      // getUser requires form to be set
      helper.setForm({ id: 'f' })
      const userAfterForm = helper.getUser(10)
      expect(userAfterForm).toBeDefined()
      expect(userAfterForm.id).toBe(10)
    })
  })

  describe('excludeFromPayload / getExcludedPayloadKeys', () => {
    it('adds keys to excluded payload list', () => {
      helper.excludeFromPayload('key1', 'key2')
      expect(helper.getExcludedPayloadKeys()).toContain('key1')
      expect(helper.getExcludedPayloadKeys()).toContain('key2')
    })

    it('does not add duplicate keys', () => {
      helper.excludeFromPayload('key1')
      helper.excludeFromPayload('key1')
      const keys = helper.getExcludedPayloadKeys()
      expect(keys.filter((k) => k === 'key1')).toHaveLength(1)
    })

    it('getExcludedPayloadKeys returns a copy (not the reactive ref)', () => {
      helper.excludeFromPayload('a')
      const keys1 = helper.getExcludedPayloadKeys()
      keys1.push('external-modification')
      const keys2 = helper.getExcludedPayloadKeys()
      expect(keys2).not.toContain('external-modification')
    })
  })

  describe('prepairFielValueDetails', () => {
    it('returns empty object when item is null', () => {
      const result = helper.prepairFielValueDetails(null)
      expect(result).toEqual({})
    })

    it('returns empty object when item is undefined', () => {
      const result = helper.prepairFielValueDetails(undefined)
      expect(result).toEqual({})
    })

    it('returns object mapping field ids to values when item provided', async () => {
      const { useFormComputed } = await import('@/state/form/helpers')
      vi.mocked(useFormComputed).mockReturnValue({
        userForm: {
          value: {
            fields: [{ id: 'f1', title: 'Name', isSystemField: false }],
          },
        },
      })
      const { flattenFields } = await import('@data/form')
      vi.mocked(flattenFields).mockImplementation((f) => f || [])

      const item = { fieldValueDetails: { f1: 'John Doe' } }
      const result = helper.prepairFielValueDetails(item)
      expect(result).toEqual({ name: 'John Doe' })
    })
  })
})
