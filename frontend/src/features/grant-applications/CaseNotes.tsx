import { formatDateTime } from './format.ts'
import type { NoteEntry } from './types.ts'

export function CaseNotes({ notes }: { notes: NoteEntry[] }) {
  return (
    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading">Notater</h2>
      {notes.length === 0 ? (
        <p>Ingen notater ennå.</p>
      ) : (
        <ol className="entries">
          {notes.map(({ id, text, createdAt }) => (
            <li key={id}>
              <p className="hint">
                <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>
              </p>
              <p className="free-text">{text}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
