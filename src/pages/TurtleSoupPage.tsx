import { useLayoutEffect, useState } from 'react'
import { DIFFICULTY_LABEL, type Difficulty } from '../minigames/difficulty'
import { drawSoup, soupRound, type SoupPuzzle } from '../minigames/soupDeck'
import type { SoupData } from '../platform/storage'
import './turtleSoup.css'

const difficulties: Difficulty[] = ['easy', 'medium', 'hard']

interface SoupProps {
  progress: SoupData
  onChange: (progress: SoupData) => void
  answerRoute: boolean
  onReveal: () => void
  onBack: () => void
}

function SoupAnswerPage({ card, onNext }: { card: SoupPuzzle; onNext: () => void }) {
  const returnToSurface = () => window.history.back()

  return (
    <main className="soup soup-answer">
      <header className="soup-top">
        <button className="text-link" onClick={returnToSurface}>‹ 返回汤面</button>
        <h1>海龟汤</h1>
      </header>
      <section className="soup-stage">
        <article className="soup-card">
          <div className="soup-card-head">
            <span>汤底</span>
            <span className="soup-tag">{DIFFICULTY_LABEL[card.difficulty]} · {card.kind}</span>
          </div>
          <div className="soup-story">
            <h2>{card.title}</h2>
            <p>{card.answer}</p>
            {card.sources && (
              <details className="soup-sources">
                <summary>题目出处</summary>
                本题据公开题库转述。
                {card.sources.map(({ label, url }) => (
                  <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>
                ))}
              </details>
            )}
          </div>
        </article>
      </section>
      <footer className="soup-actions">
        <button className="btn btn-primary" onClick={returnToSurface}>返回汤面</button>
        <button className="btn" onClick={onNext}>下一题</button>
      </footer>
    </main>
  )
}

export default function TurtleSoupPage({ progress, onChange, answerRoute, onReveal, onBack }: SoupProps) {
  const { difficulty } = progress
  const { card, played, ids } = soupRound(progress)
  // 只有主持人本次主动查看的题能展示汤底。刷新、前进或直接打开链接时回到汤面。
  const [revealedId, setRevealedId] = useState<string | null>(null)
  if (!answerRoute && revealedId !== null) setRevealedId(null)

  useLayoutEffect(() => {
    if (answerRoute && !revealedId) window.location.replace('#soup')
    window.scrollTo(0, 0)
  }, [answerRoute, revealedId, difficulty, card?.id])

  const draw = () => {
    onChange(drawSoup(progress, Math.random))
    if (answerRoute) window.history.back()
  }

  if (answerRoute && card && card.id === revealedId) {
    return <SoupAnswerPage card={card} onNext={draw} />
  }

  return (
    <main className="soup">
      <header className="soup-top">
        <button className="text-link" onClick={onBack}>‹ 返回</button>
        <h1>海龟汤</h1>
      </header>
      <div className="soup-levels" role="group" aria-label="难度">
        {difficulties.map((level) => (
          <button
            key={level}
            aria-pressed={level === difficulty}
            onClick={() => {
              if (level !== difficulty) onChange({ ...progress, difficulty: level, currentId: null })
            }}
          >
            {DIFFICULTY_LABEL[level]}
          </button>
        ))}
      </div>
      <section className="soup-stage" aria-live="polite">
        <article key={card?.id} className={card ? 'soup-card soup-drawn' : 'soup-card'}>
          {card ? (
            <>
              <div className="soup-card-head">
                <span>汤面</span>
                <span className="soup-tag">{card.kind}</span>
              </div>
              <div className="soup-story">
                <h2>{card.title}</h2>
                <p>{card.surface}</p>
              </div>
            </>
          ) : (
            <div className="soup-intro">
              <span className="soup-turtle" aria-hidden>🐢</span>
              <h2>猜猜发生了什么？</h2>
              <p>主持人读出汤面，私下查看汤底。<br />大家轮流提问，还原故事。</p>
              <p>主持人只能回答<br />「是」「否」「无关」</p>
            </div>
          )}
        </article>
        <p className="soup-count">本轮已抽 {played.length} / {ids.length}</p>
      </section>
      <footer className="soup-actions">
        {card ? (
          <>
            <button className="btn" onClick={draw}>换一题</button>
            <button className="btn btn-primary" onClick={() => {
              setRevealedId(card.id)
              onReveal()
            }}>查看汤底</button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={draw}>↻ 抽一题</button>
        )}
      </footer>
    </main>
  )
}
