// <MProgress> → <DsProgress>
import { h } from 'vue'
import DsProgress from '../../DsProgress.vue'

const STATUS = { exception: 'danger', success: 'success', normal: 'brand', active: 'brand' }

export default (p, _slots, { bool }) => {
  const value = Math.max(0, Math.min(100, Number(p.modelValue ?? p.percent ?? 0) || 0))
  const circular = (p.type ?? 'circle') !== 'line'
  const size = Array.isArray(p.size) ? p.size[1] : p.size
  const showInfo = p.showInfo === undefined ? true : bool(p.showInfo)
  return h(DsProgress, {
    type: circular ? 'circular' : 'linear',
    value,
    tone: STATUS[p.status] || (value >= 100 ? 'success' : 'brand'),
    // Line: bar height ≥ 8 → md (8px). Circle: product sizes run 60–120px → md ring (72px); small KPI rings → sm (40px).
    size: circular ? (Number(size) >= 56 || size === undefined || size === 'default' ? 'md' : 'sm') : Number(size) >= 8 || size === 'default' ? 'md' : 'sm',
    showValue: !circular && showInfo,
    valueText: typeof p.format === 'function' ? String(p.format(value)) : undefined,
    class: p.class,
    style: p.style,
  })
}
