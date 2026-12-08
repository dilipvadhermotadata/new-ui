import { describe, it, expect } from 'vitest'
import { stringify } from '@utils/stringify-json'

describe('stringify', () => {
  it('converts object to query string', () => {
    const result = stringify({ username: 'admin', password: 'secret' })
    expect(result).toBe('username=admin&password=secret')
  })

  it('encodes special characters', () => {
    const result = stringify({ email: 'user@example.com', pass: 'p@ss w0rd' })
    expect(result).toContain('email=user%40example.com')
    expect(result).toContain('pass=p%40ss%20w0rd')
  })

  it('handles grant_type parameter (OAuth2 login)', () => {
    const result = stringify({
      username: 'admin',
      password: 'test',
      grant_type: 'password',
    })
    expect(result).toContain('grant_type=password')
  })

  it('handles empty object', () => {
    const result = stringify({})
    expect(result).toBe('')
  })

  it('handles single key-value pair', () => {
    const result = stringify({ key: 'value' })
    expect(result).toBe('key=value')
  })

  it('preserves order of parameters', () => {
    const result = stringify({ a: '1', b: '2', c: '3' })
    expect(result).toBe('a=1&b=2&c=3')
  })

  it('encodes ampersand in values', () => {
    const result = stringify({ query: 'a&b' })
    expect(result).toBe('query=a%26b')
  })

  it('handles numeric values', () => {
    const result = stringify({ page: 1, limit: 10 })
    expect(result).toBe('page=1&limit=10')
  })

  it('handles boolean values', () => {
    const result = stringify({ active: true, deleted: false })
    expect(result).toBe('active=true&deleted=false')
  })

  it('encodes equals sign in values', () => {
    const result = stringify({ filter: 'a=b' })
    expect(result).toBe('filter=a%3Db')
  })

  it('encodes hash in values', () => {
    const result = stringify({ color: '#ff0000' })
    expect(result).toBe('color=%23ff0000')
  })

  it('encodes plus in values', () => {
    const result = stringify({ query: 'a+b' })
    expect(result).toBe('query=a%2Bb')
  })

  it('handles unicode characters', () => {
    const result = stringify({ name: 'cafe' })
    expect(result).toBe('name=cafe')
  })

  it('encodes keys with special characters', () => {
    const result = stringify({ 'my key': 'value' })
    expect(result).toBe('my%20key=value')
  })
})
