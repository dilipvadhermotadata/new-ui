import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mountWithPlugins } from '@/tests/helpers/mount-helper'

import ImagingGuidelines from '../imaging-guidelines.vue'

// Global useI18n mock (setup.js) returns the key as-is, so rendered text === i18n key.
const DOCS_URL =
  'https://docs.motadata.com/serviceops-docs/setup-and-operations/on-premises-installation/download-links/latest-download-links/#tools'

describe('components/imaging-guidelines.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) => mountWithPlugins(ImagingGuidelines, { props })

  // ── Mounting & prop contract ─────────────────────────────
  it('mounts with no props and defaults to the image guide', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.isImage).toBe(true)
    expect(w.html()).toContain('image_creation_guide')
    expect(w.html()).toContain('image_creation_guide_desc')
  })

  it('renders the deployment guide header/description when type="deployment"', () => {
    const w = mount({ type: 'deployment' })
    expect(w.vm.$.setupState.isImage).toBe(false)
    expect(w.html()).toContain('deployment_task_guide')
    expect(w.html()).toContain('deployment_task_guide_desc')
  })

  it('type prop validator accepts only "image" and "deployment"', () => {
    const { validator } = ImagingGuidelines.props.type
    expect(validator('image')).toBe(true)
    expect(validator('deployment')).toBe(true)
    expect(validator('foo')).toBe(false)
    expect(validator('')).toBe(false)
  })

  // ── Image guide content ──────────────────────────────────
  it('renders all image prerequisite keys', () => {
    const html = mount({ type: 'image' }).html()
    ;[
      'prereq_lan_connected',
      'prereq_poller_running',
      'prereq_pxe_installed_admin',
      'prereq_pxe_folder',
      'prereq_disk_overwrite_warning',
    ].forEach((k) => expect(html).toContain(k))
  })

  it('renders all capture-image step keys', () => {
    const html = mount({ type: 'image' }).html()
    ;[
      'capture_step_shared_folder',
      'capture_step_install_launch',
      'capture_step_create_image',
      'capture_step_wait_wim',
      'capture_step_register_serviceops',
    ].forEach((k) => expect(html).toContain(k))
  })

  it('renders the download section with the docs link (new tab, secured rel)', () => {
    const w = mount({ type: 'image' })
    expect(w.html()).toContain('download_imaging_component_note')
    expect(w.html()).toContain('download_step_navigate_tools')
    expect(w.html()).toContain('download_step_download_msi')

    const link = w.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe(DOCS_URL)
    expect(link.attributes('target')).toBe('_blank')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.text()).toContain('latest_download_links')
  })

  it('exposes the documentation portal URL constant', () => {
    expect(mount().vm.$.setupState.downloadLinksUrl).toBe(DOCS_URL)
  })

  it('does NOT render deployment-only content in image mode', () => {
    const html = mount({ type: 'image' }).html()
    expect(html).not.toContain('dhcp_option_66')
    expect(html).not.toContain('method_a_manual')
  })

  // ── Deployment guide content ─────────────────────────────
  it('renders all deployment prerequisite keys', () => {
    const html = mount({ type: 'deployment' }).html()
    ;[
      'dprereq_lan_connected',
      'dprereq_pxe_running',
      'dprereq_pxe_folder',
      'dprereq_dhcp_tftp',
      'dprereq_disk_overwrite_warning',
      'dprereq_image_registered',
    ].forEach((k) => expect(html).toContain(k))
  })

  it('renders DHCP/TFTP configuration options', () => {
    const html = mount({ type: 'deployment' }).html()
    expect(html).toContain('dhcp_tftp_required_note')
    expect(html).toContain('dhcp_option_66')
    expect(html).toContain('dhcp_option_67')
    expect(html).toContain('dhcp_same_machine_note')
  })

  it('renders deploy steps and both deployment methods', () => {
    const html = mount({ type: 'deployment' }).html()
    expect(html).toContain('deploy_step_pxe_boot')
    expect(html).toContain('deploy_step_osdapp_loads')
    ;[
      'method_a_step_select_credentials',
      'method_a_step_authenticate',
      'method_a_step_deploy_selected',
      'method_b_step_open_task',
      'method_b_step_set_window',
      'method_b_step_share_passcode',
      'method_b_step_enter_passcode',
    ].forEach((k) => expect(html).toContain(k))
  })

  it('prefixes the two method headings with 1. and 2.', () => {
    const html = mount({ type: 'deployment' }).html()
    expect(html).toContain('1. method_a_manual')
    expect(html).toContain('2. method_b_passcode')
  })

  it('does NOT render image-only content in deployment mode', () => {
    const html = mount({ type: 'deployment' }).html()
    expect(html).not.toContain('capture_step_shared_folder')
    expect(html).not.toContain('download_imaging_component')
  })

  // ── Collapse default state (all sub-sections expanded) ───
  it('expands all image sub-sections by default', () => {
    const w = mount({ type: 'image' })
    expect(w.vm.$.setupState.activeKeys).toEqual(['prereq', 'download', 'capture'])
  })

  it('expands all deployment sub-sections by default', () => {
    const w = mount({ type: 'deployment' })
    expect(w.vm.$.setupState.activeKeys).toEqual(['prereq', 'dhcp', 'deploy'])
  })
})

describe('components/imaging-guidelines.vue collapse binding', () => {
  it('updates the open sections from the collapse v-model', async () => {
    const w = mountWithPlugins(ImagingGuidelines, {
      props: { type: 'image' },
      global: {
        stubs: {
          MCollapse: {
            name: 'MCollapse',
            props: { activeKey: { type: [String, Array, Number], default: () => [] } },
            emits: ['update:activeKey'],
            template: '<div class="collapse"><slot /></div>',
          },
        },
      },
    })

    await w.findComponent({ name: 'MCollapse' }).vm.$emit('update:activeKey', ['2'])

    expect(w.vm.$.setupState.activeKeys).toEqual(['2'])
    expect(w.findComponent({ name: 'MCollapse' }).props('activeKey')).toEqual(['2'])
  })
})
