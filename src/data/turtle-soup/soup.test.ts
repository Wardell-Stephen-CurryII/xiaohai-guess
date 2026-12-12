import { describe, expect, it } from 'vitest'
import { drawSoup, soupRound } from '../../minigames/soupDeck'
import type { SoupData } from '../../platform/storage'
import puzzles from './puzzles.json'

const empty: SoupData = { difficulty: 'easy', currentId: null, seen: { easy: [], medium: [], hard: [] } }

describe('海龟汤', () => {
  it('题目完整，跨难度去重', () => {
    expect(puzzles).toHaveLength(300)
    for (const field of ['id', 'title', 'surface', 'answer'] as const) {
      const values = puzzles.map((puzzle) => puzzle[field])
      expect(values.filter((value) => !value.trim() || value !== value.trim())).toEqual([])
      expect(new Set(values).size, field).toBe(300)
    }
  })

  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    it(`${difficulty} 有 100 个固定编号，70 道本格、30 道变格`, () => {
      const pool = puzzles.filter((puzzle) => puzzle.difficulty === difficulty)
      const prefix = difficulty[0].toUpperCase()
      const ids = Array.from({ length: 100 }, (_, i) => prefix + String(i + 1).padStart(3, '0'))
      expect(pool.map((puzzle) => puzzle.id).sort()).toEqual(ids)
      expect(pool.filter((puzzle) => puzzle.kind === '本格')).toHaveLength(70)
      expect(pool.filter((puzzle) => puzzle.kind === '变格')).toHaveLength(30)
    })

    it(`${difficulty} 抽完再循环，切换难度后也不会连出同一题`, () => {
      let progress: SoupData = { ...empty, difficulty }
      const rng = () => 0.5
      const drawn = new Set<string>()
      for (let i = 0; i < 100; i++) {
        progress = drawSoup(progress, rng)
        const { card } = soupRound(progress)
        expect(card?.difficulty).toBe(difficulty)
        drawn.add(card!.id)
      }
      expect(drawn.size).toBe(100)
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
