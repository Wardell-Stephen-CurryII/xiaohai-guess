import { describe, expect, it } from 'vitest'
import { miniGameByHash } from '../../minigames/registry'
import { drawSoup, soupRound } from '../../minigames/soupDeck'
import type { SoupData } from '../../platform/storage'
import puzzles from './puzzles.json'

const empty: SoupData = { difficulty: 'easy', currentId: null, seen: { easy: [], medium: [], hard: [] } }
const counts = {
  easy: { 本格: 163, 变格: 39, previous: 102 },
  medium: { 本格: 157, 变格: 44, previous: 101 },
  hard: { 本格: 132, 变格: 70, previous: 102 },
}

describe('海龟汤', () => {
  it('题目完整，跨难度去重', () => {
    expect(puzzles).toHaveLength(605)
    expect(miniGameByHash('#soup')?.desc).toContain(`${puzzles.length} 道谜题`)
    for (const field of ['id', 'title', 'surface', 'answer'] as const) {
      const values = puzzles.map((puzzle) => puzzle[field])
      expect(values.filter((value) => !value.trim() || value !== value.trim())).toEqual([])
      expect(new Set(values).size, field).toBe(puzzles.length)
    }
  })

  it('公开题库的 300 道题均有可定位且不重复的原题链接', () => {
    const originals = new Set<string>()
    for (const { sources } of puzzles) {
      if (!sources) continue
      expect(sources.length).toBeGreaterThan(0)
      for (const { label, url } of sources) {
        expect(label.trim()).not.toBe('')
        expect(new URL(url).protocol).toBe('https:')
      }
      originals.add(sources[0].url)
    }
    expect(originals.size).toBe(300)
  })

  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    const expected = counts[difficulty]
    const total = expected.本格 + expected.变格

    it(`${difficulty} 抽完旧题的存档会先抽齐新增的 100 道题`, () => {
      const pool = puzzles.filter((p) => p.difficulty === difficulty)
      const seen = pool.filter((p) => Number(p.id.slice(1)) <= expected.previous).map((p) => p.id)
      const additions = new Set(pool.filter((p) => p.sources).map((p) => p.id))
      expect(additions.size).toBe(100)
      let progress: SoupData = { ...empty, difficulty, seen: { ...empty.seen, [difficulty]: seen } }
      for (let i = 0; i < 100; i++) {
        progress = drawSoup(progress, () => 0.5)
        expect(additions.delete(progress.currentId!)).toBe(true)
      }
      expect(progress.seen[difficulty]).toHaveLength(total)
    })

    it(`${difficulty} 编号连续且本格、变格数量正确`, () => {
      const pool = puzzles.filter((puzzle) => puzzle.difficulty === difficulty)
      const prefix = difficulty[0].toUpperCase()
      const ids = Array.from({ length: total }, (_, i) => prefix + String(i + 1).padStart(3, '0'))
      expect(pool.map((puzzle) => puzzle.id).sort()).toEqual(ids)
      expect(pool.filter((puzzle) => puzzle.kind === '本格')).toHaveLength(expected.本格)
      expect(pool.filter((puzzle) => puzzle.kind === '变格')).toHaveLength(expected.变格)
    })

    it(`${difficulty} 抽完再循环，切换难度后也不会连出同一题`, () => {
      let progress: SoupData = { ...empty, difficulty }
      const rng = () => 0.5
      const drawn = new Set<string>()
      for (let i = 0; i < total; i++) {
        progress = drawSoup(progress, rng)
        const { card } = soupRound(progress)
        expect(card?.difficulty).toBe(difficulty)
        drawn.add(card!.id)
      }
      expect(drawn.size).toBe(total)
      const next = drawSoup({ ...progress, currentId: null }, rng)
      expect(next.currentId).not.toBe(progress.currentId)
      expect(next.seen[difficulty]).toEqual([next.currentId])
    })
  }

  it('换难度保留其他记录，旧题下架时忽略失效的编号', () => {
    const saved = { ...empty, currentId: 'E999', seen: { easy: ['E001', 'E999'], medium: ['M012'], hard: [] } }
    expect(soupRound(saved).card).toBeUndefined()
    expect(soupRound(saved).played).toEqual(['E001'])
    const next = drawSoup(saved, () => 0)
    expect(next.seen.easy).toEqual(['E001', next.currentId])
    expect(next.seen.medium).toEqual(['M012'])
    expect(next.seen.hard).toEqual([])
  })
})
