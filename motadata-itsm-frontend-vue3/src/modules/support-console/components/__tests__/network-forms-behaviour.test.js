import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import PingForm from '../ping-form.vue'
import TelnetForm from '../telnet-form.vue'
import NslookupForm from '../nslookup-form.vue'
import TracerouteForm from '../traceroute-form.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))
const mountIt = (component, modelValue) => {
  const w = mountWithPlugins(component, modelValue === undefined ? {} : { props: { modelValue } })
  wrappers.push(w)
  return w
}
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
const rules = (w, id) => item(w, id).attributes('rules')

describe.each([
  ['PingForm', PingForm],
  ['TelnetForm', TelnetForm],
  ['NslookupForm', NslookupForm],
  ['TracerouteForm', TracerouteForm],
])('%s', (_, component) => {
  it('works without a model value', () => {
    expect(mountIt(component).exists()).toBe(true)
  })

  it('exposes the incoming model as the working value', () => {
    const model = { hostName: 'h' }
    const w = mountIt(component, model)
    expect(w.vm.$.setupState.formValue).toEqual(model)
  })

  it('emits when the working value is replaced', () => {
    const w = mountIt(component, {})
    w.vm.$.setupState.formValue = { hostName: 'new' }
    expect(w.emitted('update:modelValue')[0][0]).toEqual({ hostName: 'new' })
  })
})

describe('host based forms', () => {
  it.each([
    [NslookupForm, 'required|ip_or_host'],
    [TracerouteForm, 'required|ip_or_host'],
    [TelnetForm, 'ip_or_host|required'],
  ])('require a valid host name or IP and write edits to the model', (component, expected) => {
    const model = {}
    const w = mountIt(component, model)
    expect(rules(w, 'host-name')).toBe(expected)
    item(w, 'host-name').vm.$emit('update:modelValue', 'example.com')
    expect(model.hostName).toBe('example.com')
  })
})

describe('TelnetForm', () => {
  it('validates the port and writes port and timeout edits to the model', () => {
    const model = {}
    const w = mountIt(TelnetForm, model)
    expect(rules(w, 'port-input')).toBe('required|nonzero|numeric|min_value:1|port')
    expect(rules(w, 'timeout-input')).toBe('required|nonzero')
    item(w, 'port-input').vm.$emit('update:modelValue', 23)
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 5)
    expect(model).toMatchObject({ port: 23, timeout: 5 })
  })
})

describe('PingForm', () => {
  it('requires a valid IP and writes every field to the model', () => {
    const model = {}
    const w = mountIt(PingForm, model)
    expect(rules(w, 'ip-address-input')).toBe('required|ip')
    item(w, 'ip-address-input').vm.$emit('update:modelValue', '10.0.0.1')
    const [retry, size] = w.findAllComponents({ name: 'MInputNumber' })
    retry.vm.$emit('update:modelValue', 2)
    size.vm.$emit('update:modelValue', 64)
    w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 3)
    expect(model).toEqual({ ipAddress: '10.0.0.1', retryCount: 2, pingPackateSize: 64, timeout: 3 })
  })
})
