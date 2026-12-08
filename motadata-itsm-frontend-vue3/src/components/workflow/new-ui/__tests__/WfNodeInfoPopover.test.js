import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfNodeInfoPopover from '../WfNodeInfoPopover.vue'

describe('WfNodeInfoPopover.vue', () => {
  it('renders the title and description', () => {
    const w = shallowMountWithPlugins(WfNodeInfoPopover, {
      props: { title: 'Branch', description: 'Splits the workflow.' },
    })
    expect(w.text()).toContain('Branch')
    expect(w.text()).toContain('Splits the workflow.')
  })

  it('renders How to use / Output sections only when data exists', () => {
    const none = shallowMountWithPlugins(WfNodeInfoPopover, { props: { description: 'd' } })
    expect(none.findAll('section')).toHaveLength(0)

    const some = shallowMountWithPlugins(WfNodeInfoPopover, {
      props: { description: 'd', howToUse: 'do it', output: '• If : ok\n• Else : no' },
    })
    expect(some.findAll('section')).toHaveLength(2)
    // two bullet lines parsed from the output
    expect(some.findAll('li')).toHaveLength(2)
  })

  it('renders a tail by default and hides it for tail="none"', () => {
    const withTail = shallowMountWithPlugins(WfNodeInfoPopover, { props: { description: 'd' } })
    expect(withTail.find('.wf-node-info-popover > span').exists()).toBe(true)

    const noTail = shallowMountWithPlugins(WfNodeInfoPopover, {
      props: { description: 'd', tail: 'none' },
    })
    expect(noTail.find('.wf-node-info-popover > span').exists()).toBe(false)
  })
})
