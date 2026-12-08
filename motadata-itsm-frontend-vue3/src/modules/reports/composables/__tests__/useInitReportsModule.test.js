import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const setCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))

import { useInitReportsModule } from '../useInitReportsModule'

describe('useInitReportsModule', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('returns an async function', () => {
    const initReportsModule = useInitReportsModule()
    expect(typeof initReportsModule).toBe('function')
  })

  it('calls setCurrentModule with reports prefix', async () => {
    const initReportsModule = useInitReportsModule()
    await initReportsModule()
    expect(setCurrentModule).toHaveBeenCalledWith('reports')
  })

  it('skips setCurrentModule when setCurrentModule=false', async () => {
    const initReportsModule = useInitReportsModule()
    await initReportsModule(false)
    expect(setCurrentModule).not.toHaveBeenCalled()
  })
})
