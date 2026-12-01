import { describe, expect, it } from 'vitest'
import { card } from '@/shoe'
import { cardAlt, cardName, listCards, showsLabel, totalLabel } from '@/ui/lib/cards'
import { fmtElapsed, fmtInt, fmtPct, fmtSigned, fmtSignedInt } from '@/ui/lib/format'
import { parsePlayUrl } from '@/ui/hooks/useGame'
import { parseSeed, toSimConfig, DEFAULT_LAB_FORM } from '@/ui/hooks/useLabConfig'

describe('format', () => {
  it('uses a true minus and explicit plus', () => {
    expect(fmtPct(0.0062)).toBe('+0.62%')
    expect(fmtPct(-0.0048)).toBe('−0.48%')
    expect(fmtSigned(0)).toBe('0.00')
    expect(fmtSignedInt(-10)).toBe('−10')
    expect(fmtInt(1010)).toBe('1,010')
    expect(fmtElapsed(7_400)).toBe('0:07')
  })
})

describe('card names (AC-SR-01: words, never codes)', () => {
  it('names tens and faces in words', () => {
    expect(cardName(card('0H'))).toBe('10 of hearts')
    expect(cardAlt(card('KS'))).toBe('King of spades')
    expect(listCards([card('0H'), card('6S')])).toBe('10 of hearts and 6 of spades')
    expect(totalLabel({ total: 17, soft: true })).toBe('Soft 17')
    expect(showsLabel(card('QD'))).toBe('Shows 10')
    expect(showsLabel(card('AD'))).toBe('Shows A')
  })
})

describe('Play URL contract', () => {
  it('parses ?shoe=local&seed=n', () => {
    expect(parsePlayUrl('?shoe=local&seed=42')).toEqual({ shoe: 'local', seed: 42 })
    expect(parsePlayUrl('')).toEqual({ shoe: 'api', seed: null })
    expect(parsePlayUrl('?shoe=local').seed).toBe(21)
  })
})

describe('Lab form', () => {
  it('validates seed and strategy count', () => {
    expect(parseSeed('21')).toBe(21)
    expect(parseSeed('2.5')).toBeNull()
    expect(parseSeed('')).toBeNull()
    expect(toSimConfig(DEFAULT_LAB_FORM)?.strategyIds).toEqual(['basic-flat', 'hilo-1-8'])
    expect(toSimConfig({ ...DEFAULT_LAB_FORM, strategyIds: ['basic-flat'] })).toBeNull()
    expect(toSimConfig({ ...DEFAULT_LAB_FORM, seedText: 'x' })).toBeNull()
  })
})
