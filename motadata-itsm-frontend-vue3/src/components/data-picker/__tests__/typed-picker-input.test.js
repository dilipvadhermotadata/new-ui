import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { useTypedPickerInput } from '@ui/composables/typedPickerInput'

// Shared by MDatePicker and MTimePicker, so this covers the time picker's Enter path too.
const setup = (parse = () => null) => {
  const handlers = {
    parse,
    onCommit: vi.fn(),
    onClear: vi.fn(),
    onCancel: vi.fn(),
    onInvalid: vi.fn(),
    onReset: vi.fn(),
  }
  let api
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useTypedPickerInput(handlers)
        return () => null
      },
    })
  )
  const type = (text) => api.onInput({ target: { value: text } })
  const press = (key) => {
    const event = { key, preventDefault: vi.fn() }
    api.onKeydown(event)
    return event
  }
  return { api, handlers, wrapper, type, press }
}

describe('useTypedPickerInput — Enter key', () => {
  it('closes the popup when the typed text is invalid (Bug 50442)', () => {
    const { api, handlers, wrapper, type, press } = setup()

    type('99:99 XM')
    const event = press('Enter')

    expect(event.preventDefault).toHaveBeenCalled()
    expect(handlers.onInvalid).toHaveBeenCalledWith('99:99 XM')
    expect(handlers.onCancel).toHaveBeenCalledTimes(1)
    expect(api.hasInputError.value).toBe(true)
    expect(api.typedText.value).toBe('99:99 XM')
    wrapper.unmount()
  })

  it('commits valid text without calling onCancel', () => {
    const date = new Date(2026, 10, 6)
    const { handlers, wrapper, type, press } = setup(() => date)

    type('06/11/2026')
    press('Enter')

    expect(handlers.onCommit).toHaveBeenCalledWith(date)
    expect(handlers.onCancel).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does nothing when nothing was typed', () => {
    const { handlers, wrapper, press } = setup()

    press('Enter')

    expect(handlers.onCancel).not.toHaveBeenCalled()
    expect(handlers.onInvalid).not.toHaveBeenCalled()
    expect(handlers.onCommit).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('reports the same invalid text once even when Enter is pressed again', () => {
    const { handlers, wrapper, type, press } = setup()

    type('garbage')
    press('Enter')
    press('Enter')

    expect(handlers.onInvalid).toHaveBeenCalledTimes(1)
    expect(handlers.onCancel).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
