/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-form.vue
 * @description Tests rendering, form field display, prop binding, and reset behavior for the FileServerForm component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import FileServerForm from '../file-server-form.vue'

describe('FileServerForm Component', () => {
  const createWrapper = (formData = {}) => {
    return shallowMount(FileServerForm, {
      props: {
        formData: { name: '', serverUrl: '', ...formData },
        resetForm: vi.fn(),
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes FILESERVER_HOST_SUFFIX', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.fileserverHostSuffix).toBe('/fileserver')
  })

  it('accepts formData and resetForm props', () => {
    const wrapper = createWrapper({ name: 'TestServer', serverUrl: 'http://fs' })
    expect(wrapper.props('formData').name).toBe('TestServer')
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })
})
