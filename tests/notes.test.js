import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  addNote,
  togglePinNote,
  getNotesForEntity,
  deleteNote
} from '../assets/modules/notes.js';

describe('NovaCRM Notes Module', () => {
  it('adds, pins, filters, sorts, and deletes entity notes', () => {
    expect(moduleKey).toBe('notes');
    expect(moduleTitle).toBe('Notes');

    let notes = [];
    notes = addNote(notes, { entityType: 'contact', entityId: 1, author: 'Priya', body: 'Initial discovery call' });
    const firstId = notes[0].id;
    notes = addNote(notes, { entityType: 'contact', entityId: 1, author: 'Rahul', body: 'Sent pricing deck' });
    notes = addNote(notes, { entityType: 'deal', entityId: 11, author: 'Arjun', body: 'Legal review' });

    notes = togglePinNote(notes, firstId);
    const contactNotes = getNotesForEntity(notes, 'contact', 1);
    expect(contactNotes).toHaveLength(2);
    expect(contactNotes[0].id).toBe(firstId);
    expect(contactNotes[0].pinned).toBe(true);

    notes = deleteNote(notes, firstId);
    expect(getNotesForEntity(notes, 'contact', 1)).toHaveLength(1);
    expect(() => addNote(notes, { entityType: 'contact', entityId: 1, body: '   ' })).toThrow();
  });
});
