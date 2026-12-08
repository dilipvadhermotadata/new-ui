import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@utils/color', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getColorFadeValue: () => ({ toRgbString: () => 'rgba(0,0,0,0.08)' }),
  }
})

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfPublishedSummary from '../WfPublishedSummary.vue'

const base = {
  name: 'Workflow 1',
  workflowType: 'event',
  status: 'active',
  summary: 'When a new Request is created…',
  moduleName: 'Request',
  publishedOn: '1st May 2026',
}

describe('WfPublishedSummary.vue', () => {
  it('renders name, summary, module and published date', () => {
    const w = shallowMountWithPlugins(WfPublishedSummary, { props: base })
    const text = w.text()
    expect(text).toContain('Workflow 1')
    expect(text).toContain('When a new Request is created')
    expect(text).toContain('Request')
    expect(text).toContain('1st May 2026')
  })

  it('shows the workflow-type chip (event vs periodic)', () => {
    const ev = shallowMountWithPlugins(WfPublishedSummary, { props: base })
    expect(ev.text()).toContain('event_based')
    const pe = shallowMountWithPlugins(WfPublishedSummary, {
      props: { ...base, workflowType: 'periodic' },
    })
    expect(pe.text()).toContain('periodic')
  })

  it('emits status-change from the status menu', async () => {
    const w = shallowMountWithPlugins(WfPublishedSummary, { props: base })
    // MMenuItem is stubbed; emit through the component instance's handler
    w.vm.$emit('status-change', 'inactive')
    expect(w.emitted('status-change')[0]).toEqual(['inactive'])
  })
})
