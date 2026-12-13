import { describe, expect, it } from 'vitest'
import { miniGameByHash } from '../../minigames/registry'
import { drawSoup, soupRound } from '../../minigames/soupDeck'
import type { SoupData } from '../../platform/storage'
import puzzles from './puzzles.json'

const empty: SoupData = { difficulty: 'easy', currentId: null, seen: { easy: [], medium: [], hard: [] } }
const counts = {
  easy: { 本格: 189, 变格: 13, replacements: 94 },
  medium: { 本格: 159, 变格: 42, replacements: 100 },
  hard: { 本格: 113, 变格: 89, replacements: 100 },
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

  it('每道题都有可定位且不重复的公开出处', () => {
    const originals = new Set<string>()
    for (const { sources } of puzzles) {
      expect(sources.length).toBeGreaterThan(0)
      for (const { label, url } of sources) {
        expect(label.trim()).not.toBe('')
        expect(new URL(url).protocol).toBe('https:')
      }
      originals.add(sources[0].url)
    }
    expect(originals.size).toBe(puzzles.length)
  })

  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    const expected = counts[difficulty]
    const total = expected.本格 + expected.变格
    const replacements = expected.replacements
    const pool = puzzles.filter((puzzle) => puzzle.difficulty === difficulty)
    const prefix = difficulty[0].toUpperCase()
    const oldIds = Array.from({ length: total }, (_, i) => prefix + String(i + 1).padStart(3, '0'))
    const retained = oldIds.filter((id) => Number(id.slice(1)) > 100 || (difficulty === 'easy' && id <= 'E006'))
    const added = Array.from({ length: replacements }, (_, i) => prefix + 'R' + String(i + 1).padStart(3, '0'))

    it(`${difficulty} 公开题保留原编号，替换题使用全新编号`, () => {
      expect(pool.map((puzzle) => puzzle.id).sort()).toEqual([...retained, ...added])
      expect(pool.filter((puzzle) => puzzle.kind === '本格')).toHaveLength(expected.本格)
      expect(pool.filter((puzzle) => puzzle.kind === '变格')).toHaveLength(expected.变格)
    })

    it(`${difficulty} 已抽完旧题的存档会先抽齐所有替换题`, () => {
      const additions = new Set(added)
      let progress: SoupData = { ...empty, difficulty, seen: { ...empty.seen, [difficulty]: oldIds } }
      expect(soupRound(progress).played).toEqual(retained)
      for (let i = 0; i < replacements; i++) {
        progress = drawSoup(progress, () => 0.5)
        expect(additions.delete(progress.currentId!)).toBe(true)
      }
      expect(progress.seen[difficulty]).toHaveLength(total)
    })

    it(`${difficulty} 首题和下一题都随机，两批都有余题时同一批最多连出两道`, () => {
      const start = { ...empty, difficulty }
      const low = () => 0
      const high = () => 0.999999
      const first = drawSoup(start, low)
      const last = drawSoup(start, high)
      expect(first.currentId).toBe(retained[0])
      expect(last.currentId).toBe(added.at(-1))
      expect(drawSoup(first, high).currentId).toBe(last.currentId)
      expect(drawSoup(last, low).currentId).toBe(first.currentId)
      expect(drawSoup(drawSoup(first, low), low).currentId).toBe(added[0])
      expect(drawSoup(drawSoup(last, high), high).currentId).toBe(retained.at(-1))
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
    const saved = { ...empty, currentId: 'E007', seen: { easy: ['E001', 'E007'], medium: ['M101'], hard: [] } }
    expect(soupRound(saved).card).toBeUndefined()
    expect(soupRound(saved).played).toEqual(['E001'])
    const next = drawSoup(saved, () => 0)
    expect(next.seen.easy).toEqual(['E001', next.currentId])
    expect(next.seen.medium).toEqual(['M101'])
    expect(next.seen.hard).toEqual([])
  })
})
