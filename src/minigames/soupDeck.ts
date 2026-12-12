import puzzles from '../data/turtle-soup/puzzles.json'
import type { Rng } from '../game/wordDeck'
import type { SoupData } from '../platform/storage'
import type { Difficulty } from './difficulty'
import { pickFrom } from './promptDeck'

export interface SoupPuzzle {
  id: string
  difficulty: Difficulty
  kind: '本格' | '变格'
  title: string
  surface: string
  answer: string
  sources?: { label: string; url: string }[]
}

const bank = puzzles as SoupPuzzle[]

export function soupRound({ difficulty, currentId, seen }: SoupData) {
  const pool = bank.filter((puzzle) => puzzle.difficulty === difficulty)
  const ids = pool.map((puzzle) => puzzle.id)
  const played = seen[difficulty].filter((id) => ids.includes(id))
  const card = pool.find((puzzle) => puzzle.id === currentId)
  return { ids, played, card }
}

export function drawSoup(progress: SoupData, rng: Rng): SoupData {
  const { ids, played } = soupRound(progress)
  // 切换难度后当前卡片为空，仍然要避开该难度上一轮的最后一题。
  const next = pickFrom(ids, played, played.at(-1) ?? null, rng)
  return {
    difficulty: progress.difficulty,
    currentId: next.text,
    seen: { ...progress.seen, [progress.difficulty]: next.seen },
  }
}
