import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfAddNodeButton from '../WfAddNodeButton.vue'

describe('WfAddNodeButton.vue', () => {
  // The affordance now renders as an MButton (globally stubbed as a div). Its
  // template `@click="$emit('click', $event)"` falls through to the stub's root,
  // so a native click on the stub re-emits the component's `click` event.
  it('emits click when pressed', async () => {
    const w = shallowMountWithPlugins(WfAddNodeButton)
    await w.find('.wf-add-node-btn').trigger('click')
    expect(w.emitted('click')).toBeTruthy()
  })

  it('applies the size modifier class', () => {
    const w = shallowMountWithPlugins(WfAddNodeButton, { props: { size: 'sm' } })
    expect(w.find('.wf-add-node-btn').classes()).toContain('wf-add-node-btn--sm')
  })
})
