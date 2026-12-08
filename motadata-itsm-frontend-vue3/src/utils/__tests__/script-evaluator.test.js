import { describe, it, expect } from 'vitest'
import scriptEvaluator from '@utils/script-evaluator'

describe('scriptEvaluator', () => {
  it('evaluates simple expression with context', async () => {
    const result = await scriptEvaluator('x + y', { x: 2, y: 3 })
    expect(result).toBe(5)
  })

  it('evaluates string concatenation', async () => {
    const result = await scriptEvaluator('greeting + " " + name', {
      greeting: 'Hello',
      name: 'World',
    })
    expect(result).toBe('Hello World')
  })

  it('evaluates with array context', async () => {
    const result = await scriptEvaluator('items.length', {
      items: [1, 2, 3],
    })
    expect(result).toBe(3)
  })

  it('evaluates conditional expression', async () => {
    const result = await scriptEvaluator('value > 10 ? "high" : "low"', {
      value: 15,
    })
    expect(result).toBe('high')
  })

  it('evaluates with object context', async () => {
    const result = await scriptEvaluator('user.name', {
      user: { name: 'Admin' },
    })
    expect(result).toBe('Admin')
  })

  it('returns undefined for undefined variables in scope', async () => {
    const result = await scriptEvaluator('typeof missing === "undefined"', {})
    expect(result).toBe(true)
  })

  it('evaluates boolean expression', async () => {
    const result = await scriptEvaluator('a && b', { a: true, b: false })
    expect(result).toBe(false)
  })

  it('evaluates with numeric operations', async () => {
    const result = await scriptEvaluator('a * b + c', { a: 3, b: 4, c: 5 })
    expect(result).toBe(17)
  })

  it('evaluates with empty context', async () => {
    const result = await scriptEvaluator('1 + 1', {})
    expect(result).toBe(2)
  })

  it('evaluates array operations in context', async () => {
    const result = await scriptEvaluator('arr.filter(x => x > 2)', { arr: [1, 2, 3, 4] })
    expect(result).toEqual([3, 4])
  })

  it('evaluates string template expression', async () => {
    const result = await scriptEvaluator('`Hello ${name}!`', { name: 'World' })
    expect(result).toBe('Hello World!')
  })

  it('evaluates null coalescing', async () => {
    const result = await scriptEvaluator('val ?? "default"', { val: null })
    expect(result).toBe('default')
  })

  it('evaluates nested object access', async () => {
    const result = await scriptEvaluator('data.nested.value', {
      data: { nested: { value: 42 } },
    })
    expect(result).toBe(42)
  })

  it('handles multiple context variables', async () => {
    const result = await scriptEvaluator('a + b + c + d', {
      a: 1,
      b: 2,
      c: 3,
      d: 4,
    })
    expect(result).toBe(10)
  })

  it('returns a promise that resolves', async () => {
    const promise = scriptEvaluator('42', {})
    expect(promise).toBeInstanceOf(Promise)
    expect(await promise).toBe(42)
  })
})
