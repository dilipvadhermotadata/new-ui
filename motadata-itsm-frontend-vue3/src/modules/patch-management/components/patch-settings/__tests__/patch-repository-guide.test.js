/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/patch-repository-guide.vue
 * @description Tests the static guide panel: header, sub-line, collapsible sections (Overview default-open + Prerequisites with both environments), and required bullets.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

import PatchRepositoryGuide from '../patch-repository-guide.vue'

const mountGuide = () =>
  mount(PatchRepositoryGuide, {
    global: {
      stubs: {
        FlotoScrollView: { template: '<div class="floto-scroll"><slot /></div>' },
        MRow: { template: '<div class="mrow"><slot /></div>' },
        MCol: { template: '<div class="mcol"><slot /></div>' },
        MCollapse: {
          props: ['activeKey'],
          template: '<div class="mcollapse" :data-active-key="activeKey"><slot /></div>',
        },
        MCollapsePanel: {
          props: ['header'],
          template:
            '<div class="mcollapse-panel" :data-key="$attrs.key"><div class="header">{{ header }}</div><div class="body"><slot /></div></div>',
        },
        'i18n-t': {
          props: ['keypath'],
          template: '<span>{{ keypath }}<slot /></span>',
        },
      },
    },
  })

describe('PatchRepositoryGuide', () => {
  it('renders the panel header and sub-line', () => {
    const wrapper = mountGuide()
    expect(wrapper.text()).toContain('patch_repository_guide')
    expect(wrapper.text()).toContain('setup_and_prerequisites_for_patch_sync')
  })

  it('exposes exactly two collapsible sections (Overview, Prerequisites)', () => {
    const wrapper = mountGuide()
    const panels = wrapper.findAll('.mcollapse-panel')
    expect(panels).toHaveLength(2)
    expect(panels[0].text()).toContain('overview')
    expect(panels[1].text()).toContain('prerequisites')
  })

  it('renders all three Overview paragraphs', () => {
    const wrapper = mountGuide()
    const overviewBody = wrapper.findAll('.mcollapse-panel')[0].find('.body').text()
    expect(overviewBody).toContain('patch_repository_overview_p1')
    expect(overviewBody).toContain('patch_repository_overview_p2')
    expect(overviewBody).toContain('patch_repository_overview_p3')
  })

  it('renders both Prerequisites sub-groups with all required bullets', () => {
    const wrapper = mountGuide()
    const prereqBody = wrapper.findAll('.mcollapse-panel')[1].find('.body').text()
    // Internet-connected sub-group + all 6 bullets
    expect(prereqBody).toContain('internet_connected_environment')
    expect(prereqBody).toContain('prereq_internet_outbound_or_proxy')
    expect(prereqBody).toContain('prereq_patch_central_url_accessible')
    expect(prereqBody).toContain('prereq_whitelisted_urls')
    expect(prereqBody).toContain('prereq_patch_categories_selected')
    expect(prereqBody).toContain('prereq_patch_sync_os_configured')
    expect(prereqBody).toContain('prereq_windows_update_service_enabled')
    // Air-gap sub-group + all 3 bullets
    expect(prereqBody).toContain('air_gap_environment')
    expect(prereqBody).toContain('prereq_patch_db_file_generated')
    expect(prereqBody).toContain('prereq_patch_db_file_placed')
    expect(prereqBody).toContain('prereq_enable_schedule_disabled')
  })

  it('opens the Overview section by default (AC: Overview SHALL be expanded by default)', () => {
    const wrapper = mountGuide()
    const collapse = wrapper.find('.mcollapse')
    expect(collapse.attributes('data-active-key')).toContain('overview')
  })
})
