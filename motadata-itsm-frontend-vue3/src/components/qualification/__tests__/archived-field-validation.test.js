// Real FlotoForm, FlotoFormItem, vee-validate and rules: proves an archived condition blocks save.
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent } from 'vue'

const errorNotification = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@utils/get-module-translator', async (importOriginal) => ({
  ...(await importOriginal()),
  getRootTranslator: () => (k) => k,
}))

import '@/validations'
import FlotoForm from '@components/_base-form.vue'
import FlotoFormItem from '@components/_base-form-item.vue'

const passthrough = { template: '<div><slot /></div>' }

const submitWith = async (rules) => {
  const onSubmit = vi.fn()
  const Host = defineComponent({
    components: { FlotoForm, FlotoFormItem },
    setup: () => ({ rules, onSubmit }),
    template: `<FlotoForm ref="form" @submit="onSubmit">
      <FlotoFormItem model-value="321" :rules="rules" vid="condition"><span /></FlotoFormItem>
    </FlotoForm>`,
  })
  errorNotification.mockClear()
  const wrapper = mount(Host, {
    global: {
      stubs: { FlotoForm: false, FlotoFormItem: false, MForm: passthrough, MFormItem: passthrough },
    },
  })
  wrapper.vm.$refs.form.submit()
  await flushPromises()
  await new Promise((resolve) => setTimeout(resolve, 20))
  await flushPromises()
  return onSubmit
}

describe('saving a form with an archived condition', () => {
  it('does not submit, and shows the standard validation toast', async () => {
    const onSubmit = await submitWith('required|archived_field')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'validation_failed_message' })
    )
  })

  it('submits once the condition no longer uses an archived field', async () => {
    const onSubmit = await submitWith('required')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(errorNotification).not.toHaveBeenCalled()
  })
})
