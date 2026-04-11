# modules/notes/control.py

from datetime import date
from sqlalchemy.exc import IntegrityError
from extensions import db
from models import DailyNote

VALID_MOODS = ["great", "good", "okay", "bad"]


def save_note(user_id, data):
    """
    Save or update today's journal entry (upsert).
    Body: {
        work_done: str,
        challenges: str,
        new_learnings: str,
        mood: great | good | okay | bad
    }
    """
    mood = data.get("mood")
    if mood and mood not in VALID_MOODS:
        return None, {
            "error": f"mood must be one of: {', '.join(VALID_MOODS)}",
            "field": "mood", "code": 400,
        }

    # Upsert — one note per user per day
    note = DailyNote.query.filter_by(user_id=user_id, date=date.today()).first()

    if note:
        # Update existing
        if "work_done"     in data: note.work_done     = data["work_done"]
        if "challenges"    in data: note.challenges    = data["challenges"]
        if "new_learnings" in data: note.new_learnings = data["new_learnings"]
        if "mood"          in data: note.mood          = data["mood"]
    else:
        # Create new
        note = DailyNote(
            user_id       = user_id,
            date          = date.today(),
            work_done     = data.get("work_done"),
            challenges    = data.get("challenges"),
            new_learnings = data.get("new_learnings"),
            mood          = mood,
        )
        db.session.add(note)

    db.session.commit()

    return {"message": "Note saved", "note": _note_payload(note)}, None


def get_today_note(user_id):
    note = DailyNote.query.filter_by(user_id=user_id, date=date.today()).first()
    if not note:
        return {"date": date.today().isoformat(), "note": None}, None
    return {"date": date.today().isoformat(), "note": _note_payload(note)}, None


def get_note_history(user_id, page=1, per_page=20):
    pagination = DailyNote.query.filter_by(user_id=user_id)\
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
        "work_done":     note.work_done,
        "challenges":    note.challenges,
        "new_learnings": note.new_learnings,
        "mood":          note.mood,
    }
