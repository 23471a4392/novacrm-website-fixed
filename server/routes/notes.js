/** NovaCRM Entity Notes & Pinned Comments REST Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { sanitizeRecord } from '../../assets/utils/security.js';
import { addNote, togglePinNote, getNotesForEntity, deleteNote } from '../../assets/modules/notes.js';

export function registerNoteRoutes(router) {
  router.get('/api/notes', ({ db, role = 'Admin', query }) => {
    assertAllowed(role, 'notes', 'read');
    const state = db.readAll();
    const items = query.entityType && query.entityId
      ? getNotesForEntity(state.notes, query.entityType, query.entityId)
      : (state.notes || []);
    return { status: 200, data: { items, total: items.length } };
  });

  router.post('/api/notes', ({ db, role = 'Admin', actor, body }) => {
    assertAllowed(role, 'notes', 'create');
    const clean = sanitizeRecord(body);
    const state = db.readAll();
    try {
      const nextNotes = addNote(state.notes, {
        entityType: clean.entityType,
        entityId: clean.entityId,
        author: clean.author || actor || role,
        body: clean.body,
        pinned: Boolean(clean.pinned)
      });
      db.writeAll({ ...state, notes: nextNotes });
      return { status: 201, data: nextNotes[0] };
    } catch (err) {
      return { status: 422, data: { error: err.message } };
    }
  });

  router.post('/api/notes/:id/pin', ({ db, role = 'Admin', params }) => {
    assertAllowed(role, 'notes', 'update');
    const state = db.readAll();
    const target = (state.notes || []).find(n => String(n.id) === String(params.id));
    if (!target) return { status: 404, data: { error: 'Note not found' } };
    const nextNotes = togglePinNote(state.notes, target.id);
    db.writeAll({ ...state, notes: nextNotes });
    const updated = nextNotes.find(n => String(n.id) === String(target.id));
    return { status: 200, data: updated };
  });

  router.delete('/api/notes/:id', ({ db, role = 'Admin', params }) => {
    assertAllowed(role, 'notes', 'delete');
    const state = db.readAll();
    const target = (state.notes || []).find(n => String(n.id) === String(params.id));
    if (!target) return { status: 404, data: { error: 'Note not found' } };
    const nextNotes = deleteNote(state.notes, target.id);
    db.writeAll({ ...state, notes: nextNotes });
    return { status: 200, data: { deleted: true, id: target.id } };
  });
}
