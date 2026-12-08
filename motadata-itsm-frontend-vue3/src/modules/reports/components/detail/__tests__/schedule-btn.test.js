import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Constants from '@constants'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import ScheduleBtn from '../schedule-btn.vue'

const REPORT = { id: 10, name: 'SLA Breach Summary' }

const stubs = {
  // drawer body only renders once the trigger has opened it, like the real one
  FlotoDrawer: {
    data: () => ({ isOpen: false }),
    template: `<div>
      <slot name="trigger" :open="() => (isOpen = true)" />
      <template v-if="isOpen"><slot /><slot name="actions" :hide="() => (isOpen = false)" /></template>
    </div>`,
  },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: {
    emits: ['click'],
    template: '<button v-bind="$attrs" @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: true,
}

const mountBtn = () => shallowMount(ScheduleBtn, { props: { report: REPORT }, global: { stubs } })
const container = (w) => w.findComponent({ name: 'ScheduleContainer' })

describe('ReportScheduleBtn', () => {
  it('shows a labelled icon button and keeps the drawer closed', () => {
    const w = mountBtn()
    expect(w.find('#schedule-report-btn').attributes('aria-label')).toBe('schedule_report')
    expect(container(w).exists()).toBe(false)
  })

  it('opens the same schedule container the list uses, for this report', async () => {
    const w = mountBtn()
    await w.find('#schedule-report-btn').trigger('click')
    expect(container(w).props()).toMatchObject({ report: REPORT, moduleName: Constants.REPORT })
  })

  it('close hides the drawer again', async () => {
    const w = mountBtn()
    await w.find('#schedule-report-btn').trigger('click')
    await w.find('#close-btn').trigger('click')
    expect(container(w).exists()).toBe(false)
  })
})
