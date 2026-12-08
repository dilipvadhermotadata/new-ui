import { describe, it, expect } from 'vitest'
import { transformResponseTemplate, transformResponseTemplateForServer } from '@data/response-template'

describe('response-template.js', () => {
  describe('transformResponseTemplate', () => {
    it('maps all fields and inverts disabled to enabled', () => {
      expect(transformResponseTemplate({
        id: 1,
        name: 'Greeting',
        content: '<p>Hello</p>',
        fileAttachments: [],
        deleteableOob: true,
        updatebleOob: false,
        createdById: 5,
        createdTime: 1000,
        updatedById: 6,
        updatedTime: 2000,
        disabled: false,
      })).toEqual({
        id: 1,
        name: 'Greeting',
        content: '<p>Hello</p>',
        fileAttachments: [],
        canDelete: true,
        canEdit: false,
        createdBy: 5,
        createdAt: 1000,
        updatedBy: 6,
        updatedAt: 2000,
        enabled: true,
      })
    })
  })

  describe('transformResponseTemplateForServer', () => {
    it('maps fields and inverts enabled to disabled', () => {
      expect(transformResponseTemplateForServer({
        name: 'Greeting',
        content: '<p>Hello</p>',
        fileAttachments: [],
        enabled: true,
      })).toEqual({
        name: 'Greeting',
        content: '<p>Hello</p>',
        fileAttachments: [],
        disabled: false,
      })
    })
  })
})
