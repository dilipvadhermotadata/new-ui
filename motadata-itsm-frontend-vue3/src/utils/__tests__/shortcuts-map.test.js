import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key, params) => {
    if (params) return `${key}`
    return key
  }),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key, count) => key),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    SERVICE_CATALOG: 'service_catalog',
    REPORT: 'report',
  },
}))

import { SHORTCUT_MAP } from '../shortcuts-map'

describe('SHORTCUT_MAP', () => {
  const shortcuts = SHORTCUT_MAP()

  it('is a function that returns an array', () => {
    expect(typeof SHORTCUT_MAP).toBe('function')
    expect(Array.isArray(shortcuts)).toBe(true)
  })

  it('returns an array of shortcut objects', () => {
    expect(shortcuts.length).toBeGreaterThan(0)
  })

  it('each shortcut has required properties', () => {
    shortcuts.forEach((shortcut) => {
      expect(shortcut).toHaveProperty('key')
      expect(shortcut).toHaveProperty('command')
      expect(shortcut).toHaveProperty('groups')
      expect(Array.isArray(shortcut.key)).toBe(true)
      expect(typeof shortcut.command).toBe('string')
      expect(Array.isArray(shortcut.groups)).toBe(true)
    })
  })

  it('each shortcut has a keyDescription', () => {
    shortcuts.forEach((shortcut) => {
      expect(shortcut).toHaveProperty('keyDescription')
      expect(typeof shortcut.keyDescription).toBe('string')
      expect(shortcut.keyDescription).toContain('<code>')
    })
  })

  it('each shortcut has a description (string or function)', () => {
    shortcuts.forEach((shortcut) => {
      expect(shortcut).toHaveProperty('description')
      const descType = typeof shortcut.description
      expect(['string', 'function']).toContain(descType)
    })
  })

  // Navigation shortcuts
  describe('show_shortcut_help', () => {
    it('has alt+f1 key binding', () => {
      const s = shortcuts.find((s) => s.command === 'show_shortcut_help')
      expect(s).toBeDefined()
      expect(s.key).toEqual(['alt+f1'])
      expect(s.groups).toContain('navigate')
    })

    it('supportedModules always returns true', () => {
      const s = shortcuts.find((s) => s.command === 'show_shortcut_help')
      expect(s.supportedModules([], [])).toBe(true)
    })
  })

  describe('create_request', () => {
    const s = shortcuts.find((s) => s.command === 'create_request')

    it('has c r key binding', () => {
      expect(s.key).toEqual(['c r'])
    })

    it('supportedModules returns true when request is in both license and user modules', () => {
      expect(s.supportedModules(['request'], ['request'])).toBe(true)
    })

    it('supportedModules returns false when request not in license', () => {
      expect(s.supportedModules(['problem'], ['request'])).toBe(false)
    })

    it('supportedModules returns false when request not in user modules', () => {
      expect(s.supportedModules(['request'], ['problem'])).toBe(false)
    })

    it('routeArgs returns portal route when isPortal', () => {
      expect(s.routeArgs(true)).toEqual(['support-portal', 'create-request'])
    })

    it('routeArgs returns ticket route when not portal', () => {
      const args = s.routeArgs(false)
      expect(args[0]).toBe('ticket')
      expect(args[1]).toBe('create')
      expect(args[2]).toHaveProperty('params')
    })
  })

  describe('create_problem', () => {
    it('has c p key binding', () => {
      const s = shortcuts.find((s) => s.command === 'create_problem')
      expect(s.key).toEqual(['c p'])
      expect(s.routeArgs).toBeInstanceOf(Array)
    })
  })

  describe('create_change', () => {
    it('has c c key binding', () => {
      const s = shortcuts.find((s) => s.command === 'create_change')
      expect(s.key).toEqual(['c c'])
    })
  })

  describe('create_release', () => {
    it('has c l key binding', () => {
      const s = shortcuts.find((s) => s.command === 'create_release')
      expect(s.key).toEqual(['c l'])
    })
  })

  describe('create_service_request', () => {
    const s = shortcuts.find((s) => s.command === 'create_service_request')

    it('has c s key binding', () => {
      expect(s.key).toEqual(['c s'])
    })

    it('supportedModules accepts destructured config param', () => {
      // allowRequesterToAccessServiceRequest must be true to pass the guard,
      // but requires SERVICE_CATALOG in licenseModules to return true
      expect(
        s.supportedModules([], [], false, { allowRequesterToAccessServiceRequest: false })
      ).toBe(false)
      expect(() =>
        s.supportedModules([], [], false, { allowRequesterToAccessServiceRequest: true })
      ).not.toThrow()
    })

    it('routeArgs returns portal route when isPortal', () => {
      expect(s.routeArgs(true)).toEqual(['support-portal', 'service-list'])
    })

    it('routeArgs returns service-catalog route when not portal', () => {
      expect(s.routeArgs(false)).toEqual(['service-catalog', 'request'])
    })
  })

  describe('create_asset', () => {
    it('has c a key binding', () => {
      const s = shortcuts.find((s) => s.command === 'create_asset')
      expect(s.key).toEqual(['c a'])
      expect(s.routeArgs).toEqual(['asset', 'create'])
    })
  })

  describe('go_to_request', () => {
    const s = shortcuts.find((s) => s.command === 'go_to_request')

    it('has g i key binding', () => {
      expect(s.key).toEqual(['g i'])
    })

    it('routeArgs returns portal route when isPortal', () => {
      const args = s.routeArgs(true)
      expect(args[0]).toBe('support-portal')
      expect(args[1]).toBe('my-requests')
    })

    it('routeArgs returns ticket route when not portal', () => {
      const args = s.routeArgs(false)
      expect(args[0]).toBe('ticket')
    })
  })

  describe('go_to navigation shortcuts', () => {
    const goCommands = ['go_to_problem', 'go_to_change', 'go_to_release']

    goCommands.forEach((cmd) => {
      it(`${cmd} exists and has navigate group`, () => {
        const s = shortcuts.find((s) => s.command === cmd)
        expect(s).toBeDefined()
        expect(s.groups).toContain('navigate')
      })
    })
  })

  describe('go_to_asset', () => {
    const s = shortcuts.find((s) => s.command === 'go_to_asset')

    it('has g a key binding', () => {
      expect(s.key).toEqual(['g a'])
    })

    it('routeArgs returns portal route when isPortal', () => {
      expect(s.routeArgs(true)).toEqual(['support-portal', 'my-assets'])
    })

    it('routeArgs returns asset route when not portal', () => {
      const args = s.routeArgs(false)
      expect(args[0]).toBe('asset')
    })
  })

  describe('go_to_knowledge', () => {
    const s = shortcuts.find((s) => s.command === 'go_to_knowledge')

    it('has g k key binding', () => {
      expect(s.key).toEqual(['g k'])
    })

    it('accepts allowRequesterToAccessKB config', () => {
      expect(s.supportedModules([], [], false, { allowRequesterToAccessKB: true })).toBe(true)
    })

    it('routeArgs returns knowledge route', () => {
      expect(s.routeArgs(false)).toEqual(['knowledge'])
    })
  })

  describe('go_to_report', () => {
    const s = shortcuts.find((s) => s.command === 'go_to_report')

    it('checks user modules for report access', () => {
      expect(s.supportedModules([], ['report'])).toBe(true)
      expect(s.supportedModules([], ['request'])).toBe(false)
    })

    it('has static routeArgs', () => {
      expect(s.routeArgs).toEqual(['reports'])
    })
  })

  describe('go_to_approvals', () => {
    const s = shortcuts.find((s) => s.command === 'go_to_approvals')

    it('has g m key binding', () => {
      expect(s.key).toEqual(['g m'])
    })

    it('accepts allowRequesterToAccessMyApprovals config', () => {
      expect(s.supportedModules([], [], false, { allowRequesterToAccessMyApprovals: true })).toBe(
        true
      )
    })

    it('routeArgs returns portal route when isPortal', () => {
      expect(s.routeArgs(true)).toEqual(['support-portal', 'my-approvals'])
    })

    it('routeArgs returns my-approval route when not portal', () => {
      expect(s.routeArgs(false)).toEqual(['my-approval'])
    })
  })

  describe('go_to_tasks', () => {
    it('has g t key binding and static routeArgs', () => {
      const s = shortcuts.find((s) => s.command === 'go_to_tasks')
      expect(s.key).toEqual(['g t'])
      expect(s.routeArgs).toEqual(['my-tasks'])
    })
  })

  // Detail page shortcuts
  describe('next-page / previous-page', () => {
    it('next-page has ctrl+right key and description function', () => {
      const s = shortcuts.find((s) => s.command === 'next-page')
      expect(s.key).toEqual(['ctrl+right'])
      expect(typeof s.description).toBe('function')
      expect(typeof s.description('list-view')).toBe('string')
      expect(typeof s.description('detail-page')).toBe('string')
    })

    it('previous-page has ctrl+left key and description function', () => {
      const s = shortcuts.find((s) => s.command === 'previous-page')
      expect(s.key).toEqual(['ctrl+left'])
      expect(typeof s.description).toBe('function')
      expect(typeof s.description('list-view')).toBe('string')
    })
  })

  describe('create-task', () => {
    const s = shortcuts.find((s) => s.command === 'create-task')

    it('requires request, problem, or change license', () => {
      expect(s.supportedModules(['request'], [])).toBe(true)
      expect(s.supportedModules(['problem'], [])).toBe(true)
      expect(s.supportedModules(['change'], [])).toBe(true)
      expect(s.supportedModules(['asset'], [])).toBe(false)
    })
  })

  describe('create-worklog', () => {
    const s = shortcuts.find((s) => s.command === 'create-worklog')

    it('has c w key binding', () => {
      expect(s.key).toEqual(['c w'])
    })

    it('requires request, problem, or change license', () => {
      expect(s.supportedModules(['request'], [])).toBe(true)
      expect(s.supportedModules(['problem'], [])).toBe(true)
      expect(s.supportedModules(['change'], [])).toBe(true)
      expect(s.supportedModules(['asset'], [])).toBe(false)
    })
  })

  describe('close-ticket', () => {
    const s = shortcuts.find((s) => s.command === 'close-ticket')

    it('has ~ key binding', () => {
      expect(s.key).toEqual(['~'])
    })

    it('requires request, problem, or change license', () => {
      expect(s.supportedModules(['request'], [])).toBe(true)
      expect(s.supportedModules(['change'], [])).toBe(true)
      expect(s.supportedModules(['asset'], [])).toBe(false)
    })
  })

  describe('detail page action shortcuts', () => {
    const actionCommands = ['mark-spam', 'archive', 'watch', 'scenario']

    actionCommands.forEach((cmd) => {
      it(`${cmd} exists in detail-page group with preCommand`, () => {
        const s = shortcuts.find((s) => s.command === cmd)
        expect(s).toBeDefined()
        expect(s.groups).toContain('detail-page')
        expect(s.preCommand).toBeDefined()
        expect(s.preCommandGap).toBeDefined()
      })
    })
  })

  describe('conversation shortcuts', () => {
    const convCommands = ['reply', 'collaborate', 'note', 'diagnosis', 'solution', 'forward']

    convCommands.forEach((cmd) => {
      it(`${cmd} exists in detail-page group with conversation preCommand`, () => {
        const s = shortcuts.find((s) => s.command === cmd)
        expect(s).toBeDefined()
        expect(s.groups).toContain('detail-page')
        expect(s.preCommand).toBe('conversation')
      })
    })

    it('reply requires request, problem, or change license', () => {
      const s = shortcuts.find((s) => s.command === 'reply')
      expect(s.supportedModules(['request'], [])).toBe(true)
      expect(s.supportedModules(['problem'], [])).toBe(true)
      expect(s.supportedModules(['change'], [])).toBe(true)
      expect(s.supportedModules(['asset'], [])).toBe(false)
    })
  })

  it('all supportedModules functions are callable', () => {
    shortcuts.forEach((shortcut) => {
      if (shortcut.supportedModules) {
        expect(typeof shortcut.supportedModules).toBe('function')
        // Should not throw
        const result = shortcut.supportedModules(
          ['request', 'problem', 'change', 'release', 'asset', 'report'],
          ['request', 'problem', 'change', 'release', 'asset', 'report'],
          false,
          {
            allowRequesterToAccessKB: true,
            allowRequesterToAccessServiceRequest: true,
            allowRequesterToAccessMyApprovals: true,
          }
        )
        expect(typeof result).toBe('boolean')
      }
    })
  })

  it('all routeArgs functions return arrays', () => {
    shortcuts.forEach((shortcut) => {
      if (typeof shortcut.routeArgs === 'function') {
        const portalResult = shortcut.routeArgs(true)
        const nonPortalResult = shortcut.routeArgs(false)
        expect(Array.isArray(portalResult)).toBe(true)
        expect(Array.isArray(nonPortalResult)).toBe(true)
      } else if (shortcut.routeArgs) {
        expect(Array.isArray(shortcut.routeArgs)).toBe(true)
      }
    })
  })
})

describe('SHORTCUT_MAP supportedModules truth table', () => {
  const byCommand = (command) => SHORTCUT_MAP().find((s) => s.command === command)
  const ALL = ['request', 'problem', 'change', 'release', 'asset', 'service_catalog', 'report']

  // [command, module required in both lists, whether the support portal is blocked]
  it.each([
    ['create_request', 'request', false],
    ['create_problem', 'problem', true],
    ['create_change', 'change', true],
    ['create_release', 'release', true],
    ['create_asset', 'asset', true],
    ['go_to_request', 'request', false],
    ['go_to_problem', 'problem', true],
    ['go_to_change', 'change', true],
    ['go_to_release', 'release', true],
    ['go_to_asset', 'asset', true],
    ['mark-spam', 'request', true],
    ['watch', 'request', true],
    ['scenario', 'request', true],
    ['diagnosis', 'request', true],
    ['forward', 'request', true],
  ])('%s needs %s in both the licence and the user modules', (command, mod, blocksPortal) => {
    const { supportedModules } = byCommand(command)
    expect(supportedModules(ALL, ALL, false)).toBe(true)
    expect(
      supportedModules(
        ALL.filter((m) => m !== mod),
        ALL,
        false
      )
    ).toBe(false)
    expect(
      supportedModules(
        ALL,
        ALL.filter((m) => m !== mod),
        false
      )
    ).toBe(false)
    expect(supportedModules(ALL, ALL, true)).toBe(!blocksPortal)
  })

  it.each(['archive', 'collaborate', 'note', 'solution'])(
    '%s needs only the request licence and is hidden in the portal',
    (command) => {
      const { supportedModules } = byCommand(command)
      expect(supportedModules(['request'], [], false)).toBe(true)
      expect(supportedModules([], ['request'], false)).toBe(false)
      expect(supportedModules(['request'], [], true)).toBe(false)
    }
  )

  it.each(['create-task', 'create-worklog', 'close-ticket', 'reply'])(
    '%s needs any of the request, problem or change licences',
    (command) => {
      const { supportedModules } = byCommand(command)
      expect(supportedModules(['request'], [], false)).toBe(true)
      expect(supportedModules(['problem'], [], false)).toBe(true)
      expect(supportedModules(['change'], [], false)).toBe(true)
      expect(supportedModules(['asset', 'release'], [], false)).toBe(false)
    }
  )

  it.each(['create-task', 'create-worklog', 'close-ticket'])(
    '%s is hidden in the portal',
    (command) => {
      expect(byCommand(command).supportedModules(['request'], [], true)).toBe(false)
    }
  )

  it.each(['go_to_tasks', 'next-page', 'previous-page'])(
    '%s is available outside the portal only',
    (command) => {
      const { supportedModules } = byCommand(command)
      expect(supportedModules([], [], false)).toBe(true)
      expect(supportedModules([], [], true)).toBe(false)
    }
  )

  it('go_to_report needs the report module and is hidden in the portal', () => {
    const { supportedModules } = byCommand('go_to_report')
    expect(supportedModules([], ['report'], false)).toBe(true)
    expect(supportedModules([], [], false)).toBe(false)
    expect(supportedModules([], ['report'], true)).toBe(false)
  })

  it('create_service_request follows the requester flag and catalog licence', () => {
    const { supportedModules } = byCommand('create_service_request')
    const on = { allowRequesterToAccessServiceRequest: true }
    expect(supportedModules(['service_catalog'], ['request'], false, {})).toBe(false)
    expect(supportedModules(['service_catalog'], ['request'], false, on)).toBe(true)
    expect(supportedModules(['service_catalog'], [], true, on)).toBe(true)
    expect(supportedModules([], ['request'], false, on)).toBe(false)
    expect(supportedModules(['service_catalog'], [], false, on)).toBe(false)
  })

  it.each([
    ['go_to_knowledge', 'allowRequesterToAccessKB'],
    ['go_to_approvals', 'allowRequesterToAccessMyApprovals'],
  ])('%s follows the %s flag', (command, flag) => {
    const { supportedModules } = byCommand(command)
    expect(supportedModules([], [], false, { [flag]: true })).toBe(true)
    expect(supportedModules([], [], false, { [flag]: false })).toBe(false)
  })
})

describe('SHORTCUT_MAP routeArgs', () => {
  const byCommand = (command) => SHORTCUT_MAP().find((s) => s.command === command)

  it.each([
    ['create_request', true, ['support-portal', 'create-request']],
    ['create_service_request', true, ['support-portal', 'service-list']],
    ['create_service_request', false, ['service-catalog', 'request']],
    ['go_to_asset', true, ['support-portal', 'my-assets']],
    ['go_to_asset', false, ['asset', undefined, { params: { assetType: 'asset_hardware' } }]],
    ['go_to_knowledge', true, ['support-portal', 'all-articles']],
    ['go_to_knowledge', false, ['knowledge']],
    ['go_to_approvals', true, ['support-portal', 'my-approvals']],
    ['go_to_approvals', false, ['my-approval']],
    ['go_to_request', true, ['support-portal', 'my-requests', { params: { ticketType: 'asset' } }]],
    ['go_to_request', false, ['ticket', undefined, { params: { ticketType: 'request' } }]],
  ])('%s resolves portal=%s to %j', (command, isPortal, expected) => {
    expect(byCommand(command).routeArgs(isPortal)).toEqual(expected)
  })

  it.each([
    ['create_problem', ['ticket', 'create', { params: { ticketType: 'problem' } }]],
    ['create_change', ['ticket', 'create', { params: { ticketType: 'change' } }]],
    ['create_release', ['ticket', 'create', { params: { ticketType: 'release' } }]],
    ['create_asset', ['asset', 'create']],
    ['go_to_problem', ['ticket', undefined, { params: { ticketType: 'problem' } }]],
    ['go_to_change', ['ticket', undefined, { params: { ticketType: 'change' } }]],
    ['go_to_release', ['ticket', undefined, { params: { ticketType: 'release' } }]],
    ['go_to_report', ['reports']],
    ['go_to_tasks', ['my-tasks']],
  ])('%s has static route args %j', (command, expected) => {
    expect(byCommand(command).routeArgs).toEqual(expected)
  })

  it('create_request outside the portal opens the request create form', () => {
    expect(byCommand('create_request').routeArgs(false)).toEqual([
      'ticket',
      'create',
      { params: { ticketType: 'request' } },
    ])
  })

  it('page shortcuts describe themselves with the next/previous ticket text', () => {
    expect(byCommand('next-page').description('list-view')).toContain('next-ticket')
    expect(byCommand('previous-page').description('detail-page')).toContain('previous-ticket')
  })
})
