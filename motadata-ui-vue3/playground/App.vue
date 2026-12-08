<template>
  <a-config-provider :theme="antTheme">
    <div class="pg">
      <aside class="pg-side">
        <div class="pg-brand">Motadata UI<small>Vue 3 design system · live preview</small></div>
        <div class="pg-search">
          <a-input v-model:value="filter" size="small" placeholder="Filter components…" allow-clear />
        </div>
        <nav class="pg-nav">
          <a
            v-for="s in visibleSections"
            :key="s.id"
            :href="`#${s.id}`"
            :class="{ active: active === s.id }"
            @click="active = s.id"
            >{{ s.title }}</a
          >
        </nav>
      </aside>

      <main class="pg-main">
        <div class="pg-top">
          <div>
            <h1>Component library</h1>
            <div class="meta">{{ sections.length }} sections · {{ componentCount }} registered components</div>
          </div>
          <div class="pg-row" style="margin: 0">
            <span class="pg-out">Dark theme</span>
            <m-switch v-model="dark" />
          </div>
        </div>

        <div class="pg-content">
          <!-- BUTTONS -->
          <section v-show="show('buttons')" id="buttons" class="pg-section">
            <header><h2>Button</h2><code>MButton · MConfirmBtn</code></header>
            <div class="pg-body">
              <p class="pg-label">Variants</p>
              <div class="pg-row">
                <m-button>Primary</m-button>
                <m-button variant="default">Default</m-button>
                <m-button variant="dashed">Dashed</m-button>
                <m-button variant="link">Link</m-button>
                <m-button variant="text">Text</m-button>
                <m-button danger>Danger</m-button>
                <m-button outline>Outline</m-button>
              </div>
              <p class="pg-label">Sizes, states &amp; icons</p>
              <div class="pg-row">
                <m-button size="small">Small</m-button>
                <m-button>Default</m-button>
                <m-button size="large">Large</m-button>
                <m-button loading>Loading</m-button>
                <m-button disabled>Disabled</m-button>
                <m-button><template #icon><m-icon type="fas" name="plus" /></template>&nbsp;New ticket</m-button>
                <m-button shape="circle" variant="default"><template #icon><m-icon type="fas" name="trash" /></template></m-button>
              </div>
              <p class="pg-label">Confirm button</p>
              <div class="pg-row">
                <m-confirm-btn @confirm="successToast('Ticket deleted')" @cancel="infoToast('Cancelled')">
                  <template #title>Delete this ticket?</template>
                  <m-button danger>Delete with confirm</m-button>
                </m-confirm-btn>
              </div>
            </div>
          </section>

          <!-- ICONS -->
          <section v-show="show('icons')" id="icons" class="pg-section">
            <header><h2>Icon</h2><code>MIcon (Font Awesome)</code></header>
            <div class="pg-body">
              <div class="pg-row">
                <span v-for="n in iconNames" :key="n" class="pg-box" style="min-width: 86px">
                  <m-icon type="fas" :name="n" /><br /><span class="pg-out">{{ n }}</span>
                </span>
              </div>
              <div class="pg-row">
                <m-icon type="fas" name="spinner" spin />
                <m-icon type="fas" name="star" size="2x" />
                <m-icon type="fas" name="bell" size="2x" rotate="90" />
              </div>
            </div>
          </section>

          <!-- INPUTS -->
          <section v-show="show('inputs')" id="inputs" class="pg-section">
            <header><h2>Input</h2><code>MInput · MInputNumber · MInputSearch · MInputGroup · MAutoComplete</code></header>
            <div class="pg-body pg-grid">
              <div class="pg-stack">
                <p class="pg-label">Text</p>
                <m-input v-model="text" placeholder="Subject" />
                <div class="pg-out">value: <code>{{ text }}</code></div>
                <m-input type="password" placeholder="Password" />
                <m-input type="textarea" placeholder="Description" :rows="3" />
              </div>
              <div class="pg-stack">
                <p class="pg-label">Number</p>
                <m-input-number v-model="num" :min="0" :max="100" />
                <div class="pg-out">value: <code>{{ num }}</code></div>
                <p class="pg-label">Search</p>
                <m-input-search v-model="search" placeholder="Search tickets" @search="(v) => infoToast(`Searching: ${v}`)" />
              </div>
              <div class="pg-stack">
                <p class="pg-label">Auto complete</p>
                <m-auto-complete :options="acOptions" placeholder="Type a category" style="width: 100%" />
                <p class="pg-label">Disabled</p>
                <m-input disabled placeholder="Read only" />
              </div>
            </div>
          </section>

          <!-- SELECTION -->
          <section v-show="show('selection')" id="selection" class="pg-section">
            <header><h2>Select &amp; Tree select</h2><code>MSelect · MTreeSelect</code></header>
            <div class="pg-body pg-grid">
              <div class="pg-stack">
                <p class="pg-label">Single</p>
                <m-select v-model:value="priority" :options="priorities" placeholder="Priority" style="width: 100%" />
                <div class="pg-out">value: <code>{{ priority }}</code></div>
              </div>
              <div class="pg-stack">
                <p class="pg-label">Multiple</p>
                <m-select v-model:value="tags" mode="multiple" :options="tagOptions" placeholder="Tags" style="width: 100%" />
              </div>
              <div class="pg-stack">
                <p class="pg-label">Tree</p>
                <m-tree-select v-model="dept" :options="treeData" placeholder="Department" style="width: 100%" />
                <div class="pg-out">value: <code>{{ dept }}</code></div>
              </div>
            </div>
          </section>

          <!-- CHOICE CONTROLS -->
          <section v-show="show('choice')" id="choice" class="pg-section">
            <header><h2>Checkbox, Radio, Switch</h2><code>MCheckbox · MCheckboxGroup · MRadio · MRadioGroup · MSwitch</code></header>
            <div class="pg-body pg-grid">
              <div class="pg-stack">
                <p class="pg-label">Checkbox</p>
                <m-checkbox v-model="agree">Notify requester</m-checkbox>
                <m-checkbox indeterminate>Indeterminate</m-checkbox>
                <m-checkbox disabled>Disabled</m-checkbox>
                <m-checkbox-group v-model="channels" :options="channelOptions" />
                <div class="pg-out">channels: <code>{{ channels }}</code></div>
              </div>
              <div class="pg-stack">
                <p class="pg-label">Radio</p>
                <m-radio-group v-model="status" :options="statusOptions" />
                <m-radio-group v-model="status" :options="statusOptions" as-button />
                <div class="pg-out">status: <code>{{ status }}</code></div>
              </div>
              <div class="pg-stack">
                <p class="pg-label">Switch</p>
                <div class="pg-row"><m-switch v-model="sw" /> <span class="pg-out">{{ sw }}</span></div>
                <div class="pg-row"><m-switch size="small" :checked="true" /> <m-switch loading /> <m-switch disabled /></div>
                <div class="pg-row"><m-switch indeterminate /> <span class="pg-out">indeterminate</span></div>
              </div>
            </div>
          </section>

          <!-- SLIDER / RATE / DATE -->
          <section v-show="show('range')" id="range" class="pg-section">
            <header><h2>Slider, Rate, Date &amp; time</h2><code>MSlider · MRate · MDatePicker · MTimePicker</code></header>
            <div class="pg-body pg-grid">
              <div class="pg-stack">
                <p class="pg-label">Slider</p>
                <m-slider v-model="slider" :min="0" :max="100" />
                <div class="pg-out">value: <code>{{ slider }}</code></div>
              </div>
              <div class="pg-stack">
                <p class="pg-label">Rate</p>
                <m-rate :default-value="3" allow-half />
              </div>
              <div class="pg-stack">
                <p class="pg-label">Date picker</p>
                <m-date-picker v-model="date" placeholder="Due date" />
                <m-date-picker v-model="dateTime" show-time placeholder="Due date &amp; time" />
                <div class="pg-out">value: <code>{{ date }}</code></div>
              </div>
              <div class="pg-stack">
                <p class="pg-label">Time picker</p>
                <m-time-picker v-model="time" placeholder="Time" />
              </div>
            </div>
          </section>

          <!-- FORM -->
          <section v-show="show('form')" id="form" class="pg-section">
            <header><h2>Form &amp; Grid</h2><code>MForm · MFormItem · MRow · MCol</code></header>
            <div class="pg-body">
              <m-form layout="vertical" @submit="successToast('Form submitted')">
                <m-row :gutter="16">
                  <m-col :span="12">
                    <m-form-item label="Requester" required>
                      <m-input v-model="form.requester" placeholder="Name" />
                    </m-form-item>
                  </m-col>
                  <m-col :span="12">
                    <m-form-item label="Email" validate-status="error" error="Enter a valid email address">
                      <m-input v-model="form.email" placeholder="name@company.com" />
                    </m-form-item>
                  </m-col>
                  <m-col :span="24">
                    <m-form-item label="Summary">
                      <m-input type="textarea" v-model="form.summary" :rows="2" />
                    </m-form-item>
                  </m-col>
                </m-row>
              </m-form>
              <p class="pg-label">Grid</p>
              <m-row :gutter="8">
                <m-col v-for="i in 4" :key="i" :span="6"><div class="pg-box">col-6</div></m-col>
              </m-row>
            </div>
          </section>

          <!-- FEEDBACK -->
          <section v-show="show('feedback')" id="feedback" class="pg-section">
            <header><h2>Alert, Toast, Notification, Confirm</h2><code>MAlert · services</code></header>
            <div class="pg-body">
              <div class="pg-stack" style="margin-bottom: 16px">
                <m-alert type="success" message="Ticket #4521 resolved successfully" />
                <m-alert type="info" message="Scheduled maintenance tonight at 22:00" />
                <m-alert type="warning" message="SLA breach in 15 minutes" description="Ticket #4510 is close to its response deadline." />
                <m-alert type="error" message="Failed to sync with LDAP" />
              </div>
              <p class="pg-label">Toasts</p>
              <div class="pg-row">
                <m-button variant="default" @click="successToast('Saved')">Success</m-button>
                <m-button variant="default" @click="errorToast('Something went wrong')">Error</m-button>
                <m-button variant="default" @click="warningToast('Check your input')">Warning</m-button>
                <m-button variant="default" @click="infoToast('FYI')">Info</m-button>
                <m-button variant="default" @click="showLoading">Loading</m-button>
              </div>
              <p class="pg-label">Notifications</p>
              <div class="pg-row">
                <m-button variant="default" @click="successNotification({ message: 'Ticket assigned', description: 'Assigned to Service Desk L2' })">Success</m-button>
                <m-button variant="default" @click="errorNotification({ message: 'Upload failed', description: 'File exceeds 10 MB' })">Error</m-button>
                <m-button variant="default" @click="warningNotification({ message: 'Approval pending' })">Warning</m-button>
                <m-button variant="default" @click="infoNotification({ message: 'New comment', description: 'Alex replied on #4521' })">Info</m-button>
              </div>
              <p class="pg-label">Confirm dialog</p>
              <div class="pg-row">
                <m-button danger @click="askConfirm">Open confirm()</m-button>
              </div>
            </div>
          </section>

          <!-- OVERLAYS -->
          <section v-show="show('overlays')" id="overlays" class="pg-section">
            <header><h2>Modal, Drawer, Dropdown, Popover, Tooltip</h2><code>overlays</code></header>
            <div class="pg-body pg-row">
              <m-modal :width="520">
                <template #trigger="{ open }"><m-button @click="open">Open modal</m-button></template>
                <template #title>Create ticket</template>
                <p>Modal body content goes here.</p>
                <m-input placeholder="Subject" />
              </m-modal>

              <m-drawer :width="420">
                <template #trigger="{ open }"><m-button variant="default" @click="open">Open drawer</m-button></template>
                <template #title>Ticket details</template>
                <p>Drawer content.</p>
              </m-drawer>

              <m-dropdown trigger-text="Actions" :options="dropdownOptions" @change="(o) => infoToast(`Selected: ${o.text}`)" />

              <m-popover placement="bottom">
                <template #trigger><m-button variant="default">Popover</m-button></template>
                <template #title>Requester</template>
                <template #content><div>Jane Doe · IT Ops</div></template>
              </m-popover>

              <m-tooltip title="Helpful hint" placement="top">
                <template #trigger><m-button variant="default">Hover for tooltip</m-button></template>
              </m-tooltip>
            </div>
          </section>

          <!-- NAVIGATION -->
          <section v-show="show('navigation')" id="navigation" class="pg-section">
            <header><h2>Tabs, Steps, Pagination, Menu</h2><code>MTab · MSteps · MPagination · MMenu</code></header>
            <div class="pg-body">
              <m-tab default-active="1">
                <m-tab-pane key="1" tab="Details">Ticket details content</m-tab-pane>
                <m-tab-pane key="2" tab="Activity">Activity stream</m-tab-pane>
                <m-tab-pane key="3" tab="Approvals">Approval workflow</m-tab-pane>
              </m-tab>
              <m-divider />
              <p class="pg-label">Steps</p>
              <m-steps :active="step">
                <m-step title="Logged" />
                <m-step title="Assigned" />
                <m-step title="In progress" />
                <m-step title="Resolved" />
              </m-steps>
              <div class="pg-row" style="margin-top: 12px">
                <m-button size="small" variant="default" :disabled="step === 0" @click="step--">Back</m-button>
                <m-button size="small" :disabled="step === 3" @click="step++">Next</m-button>
              </div>
              <m-divider />
              <p class="pg-label">Pagination</p>
              <m-pagination v-model="page" :total="248" :show-total="(t) => `${t} tickets`" />
              <m-divider />
              <p class="pg-label">Menu</p>
              <m-menu mode="horizontal" :selected-keys="['home']">
                <m-menu-item key="home">Home</m-menu-item>
                <m-menu-item key="tickets">Tickets</m-menu-item>
                <m-sub-menu key="more" title="More">
                  <m-menu-item key="assets">Assets</m-menu-item>
                  <m-menu-item key="reports">Reports</m-menu-item>
                </m-sub-menu>
              </m-menu>
            </div>
          </section>

          <!-- DATA DISPLAY -->
          <section v-show="show('display')" id="display" class="pg-section">
            <header><h2>Tag, Badge, Avatar, Progress</h2><code>MTag · MCheckableTag · MBadge · MAvatar · MProgress</code></header>
            <div class="pg-body">
              <p class="pg-label">Tags</p>
              <div class="pg-row">
                <m-tag :closable="false">Default</m-tag>
                <m-tag color="success" :closable="false">Resolved</m-tag>
                <m-tag color="warning" :closable="false">Pending</m-tag>
                <m-tag color="error" :closable="false">Breached</m-tag>
                <m-tag rounded>Closable</m-tag>
                <m-checkable-tag v-model="checkTag">Checkable</m-checkable-tag>
              </div>
              <p class="pg-label">Badges &amp; avatars</p>
              <div class="pg-row" style="gap: 28px">
                <m-badge :count="5"><m-avatar shape="square" :size="40" /></m-badge>
                <m-badge :count="120"><m-avatar :size="40">JD</m-avatar></m-badge>
                <m-badge dot><m-icon type="fas" name="bell" size="xl" /></m-badge>
                <m-badge status="success" text="Online" />
                <m-badge status="error" text="Offline" />
              </div>
              <p class="pg-label">Progress</p>
              <div class="pg-row">
                <div style="flex: 1; min-width: 240px"><m-progress :model-value="slider" /></div>
                <m-progress type="circle" :model-value="72" :size="80" />
                <m-progress type="dashboard" :model-value="40" :size="80" />
              </div>
            </div>
          </section>

          <!-- CONTAINERS -->
          <section v-show="show('containers')" id="containers" class="pg-section">
            <header><h2>Card, Collapse, List, Timeline, Comment</h2><code>containers</code></header>
            <div class="pg-body">
              <div class="pg-grid" style="margin-bottom: 20px">
                <m-card shadow>
                  <m-card-meta title="Open incidents" description="12 assigned to your group" />
                </m-card>
                <m-card hoverable>
                  <m-card-meta title="Change requests" description="3 awaiting CAB approval" />
                </m-card>
                <m-card loading><m-card-meta title="Loading" /></m-card>
              </div>
              <m-collapse :default-active-key="['1']">
                <m-collapse-panel key="1" header="What is an incident?">An unplanned interruption to an IT service.</m-collapse-panel>
                <m-collapse-panel key="2" header="What is a problem?">The cause of one or more incidents.</m-collapse-panel>
                <m-collapse-panel key="3" header="Disabled panel" collapsible="disabled">Hidden</m-collapse-panel>
              </m-collapse>
              <m-divider />
              <m-row :gutter="24">
                <m-col :span="12">
                  <p class="pg-label">List</p>
                  <m-list :data="listData" bordered>
                    <template #item="{ item }">
                      <m-list-item>
                        <m-list-item-meta :title="item.title" :description="item.desc" />
                      </m-list-item>
                    </template>
                  </m-list>
                </m-col>
                <m-col :span="12">
                  <p class="pg-label">Timeline</p>
                  <m-timeline>
                    <m-timeline-item color="green">Ticket created · 09:12</m-timeline-item>
                    <m-timeline-item color="blue">Assigned to L2 · 09:30</m-timeline-item>
                    <m-timeline-item color="red">SLA warning · 11:00</m-timeline-item>
                    <m-timeline-item>Resolved · 12:45</m-timeline-item>
                  </m-timeline>
                </m-col>
              </m-row>
              <m-divider />
              <p class="pg-label">Comment</p>
              <m-comment>
                <template #author>Alex Morgan</template>
                <template #datetime>2 hours ago</template>
                <template #avatar><m-avatar :size="32">AM</m-avatar></template>
                <template #content>Restarted the mail relay; please confirm whether the issue persists.</template>
              </m-comment>
            </div>
          </section>

          <!-- UPLOAD -->
          <section v-show="show('upload')" id="upload" class="pg-section">
            <header><h2>Upload</h2><code>MUpload</code></header>
            <div class="pg-body">
              <m-upload :before-upload="() => false" multiple @change="(r) => infoToast('File list changed')">
                <m-button variant="default"><template #icon><m-icon type="fas" name="upload" /></template>&nbsp;Attach files</m-button>
              </m-upload>
            </div>
          </section>

          <!-- STATES -->
          <section v-show="show('states')" id="states" class="pg-section">
            <header><h2>Empty, Error, Placeholder</h2><code>MNoData · MDataError · MPlaceholder</code></header>
            <div class="pg-body pg-grid">
              <div><p class="pg-label">No data</p><m-no-data>No tickets found</m-no-data></div>
              <div><p class="pg-label">Error</p><m-data-error>Couldn't load tickets</m-data-error></div>
              <div><p class="pg-label">Skeleton</p><m-placeholder :lines="4" /></div>
            </div>
          </section>

          <!-- LAYOUT -->
          <section v-show="show('layout')" id="layout" class="pg-section">
            <header><h2>Layout &amp; Divider</h2><code>MLayout · MLayoutHeader · MLayoutSider · MLayoutContent · MLayoutFooter · MDivider</code></header>
            <div class="pg-body">
              <m-layout style="border-radius: 8px; overflow: hidden; min-height: 200px">
                <m-layout-header style="color: #fff">Header</m-layout-header>
                <m-layout>
                  <m-layout-sider width="160" style="color: #fff; padding: 12px">Sider</m-layout-sider>
                  <m-layout-content style="padding: 16px">Content</m-layout-content>
                </m-layout>
                <m-layout-footer>Footer</m-layout-footer>
              </m-layout>
              <m-divider>Text divider</m-divider>
              <m-divider dashed />
            </div>
          </section>
        </div>
      </main>
    </div>
  </a-config-provider>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { ConfigProvider as AConfigProvider, Input as AInput, theme } from 'ant-design-vue'
import * as Components from '@/components'
import {
  successToast, errorToast, warningToast, infoToast, loadingToast,
  successNotification, errorNotification, warningNotification, infoNotification, confirm,
} from '@/index.js'
import { message } from 'ant-design-vue'

const sections = [
  { id: 'buttons', title: 'Button' },
  { id: 'icons', title: 'Icon' },
  { id: 'inputs', title: 'Input' },
  { id: 'selection', title: 'Select & Tree select' },
  { id: 'choice', title: 'Checkbox, Radio, Switch' },
  { id: 'range', title: 'Slider, Rate, Date' },
  { id: 'form', title: 'Form & Grid' },
  { id: 'feedback', title: 'Alerts & feedback' },
  { id: 'overlays', title: 'Overlays' },
  { id: 'navigation', title: 'Navigation' },
  { id: 'display', title: 'Tag, Badge, Avatar' },
  { id: 'containers', title: 'Containers' },
  { id: 'upload', title: 'Upload' },
  { id: 'states', title: 'Empty & loading states' },
  { id: 'layout', title: 'Layout' },
]
const componentCount = Object.keys(Components).filter((k) => k !== 'MIconLibrary').length
const filter = ref('')
const active = ref('buttons')
const visibleSections = computed(() =>
  sections.filter((s) => s.title.toLowerCase().includes(filter.value.toLowerCase())),
)
const show = (id) => visibleSections.value.some((s) => s.id === id)

// Theme
const dark = ref(false)
watch(dark, (v) => document.documentElement.setAttribute('data-theme', v ? 'dark' : 'light'), { immediate: true })
const antTheme = computed(() => ({
  algorithm: dark.value ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: { colorPrimary: dark.value ? '#4f8fd6' : '#111c2c', borderRadius: 6 },
}))

// Demo state
const text = ref('Printer not working')
const num = ref(3)
const search = ref('')
const acOptions = ['Hardware', 'Software', 'Network', 'Access request'].map((v) => ({ value: v }))
const priority = ref('high')
const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]
const tags = ref(['vpn'])
const tagOptions = ['vpn', 'email', 'laptop', 'printer'].map((v) => ({ value: v, label: v }))
const dept = ref()
const treeData = [
  { title: 'IT', value: 'it', children: [
    { title: 'Service Desk', value: 'sd' },
    { title: 'Network Ops', value: 'noc' },
  ] },
  { title: 'HR', value: 'hr' },
]
const agree = ref(true)
const channels = ref(['email'])
const channelOptions = [
  { label: 'Email', value: 'email' },
  { label: 'SMS', value: 'sms' },
  { label: 'Slack', value: 'slack' },
]
const status = ref('open')
const statusOptions = [
  { label: 'Open', value: 'open' },
  { label: 'Pending', value: 'pending' },
  { label: 'Closed', value: 'closed' },
]
const sw = ref(true)
const slider = ref(45)
const date = ref()
const dateTime = ref()
const time = ref()
const form = reactive({ requester: '', email: 'not-an-email', summary: '' })
const step = ref(1)
const page = ref(1)
const checkTag = ref(true)
const dropdownOptions = [
  { key: 'assign', text: 'Assign' },
  { key: 'escalate', text: 'Escalate' },
  { key: 'close', text: 'Close ticket' },
]
const listData = [
  { title: '#4521 Email not syncing', desc: 'Assigned · High' },
  { title: '#4518 VPN disconnects', desc: 'In progress · Medium' },
  { title: '#4502 New laptop request', desc: 'Pending approval · Low' },
]
const iconNames = ['house', 'ticket', 'bell', 'gear', 'user', 'chart-line', 'server', 'laptop', 'shield-halved', 'filter', 'download', 'trash']

function showLoading() {
  loadingToast('Syncing…')
  setTimeout(() => {
    message.destroy()
    successToast('Synced')
  }, 1500)
}
function askConfirm() {
  confirm({ title: 'Close this ticket?', message: 'The requester will be notified.' })
    .then(() => successToast('Ticket closed'))
    .catch(() => infoToast('Cancelled'))
}
</script>
