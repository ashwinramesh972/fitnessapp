# modules/notes/control.py

from datetime import date, datetime
from extensions import db
from helpers.time_helper import local_today, local_now
from models import DailyNote

VALID_MOODS        = ["great", "good", "okay", "bad"]
VALID_JOURNAL_TYPES = ["workout", "food", "personal", "mood", "custom"]


def save_mood(user_id, data):
    """
    Phase 2: Save daily mood check-in (separate from journal entries).
    One mood per day — upsert.
    Body: { mood: great | good | okay | bad }
    """
    mood = data.get("mood")
    if not mood or mood not in VALID_MOODS:
        return None, {
            "error": f"mood must be one of: {', '.join(VALID_MOODS)}",
            "field": "mood", "code": 400,
        }

    note = DailyNote.query.filter_by(
        user_id=user_id,
        date=local_today(),
        journal_type="mood",
    ).first()

    if note:
        note.mood = mood
    else:
        note = DailyNote(
            user_id      = user_id,
            date         = local_today(),
            journal_type = "mood",
            mood         = mood,
            logged_at    = local_now().time(),
        )
        db.session.add(note)

    db.session.commit()
    return {"message": "Mood saved", "mood": mood}, None


def get_today_mood(user_id):
    """Get today's mood check-in."""
    note = DailyNote.query.filter_by(
        user_id=user_id,
        date=local_today(),
        journal_type="mood",
    ).first()
    return {
        "date": local_today().isoformat(),
        "mood": note.mood if note else None,
    }, None


def add_journal_entry(user_id, data):
    """
    Phase 2: Add a new journal entry (any type, multiple per day).
    Body: {
        journal_type: workout | food | personal | custom,
        custom_label: str (required if journal_type == 'custom'),
        title: str (optional),
        content: str,
        linked_workout_log_id: int (optional, for workout journals)
    }
    """
    journal_type  = data.get("journal_type", "personal").strip().lower()
    custom_label  = data.get("custom_label", "").strip() if data.get("custom_label") else None
    title         = data.get("title", "").strip() if data.get("title") else None
    content       = data.get("content", "").strip()
    linked_workout = data.get("linked_workout_log_id")

    if journal_type not in VALID_JOURNAL_TYPES:
        return None, {
            "error": f"journal_type must be one of: {', '.join(VALID_JOURNAL_TYPES)}",
            "field": "journal_type", "code": 400,
        }
    if journal_type == "custom" and not custom_label:
        return None, {"error": "custom_label is required for custom journal type", "field": "custom_label", "code": 400}
    if journal_type == "mood":
        return None, {"error": "Use POST /notes/mood to save mood check-ins", "field": "journal_type", "code": 400}
    if not content and not title:
        return None, {"error": "Content or title is required", "field": "content", "code": 400}

    note = DailyNote(
        user_id               = user_id,
        date                  = local_today(),
        journal_type          = journal_type,
        custom_label          = custom_label,
        title                 = title,
        content               = content,
        logged_at             = local_now().time(),
        linked_workout_log_id = linked_workout,
    )
    db.session.add(note)
    db.session.commit()

    return {"message": "Journal entry saved", "note": _note_payload(note)}, None


def update_journal_entry(user_id, note_id, data):
    """Update an existing journal entry."""
    note = DailyNote.query.get(note_id)
    if not note:
        return None, {"error": "Journal entry not found", "field": "note_id", "code": 404}
    if note.user_id != user_id:
        return None, {"error": "Not authorised", "field": "note_id", "code": 403}
    if note.journal_type == "mood":
        return None, {"error": "Use PATCH /notes/mood to update mood", "field": "note_id", "code": 400}

    if "title"   in data: note.title   = data["title"]
    if "content" in data: note.content = data["content"]

    db.session.commit()
    return {"message": "Journal entry updated", "note": _note_payload(note)}, None


def delete_journal_entry(user_id, note_id):
    """Delete a journal entry."""
    note = DailyNote.query.get(note_id)
    if not note:
        return None, {"error": "Journal entry not found", "field": "note_id", "code": 404}
    if note.user_id != user_id:
        return None, {"error": "Not authorised", "field": "note_id", "code": 403}

    db.session.delete(note)
    db.session.commit()
    return {"message": "Journal entry deleted"}, None


def get_today_entries(user_id):
    """Get all journal entries for today (excludes mood — use /mood endpoint)."""
    notes = DailyNote.query.filter(
        DailyNote.user_id == user_id,
        DailyNote.date    == local_today(),
        DailyNote.journal_type != "mood",
    ).order_by(DailyNote.logged_at).all()

    mood_entry = DailyNote.query.filter_by(
        user_id=user_id, date=local_today(), journal_type="mood"
    ).first()

    return {
        "date":    local_today().isoformat(),
        "mood":    mood_entry.mood if mood_entry else None,
        "entries": [_note_payload(n) for n in notes],
    }, None


def get_journal_history(user_id, page=1, per_page=20, journal_type=None):
    """
    Get paginated journal history.
    Optionally filter by journal_type.
    """
    query = DailyNote.query.filter(
        DailyNote.user_id == user_id,
        DailyNote.journal_type != "mood",   # mood has own endpoint
    )

    if journal_type and journal_type in VALID_JOURNAL_TYPES:
        query = query.filter(DailyNote.journal_type == journal_type)

    pagination = query.order_by(
        DailyNote.date.desc(), DailyNote.logged_at.desc()
    ).paginate(page=page, per_page=per_page, error_out=False)

    return {
        "notes":    [_note_payload(n) for n in pagination.items],
        "total":    pagination.total,
        "page":     page,
        "pages":    pagination.pages,
        "per_page": per_page,
    }, None


# ── Legacy endpoints (Phase 1 compat) ────────────────────────────────────────

def save_note(user_id, data):
    """
    Legacy: Save or update today's work journal entry (upsert).
    Maps old work_done / challenges / new_learnings into Phase 2 structure.
    """
    mood = data.get("mood")
    if mood and mood not in VALID_MOODS:
        return None, {
            "error": f"mood must be one of: {', '.join(VALID_MOODS)}",
            "field": "mood", "code": 400,
        }

    # Save mood separately
    if mood:
        save_mood(user_id, {"mood": mood})

    # Build content from legacy fields
    parts = []
    if data.get("work_done"):     parts.append(f"**Work Done**\n{data['work_done']}")
    if data.get("challenges"):    parts.append(f"**Challenges**\n{data['challenges']}")
    if data.get("new_learnings"): parts.append(f"**New Learnings**\n{data['new_learnings']}")
    content = "\n\n".join(parts) if parts else ""

    # Upsert today's personal journal
    note = DailyNote.query.filter_by(
        user_id=user_id, date=local_today(), journal_type="personal"
    ).first()

    if note:
        note.content      = content
        note.work_done    = data.get("work_done")
        note.challenges   = data.get("challenges")
        note.new_learnings= data.get("new_learnings")
        note.mood         = mood
    else:
        note = DailyNote(
            user_id       = user_id,
            date          = local_today(),
            journal_type  = "personal",
            content       = content,
            work_done     = data.get("work_done"),
            challenges    = data.get("challenges"),
            new_learnings = data.get("new_learnings"),
            mood          = mood,
            logged_at     = local_now().time(),
        )
        db.session.add(note)

    db.session.commit()
    return {"message": "Note saved", "note": _note_payload(note)}, None


def get_today_note(user_id):
    """Legacy: Get today's personal journal entry."""
    note = DailyNote.query.filter_by(
        user_id=user_id, date=local_today(), journal_type="personal"
    ).first()
    return {"date": local_today().isoformat(), "note": _note_payload(note) if note else None}, None


def get_note_history(user_id, page=1, per_page=20):
    """Legacy: Paginated history of all notes."""
    pagination = DailyNote.query.filter_by(user_id=user_id)\
                                .filter(DailyNote.journal_type != "mood")\
                                .order_by(DailyNote.date.desc())\
                                .paginate(page=page, per_page=per_page, error_out=False)
    return {
        "notes":    [_note_payload(n) for n in pagination.items],
        "total":    pagination.total,
        "page":     page,
        "pages":    pagination.pages,
        "per_page": per_page,
    }, None


# ── Private helpers ───────────────────────────────────────────────────────────

def _note_payload(note):
    return {
        "id":            note.id,
        "date":          note.date.isoformat(),
        "journal_type":  note.journal_type,
        "custom_label":  note.custom_label,
        "title":         note.title,
        "content":       note.content,
        # Legacy fields
        "work_done":     note.work_done,
        "challenges":    note.challenges,
        "new_learnings": note.new_learnings,
        "mood":          note.mood,
        "logged_at":     note.logged_at.strftime("%H:%M") if note.logged_at else None,
        "linked_workout_log_id": note.linked_workout_log_id,
    }