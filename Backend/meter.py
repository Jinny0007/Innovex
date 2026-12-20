"""
meter.py - Plain Python logic for meter reading checks.

No AI needed here: just simple arithmetic to tell the user how many units
they have used, how many free units are left, and whether they are over
the limit.
"""


def check_meter(previous_reading, current_reading, free_units=0):
    """
    Calculate meter usage based on two readings.

    Args:
        previous_reading (int|float): The previous meter reading.
        current_reading (int|float): The current meter reading.
        free_units (int|float): Number of free units allowed (default 0).

    Returns:
        dict with:
            - units_used: how many units were consumed
            - free_units_left: free units remaining (0 if over)
            - over_limit: True if usage exceeded free units
            - message: a friendly explanation

    Raises:
        ValueError: if readings are invalid (negative or current < previous).
    """
    # Convert to numbers (ints/floats) and validate
    try:
        previous = float(previous_reading)
        current = float(current_reading)
        free = float(free_units)
    except (TypeError, ValueError) as exc:
        raise ValueError("Readings and free_units must be numbers.") from exc

    if previous < 0 or current < 0 or free < 0:
        raise ValueError("Readings and free_units cannot be negative.")

    if current < previous:
        raise ValueError("Current reading cannot be less than previous reading.")

    units_used = current - previous
    free_units_left = free - units_used

    if free_units_left >= 0:
        over_limit = False
        # Round nicely for display (show int when whole number)
        free_left_display = int(free_units_left) if free_units_left.is_integer() else round(free_units_left, 2)
        message = (
            f"You used { _fmt_num(units_used) } units. "
            f"You still have { _fmt_num(free_units_left) } free units left. "
            f"You are within your free limit."
        )
    else:
        over_limit = True
        over_by = abs(free_units_left)
        free_units_left = 0
        message = (
            f"You used { _fmt_num(units_used) } units. "
            f"You have used up all your free units and are over by { _fmt_num(over_by) } units. "
            f"Try to reduce usage to avoid extra charges."
        )

    return {
        "units_used": _fmt_num(units_used),
        "free_units_left": _fmt_num(free_units_left),
        "over_limit": over_limit,
        "message": message,
    }


def _fmt_num(value):
    """Format a number as int when it's a whole number, else as a float."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value
