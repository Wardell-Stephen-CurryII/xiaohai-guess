import puzzles from '../data/turtle-soup/puzzles.json'
import type { Rng } from '../game/wordDeck'
import type { SoupData } from '../platform/storage'
import type { Difficulty } from './difficulty'

export interface SoupPuzzle {
  id: string
  difficulty: Difficulty
  kind: '本格' | '变格'
  title: string
  surface: string
  answer: string
  sources: { label: string; url: string }[]
}

const bank = puzzles as SoupPuzzle[]

export function soupRound({ difficulty, currentId, seen }: SoupData) {
  const pool = bank.filter((puzzle) => puzzle.difficulty === difficulty)
  const ids = pool.map((puzzle) => puzzle.id)
  const active = new Set(ids)
  const played = seen[difficulty].filter((id) => active.has(id))
  const card = pool.find((puzzle) => puzzle.id === currentId)
  return { ids, played, card }
}

// 替换题用 ER、MR、HR 开头的新编号，避免继承下架题的已玩记录。
const isReplacement = (id: string) => id[1] === 'R'

export function drawSoup(progress: SoupData, rng: Rng): SoupData {
  const { ids, played } = soupRound(progress)
  const last = played.at(-1)
  const previous = played.at(-2)
  const seen = new Set(played)
  if (seen.size === ids.length) seen.clear()
  // 换轮或切换难度后也避开该难度刚抽过的题。
  let choices = ids.filter((id) => !seen.has(id) && (ids.length === 1 || id !== last))
  if (last && previous && isReplacement(last) === isReplacement(previous)) {
    const otherBatch = choices.filter((id) => isReplacement(id) !== isReplacement(last))
    if (otherBatch.length) choices = otherBatch
  }
  const currentId = choices[Math.floor(rng() * choices.length)]
  return {
    difficulty: progress.difficulty,
    currentId,
    seen: { ...progress.seen, [progress.difficulty]: [...seen, currentId] },
  }
}
