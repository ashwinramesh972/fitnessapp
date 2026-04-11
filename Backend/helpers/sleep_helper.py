# helpers/sleep_helper.py
from datetime import datetime

def calculate_sleep_hours(sleep_from, sleep_to):
    if not sleep_from or not sleep_to:
        return None
    fmt = "%H:%M"
    t1 = datetime.strptime(sleep_from, fmt)
    t2 = datetime.strptime(sleep_to, fmt)
    diff = (t2 - t1).seconds / 3600
    if diff < 0:
        diff += 24
    return round(diff, 1)
