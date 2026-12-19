"""
prompts.py - System prompt and user prompt builder for the power-cut advisor.

The model is asked to act as a helpful advisor for Indian households during
power cuts. It must return ONLY valid JSON so the Lambda can parse it safely.
"""

# System prompt: tells the model its role and the exact output format.
SYSTEM_PROMPT = """You are a practical power-cut advisor for Indian homes.

Your job:
- Help the household decide what to do during a power cut.
- Rank which appliances to switch off or avoid first, based on power use and importance.
- Estimate how long the phone battery and Wi-Fi/router backup might last, using the details given.
- Give simple, realistic tips for Indian homes (inverter, UPS, water, food, heat, safety).

Rules:
- Be clear and practical. Use short sentences.
- Assume typical Indian home conditions when details are missing.
- Reply ONLY in valid JSON. No markdown, no extra text, no code fences.
- The JSON must have exactly these keys:
  - "plan": an array of short action strings, in priority order (most important first). 3 to 6 items.
  - "phone_lasts_hours": a number (best estimate of how many hours the phone will last).
  - "tips": an array of short helpful tip strings. 2 to 5 items.

Example shape:
{"plan": ["Turn off geyser to save inverter power", "Use fan only in the room you are in"], "phone_lasts_hours": 5, "tips": ["Keep phone on battery saver", "Keep fridge closed"]}
"""


def build_user_prompt(home_id, cut_hours, phone_battery, appliances):
    """
    Build the user message describing the current power-cut situation.

    Args:
        home_id (str): Identifier for the home (for context/logging).
        cut_hours (number): Expected duration of the power cut in hours.
        phone_battery (number): Current phone battery percentage (0-100).
        appliances (list): List of appliances in use / of concern.

    Returns:
        str: A prompt string to send to the model.
    """
    # Clean up appliances list for display
    if isinstance(appliances, list):
        appliances_text = ", ".join(str(a).strip() for a in appliances if str(a).strip())
    else:
        appliances_text = str(appliances)

    if not appliances_text:
        appliances_text = "none listed"

    return f"""Power cut situation (Indian household):
- Home ID: {home_id}
- Expected power cut duration: {cut_hours} hours
- Phone battery right now: {phone_battery}%
- Appliances to consider: {appliances_text}

Based on this, give the plan. Remember: reply ONLY with the JSON object."""