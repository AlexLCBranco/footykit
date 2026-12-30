// FK-154 (calendarkit CK-134): Options → "Export notes" / "Import notes": the Slate's notes and marks as a file, to keep or
// to move to another computer. The file has calendarkit's shape ({ format, exported, notes }, src/slate/notes.ts), so one
// tool reads both; `format` says which app's notes they are.

import { useRef, useState } from 'react';
import { countText } from '../data/notesList';
import { exportFile, isDayId, parseExport, type NotesMap, type NotesStore } from '../slate/notes';
import { NoteMarksSwitch } from './NoteMark';
import { download, pictureDay } from './share';

const held = (notes: NotesMap) => { const ids = Object.keys(notes), days = ids.filter(isDayId).length; return `the notes of ${countText(ids.length - days, days)}`; };

export function NotesBackup({ store }: { store: NotesStore }) {
  const [said, setSaid] = useState<{ text: string; bad?: boolean }>();
  const file = useRef<HTMLInputElement>(null);
  const save = () => {
    store.flush();
    const all = store.all();
    if (!Object.keys(all).length) return setSaid({ text: 'You have no notes yet, so there is nothing to save.' });
    download(new Blob([exportFile(all)], { type: 'application/json' }), `footykit-notes-${pictureDay()}.json`);
    setSaid({ text: `Saved ${held(all)} in a file.` });
  };
  const load = async (f: File) => {
    try {
      const theirs = parseExport(await f.text());
      store.importNotes(theirs);
      setSaid({ text: `Added ${held(theirs)}.` });
    } catch {
      setSaid({ text: 'This is not a file of FootyKit notes. Nothing was changed.', bad: true });
    }
  };
  return (
    <div className="fk-notes-backup" data-testid="notes-backup">
      <span className="fk-pop-head">Notes</span>
      <NoteMarksSwitch />
      <span className="fk-notes-backup-row">
        <button type="button" className="fk-btn" data-testid="notes-export" title="Save all your Slate notes in a file" onClick={save}>Export notes</button>
        <button type="button" className="fk-btn" data-testid="notes-import" title="Add the notes from a file you saved before" onClick={() => file.current?.click()}>Import notes</button>
        <input ref={file} type="file" accept="application/json,.json" hidden data-testid="notes-file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void load(f); }} />
      </span>
      <span className="fk-muted">Export saves all your notes in a file. Import adds a file’s notes to the ones here. If a match or a day has a note in both, the file’s note stays.</span>
      <span className={said?.bad ? 'fk-notes-bad' : undefined} role="status" data-testid="notes-message">{said?.text}</span>
    </div>
  );
}
