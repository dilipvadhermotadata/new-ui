import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const initTicketModuleMock = vi.fn().mockResolvedValue(undefined)
const initAssetModuleMock = vi.fn().mockResolvedValue(undefined)
const initCmdbModuleMock = vi.fn().mockResolvedValue(undefined)
const initPurchaseModuleMock = vi.fn().mockResolvedValue(undefined)
const initProjectModuleMock = vi.fn().mockResolvedValue(undefined)
const initTaskModuleMock = vi.fn().mockResolvedValue(undefined)
const initContractModuleMock = vi.fn().mockResolvedValue(undefined)

vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: vi.fn(() => initTicketModuleMock),
}))
vi.mock('@/modules/asset/composables/useInitAssetModule', () => ({
  useInitAssetModule: vi.fn(() => initAssetModuleMock),
}))
vi.mock('@/modules/cmdb/composables/useInitCmdbModule', () => ({
  useInitCmdbModule: vi.fn(() => initCmdbModuleMock),
}))
vi.mock('@/modules/purchase/composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: vi.fn(() => initPurchaseModuleMock),
}))
vi.mock('@/modules/project/composables/useInitProjectModule', () => ({
  useInitProjectModule: vi.fn(() => initProjectModuleMock),
}))
vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: vi.fn(() => initTaskModuleMock),
}))
vi.mock('@/modules/contracts/composables/useInitContractModule', () => ({
  useInitContractModule: vi.fn(() => initContractModuleMock),
}))

import { useInitKpiWidgetModule } from '../useInitKpiWidgetModule'
import Constants from '@/constants'

describe('useInitKpiWidgetModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('returns a function', () => {
    const init = useInitKpiWidgetModule()
    expect(typeof init).toBe('function')
  })

  it('returns immediately when moduleName is falsy', async () => {
    const init = useInitKpiWidgetModule()
    await init(null)
    expect(initTicketModuleMock).not.toHaveBeenCalled()
    expect(initAssetModuleMock).not.toHaveBeenCalled()
  })

  it('calls initTicketModule for REQUEST', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.REQUEST)
    expect(initTicketModuleMock).toHaveBeenCalledWith(Constants.REQUEST, false)
  })

  it('calls initTicketModule for PROBLEM', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.PROBLEM)
    expect(initTicketModuleMock).toHaveBeenCalledWith(Constants.PROBLEM, false)
  })

  it('calls initTicketModule for CHANGE', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.CHANGE)
    expect(initTicketModuleMock).toHaveBeenCalledWith(Constants.CHANGE, false)
  })

  it('calls initTicketModule for RELEASE', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.RELEASE)
    expect(initTicketModuleMock).toHaveBeenCalledWith(Constants.RELEASE, false)
  })

  it('calls initTicketModule with REQUEST for SERVICE_CATALOG', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.SERVICE_CATALOG)
    expect(initTicketModuleMock).toHaveBeenCalledWith(Constants.REQUEST, false)
  })

  it('calls initAssetModule for ASSET', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.ASSET)
    expect(initAssetModuleMock).toHaveBeenCalledWith(Constants.ASSET, false)
  })

  it('calls initAssetModule for ASSET_HARDWARE', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.ASSET_HARDWARE)
    expect(initAssetModuleMock).toHaveBeenCalledWith(Constants.ASSET_HARDWARE, false)
  })

  it('calls initCmdbModule for CMDB', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.CMDB)
    expect(initCmdbModuleMock).toHaveBeenCalledWith(false)
  })

  it('calls initProjectModule for PROJECT', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.PROJECT)
    expect(initProjectModuleMock).toHaveBeenCalled()
  })

  it('calls initTaskModule for TASK', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.TASK)
    expect(initTaskModuleMock).toHaveBeenCalledWith(Constants.TASK, false)
  })

  it('calls initPurchaseModule for PURCHASE', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.PURCHASE)
    expect(initPurchaseModuleMock).toHaveBeenCalledWith(Constants.PURCHASE, false)
  })

  it('calls initContractModule for CONTRACT', async () => {
    const init = useInitKpiWidgetModule()
    await init(Constants.CONTRACT)
    expect(initContractModuleMock).toHaveBeenCalledWith(Constants.CONTRACT)
  })

  it('resolves without error for unknown moduleName', async () => {
    const init = useInitKpiWidgetModule()
    await expect(init('unknown_module')).resolves.not.toThrow()
  })
})
