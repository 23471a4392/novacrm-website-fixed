/** NovaCRM Threaded Entity Notes & Pinned Comments Module */

export const moduleKey = 'notes';
export const moduleTitle = 'Notes';

export function createNote({ entityType, entityId, author = 'Priya', body, pinned = false }) {
  if (!entityType || entityId == null || !String(body || '').trim()) {
    throw new Error('Note requires entityType, entityId, and non-empty body');
  }
  return {
    id: `NOTE-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    entityType: String(entityType),
    entityId: String(entityId),
    author: String(author),
    body: String(body).trim(),
    pinned: Boolean(pinned),
    createdAt: new Date().toISOString()
  };
}

export function addNote(list, input) {
  const note = createNote(input);
  return [note, ...(Array.isArray(list) ? list : [])];
}

export function togglePinNote(list, noteId) {
  return (Array.isArray(list) ? list : []).map(n => (n.id === noteId ? { ...n, pinned: !n.pinned } : n));
}

export function getNotesForEntity(list, entityType, entityId) {
  return (Array.isArray(list) ? list : [])
    .filter(n => n.entityType === String(entityType) && n.entityId === String(entityId))
    .slice()
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
}

export function deleteNote(list, noteId) {
  return (Array.isArray(list) ? list : []).filter(n => n.id !== noteId);
}
