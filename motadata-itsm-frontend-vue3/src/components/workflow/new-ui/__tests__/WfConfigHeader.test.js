import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfConfigHeader from '../WfConfigHeader.vue'

// The back-link pill is wrapped in MTooltip (label shown on hover when collapsed).
// The global MTooltip stub drops slot content, so render its #trigger + default
// slots here to keep the pill (and its text) queryable.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="m-tooltip-stub"><slot name="trigger" /><slot /></div>',
}
const mount = (props) =>
  shallowMountWithPlugins(WfConfigHeader, { props, global: { stubs: { MTooltip: MTooltipStub } } })

describe('WfConfigHeader.vue', () => {
  it('renders the node-type label and subtitle', () => {
    const w = mount({ nodeType: 'trigger' })
    expect(w.text()).toContain('trigger') // labelKey echoed by the mocked t()
  })

  // The breadcrumb back-link is an MButton (globally stubbed as a div), so we
  // target it by its `wf-goto-link` hook class rather than a real <button>.
  it('shows the breadcrumb only when a sourceLabel is given', () => {
    const without = mount({ nodeType: 'if_else' })
    expect(without.find('.wf-goto-link').exists()).toBe(false)

    const withSource = mount({ nodeType: 'if_else', sourceLabel: 'Trigger' })
    expect(withSource.find('.wf-goto-link').exists()).toBe(true)
  })

  it('emits back when the breadcrumb is clicked', async () => {
    const w = mount({ nodeType: 'if_else', sourceLabel: 'Trigger' })
    // `@click="$emit('back')"` on the MButton stub falls through to its root div.
    await w.find('.wf-goto-link').trigger('click')
    expect(w.emitted('back')).toBeTruthy()
  })

  // A loop's first inner node has no source node; it passes a verbatim backLabel
  // ("Back to loop") which must render AND win over the go_to_node formatting.
  it('shows the breadcrumb when only backLabel is set (no sourceLabel)', () => {
    const w = mount({ nodeType: 'action', backLabel: 'back_to_loop' })
    expect(w.find('.wf-goto-link').exists()).toBe(true)
    expect(w.find('.wf-goto-link').text()).toContain('back_to_loop')
  })

  it('prefers a verbatim backLabel over the sourceLabel go_to_node formatting', () => {
    const w = mount({ nodeType: 'action', backLabel: 'back_to_loop', sourceLabel: 'Trigger' })
    const link = w.find('.wf-goto-link')
    expect(link.text()).toContain('back_to_loop')
    expect(link.text()).not.toContain('go_to_node')
  })

  // The delete affordance is now an MButton inside FlotoDeleteBtn's #trigger slot
  // (globally stubbed, so the slot's `.wf-delete-btn` isn't rendered) — assert on the
  // FlotoDeleteBtn component and its @confirm wiring instead.
  it('shows the delete action only when deletable and not view-mode', () => {
    const deletable = mount({ nodeType: 'if_else', canDelete: true })
    expect(deletable.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)

    // The control row (and therefore the delete button) is gated off in view-mode.
    const viewMode = mount({ nodeType: 'if_else', canDelete: true, viewMode: true })
    expect(viewMode.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('emits delete when the delete is confirmed', () => {
    const w = mount({ nodeType: 'if_else', canDelete: true })
    // FlotoDeleteBtn confirms → header re-emits `delete` (@confirm="$emit('delete')").
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(w.emitted('delete')).toBeTruthy()
  })

  // Collapsed state toggles the modifier class that drives the CSS transitions.
  it('applies the collapsed modifier class when collapsed', () => {
    const expanded = mount({ nodeType: 'if_else', sourceLabel: 'Trigger' })
    expect(expanded.find('.wf-config-header').classes()).not.toContain(
      'wf-config-header--collapsed'
    )

    const collapsed = mount({ nodeType: 'if_else', sourceLabel: 'Trigger', collapsed: true })
    expect(collapsed.find('.wf-config-header').classes()).toContain('wf-config-header--collapsed')
  })
})
