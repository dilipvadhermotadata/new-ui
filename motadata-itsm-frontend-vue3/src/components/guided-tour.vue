<template>
  <!-- The tour UI is driven by driver.js, which appends its overlay and popover
       directly to <body>; this component only owns the driver lifecycle, so it
       renders nothing visible. The card is styled with Tailwind utility classes
       applied to driver's popover DOM (see *_CLASSES below); only the arrow recolor
       and highlight-ring pulse live in src/design/admin-ui.less. -->
  <span class="admin-tour-host" hidden aria-hidden="true" />
</template>

<script setup>
import { computed, onBeforeUnmount, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'GuidedTour' })

const props = defineProps({
  open: { type: Boolean, default: false },
  steps: { type: Array, required: true },
  variant: { type: String, default: 'admin' },
})
const emit = defineEmits(['finish', 'update:open'])

const { t } = useI18n()
const theme = computed(() => THEMES[props.variant] || THEMES.admin)

// ── Tailwind class sets ───────────────────────────────────────────────────────
// Each variant is one card spec; 'detail' mirrors the detail-page prototype's onboarding card.
const THEMES = {
  admin: {
    wrapper:
      'bg-[var(--tooltip-background-color)]! text-[var(--tooltip-text-color)]! rounded-2xl! p-[18px]! max-w-[372px]! min-w-[260px]! border-0! shadow-[0_24px_60px_rgba(10,18,30,0.45)]!',
    title: 'block! m-0! text-[19px]! font-extrabold! leading-tight! text-white!',
    desc: 'mt-[9px]! mb-[15px]! text-[13.5px]! leading-[1.55]! text-white/70!',
    footer: 'mt-0! flex! items-center! justify-between! gap-3!',
    progress: 'text-[12.5px]! font-bold! text-white/55!',
    navButtons: 'flex! gap-2!',
    button:
      'h-[38px]! px-[18px]! rounded-[10px]! text-[13.5px]! font-bold! cursor-pointer! shadow-none! [text-shadow:none]!',
    prev: 'bg-transparent! border! border-white/25! text-white/85! hover:bg-white/10!',
    next: 'bg-white! text-[var(--tooltip-background-color)]! border-0! hover:bg-white/90!',
    // Injected nodes — no driver.css conflicts, so no `!` needed.
    points: 'flex flex-col gap-[10px] m-0 mb-[18px] p-0 list-none',
    pointLi: 'flex items-center gap-[10px] text-[13px] font-semibold leading-snug text-white/85',
    pointIcon:
      'grid place-items-center w-[26px] h-[26px] shrink-0 rounded-lg bg-white/10 text-[var(--admin-tour-accent)]',
    pointLabel: 'font-bold text-white',
  },
  detail: {
    wrapper:
      'bg-[var(--tooltip-background-color)]! text-white! rounded-2xl! px-6! pt-6! pb-6! w-[400px]! max-w-[92vw]! border-0! shadow-2xl!',
    title: 'block! m-0! text-base! font-semibold! leading-tight! text-white!',
    desc: 'mt-3! mb-0! text-sm! leading-relaxed! text-white/80!',
    footer: 'mt-6! flex! items-center! justify-between! gap-3!',
    progress: 'text-sm! font-medium! text-white/60!',
    navButtons: 'flex! items-center! gap-3!',
    button: 'h-auto! py-2! text-sm! cursor-pointer! shadow-none! [text-shadow:none]!',
    prev: 'px-4! bg-transparent! border-0! font-medium! text-white/80! hover:text-white!',
    next: 'px-5! rounded! bg-white! border-0! font-semibold! text-[var(--tooltip-background-color)]! hover:bg-white/90!',
    points: 'flex flex-col gap-2 mt-4 mb-0 p-0 list-none text-sm text-white/70',
    pointLi: 'flex items-start gap-2 leading-relaxed',
    pointIcon: 'flex shrink-0 mt-0.5 text-white/80',
    pointLabel: 'font-semibold text-white',
  },
}
const COMPACT_CLASSES = 'max-w-[264px]! w-[264px]!'
const EYEBROW_CLASSES =
  'block mb-[9px] text-[13px] font-extrabold tracking-[0.15em] uppercase text-[var(--admin-tour-accent)]'

const addClasses = (el, classes) => el && el.classList.add(...classes.split(' '))

let driverObj = null
let finishing = false
let cancelled = false
let rafId = null

// driver.js + its CSS are only needed if the tour actually opens, which for most
// users is once ever. Loaded on demand and memoised for repeat runs.
let driverFactory = null
async function loadDriver() {
  if (!driverFactory) {
    const [mod] = await Promise.all([import('driver.js'), import('driver.js/dist/driver.css')])
    driverFactory = mod.driver
  }
  return driverFactory
}

const stepSelector = (step) => step.element || `[data-tour="${step.target}"]`

// Map our step descriptors onto driver.js steps. Eyebrow + bullet points aren't
// native driver fields, so they're injected in onPopoverRender (below); here we
// only set what driver understands. The first step hides the "Back" button.
function buildDriverSteps() {
  return props.steps.map((step, i) => ({
    element: stepSelector(step),
    popover: {
      title: step.title,
      description: step.body,
      side: step.side || 'right',
      align: step.align || 'center',
      showButtons: i === 0 ? ['next'] : ['previous', 'next'],
      // Admin's full-viewport first step tucks a compact card into the sidebar strip;
      // the detail card keeps the prototype's 400px because its sidebar is wide enough.
      popoverClass: `admin-tour-popover admin-tour-popover--${props.variant} ${theme.value.wrapper}${
        step.compact && props.variant !== 'detail'
          ? ` admin-tour-popover--compact ${COMPACT_CLASSES}`
          : ''
      }`,
    },
  }))
}

// Restyle driver's popover into the product-tour card each render: apply the
// Tailwind class sets, inject the eyebrow above the title and the bullet-point
// list below the description, and localize the step counter. driver reuses the
// same popover DOM across steps, so stale injections are cleared first.
function renderPopover(popover, state) {
  const index = state.activeIndex ?? 0
  const step = props.steps[index] || {}

  const th = theme.value
  addClasses(popover.title, th.title)
  addClasses(popover.description, th.desc)
  addClasses(popover.footer, th.footer)
  addClasses(popover.footerButtons, th.navButtons)
  addClasses(popover.previousButton, `${th.button} ${th.prev}`)
  addClasses(popover.nextButton, `${th.button} ${th.next}`)

  if (popover.progress) {
    addClasses(popover.progress, th.progress)
    popover.progress.textContent =
      props.variant === 'detail'
        ? `${index + 1}/${props.steps.length}`
        : t('admin_tour_step_count', { current: index + 1, total: props.steps.length })
  }

  popover.wrapper.querySelector('.admin-tour-eyebrow')?.remove()
  if (step.eyebrow) {
    const eyebrow = document.createElement('span')
    eyebrow.className = `admin-tour-eyebrow ${EYEBROW_CLASSES}`
    eyebrow.textContent = step.eyebrow
    popover.wrapper.insertBefore(eyebrow, popover.title)
  }

  popover.wrapper.querySelector('.admin-tour-points')?.remove()
  if (step.points && step.points.length) {
    const list = document.createElement('ul')
    list.className = `admin-tour-points ${th.points}`
    // p.text is i18n-sourced → textContent (never innerHTML). Only p.icon is a
    // trusted, author-defined SVG constant, so it alone goes in via innerHTML.
    step.points.forEach((p) => {
      const li = document.createElement('li')
      li.className = th.pointLi
      const iconWrap = document.createElement('span')
      iconWrap.className = `ti ${th.pointIcon}`
      const iconInner = document.createElement('span')
      iconInner.className = 'flex'
      iconInner.innerHTML = p.icon
      iconWrap.appendChild(iconInner)
      const text = document.createElement('span')
      if (p.label) {
        const label = document.createElement('strong')
        label.className = th.pointLabel
        label.textContent = p.label
        text.appendChild(label)
        text.appendChild(document.createTextNode(` — ${p.text}`))
      } else {
        text.textContent = p.text
      }
      li.appendChild(iconWrap)
      li.appendChild(text)
      list.appendChild(li)
    })
    popover.wrapper.insertBefore(list, popover.footer)
  }
}

async function buildAndDrive() {
  if (driverObj?.isActive()) return
  const driver = await loadDriver()
  // stop() can run while the chunk is still in flight — don't drive a cancelled tour.
  if (cancelled || driverObj?.isActive()) return
  driverObj = driver({
    steps: buildDriverSteps(),
    animate: true,
    allowClose: false, // controlled flow — navigate via the card buttons only
    disableActiveInteraction: true,
    overlayColor:
      getComputedStyle(document.documentElement).getPropertyValue('--admin-tour-overlay').trim() ||
      '#0f1728',
    overlayOpacity: 0.64,
    stagePadding: 4,
    stageRadius: 6,
    showProgress: true,
    prevBtnText: t('admin_tour_back'),
    nextBtnText: t('admin_tour_next'),
    doneBtnText: props.variant === 'detail' ? t('detail_tour_get_started') : t('admin_tour_finish'),
    onPopoverRender: (popover, { state }) => renderPopover(popover, state),
    onDestroyed: () => handleFinish(),
  })
  driverObj.drive()
}

function start() {
  if (driverObj?.isActive()) return
  finishing = false
  const firstStep = props.steps[0]
  const selector = firstStep && stepSelector(firstStep)
  let attempts = 0
  const MAX_ATTEMPTS = 180 // ~3s at 60fps — long enough for FlotoModule's slot to mount
  const tryStart = () => {
    if (cancelled) return
    if (!selector || document.querySelector(selector)) {
      // driver.js chunk can fail to load; release `open` so the tour can retry.
      buildAndDrive().catch(() => emit('update:open', false))
      return
    }
    // Element still absent — keep waiting. Give up silently rather than show
    // driver's centered "dummy" fallback (a popover with no spotlight).
    if (attempts >= MAX_ATTEMPTS) {
      emit('update:open', false)
      return
    }
    attempts += 1
    rafId = window.requestAnimationFrame(tryStart)
  }
  cancelled = false
  tryStart()
}

function stop() {
  cancelled = true
  if (rafId) {
    window.cancelAnimationFrame(rafId)
    rafId = null
  }
  if (driverObj?.isActive()) driverObj.destroy()
  driverObj = null
}

function handleFinish() {
  if (finishing) return
  finishing = true
  driverObj = null
  emit('update:open', false)
  emit('finish')
}

watch(
  () => props.open,
  (value) => (value ? start() : stop()),
  { immediate: true }
)

onBeforeUnmount(stop)
</script>
