import json
import os
from unittest.mock import MagicMock, patch

# Dummy key so the module can import without a real Gemini key
os.environ.setdefault("GEMINI_API_KEY", "test-key")

import lambda_function

# Names the Gemini client might have in lambda_function.py.
# The first one that exists is mocked. Add yours here if it differs.
GEMINI_CLIENT_NAMES = (
    "gemini_client",
    "gemini",
    "genai_client",
    "client",
)


def print_result(name, response):
    print(f"\n{name}")
    print("Status:", response.get("statusCode"))
    print("Body:", response.get("body"))


def find_gemini_name():
    for name in GEMINI_CLIENT_NAMES:
        if hasattr(lambda_function, name):
            return name
    return None


def build_gemini_mock(ai_result):
    """Fake Gemini client that works with the google-genai SDK style:
    client.models.generate_content(...) -> response.text
    """
    ai_text = json.dumps(ai_result)

    response = MagicMock()
    response.text = ai_text

    # Also cover the raw candidates/parts response shape
    part = MagicMock()
    part.text = ai_text
    candidate = MagicMock()
    candidate.content.parts = [part]
    response.candidates = [candidate]

    gemini_mock = MagicMock()
    gemini_mock.models.generate_content.return_value = response
    return gemini_mock


def setup_mocks():
    mock_table = MagicMock()
    mock_table.items = []

    def save_item(Item):
        mock_table.items.append(Item)

    mock_table.put_item.side_effect = save_item

    mock_ai_result = {
        "plan": [
            "Switch off the geyser",
            "Use only necessary lights",
            "Keep the refrigerator closed"
        ],
        "phone_lasts_hours": 5,
        "tips": [
            "Enable battery saver",
            "Avoid unnecessary phone use"
        ]
    }

    gemini_name = find_gemini_name()
    if gemini_name is None:
        print(
            "Could not find the Gemini client in lambda_function.py.\n"
            f"Tried: {', '.join(GEMINI_CLIENT_NAMES)}.\n"
            "Add your client's variable name to GEMINI_CLIENT_NAMES."
        )
        return mock_table

    gemini_mock = build_gemini_mock(mock_ai_result)

    with patch.object(lambda_function, gemini_name, gemini_mock):
        with patch.object(lambda_function, "table", mock_table):
            run_tests(mock_table)

    return mock_table


def test_plan():
    event = {
        "action": "plan",
        "home_id": "demo",
        "cut_hours": 4,
        "phone_battery": 60,
        "appliances": ["Fan", "Laptop", "Router"]
    }

    return lambda_function.lambda_handler(event, None)


def test_meter():
    event = {
        "action": "meter",
        "previous_reading": 1200,
        "current_reading": 1290,
        "free_units": 125
    }

    return lambda_function.lambda_handler(event, None)


def test_meter_over_limit():
    event = {
        "action": "meter",
        "previous_reading": 1200,
        "current_reading": 1400,
        "free_units": 125
    }

    return lambda_function.lambda_handler(event, None)


def test_bad_input():
    event = {"action": "plan", "home_id": "demo"}

    return lambda_function.lambda_handler(event, None)


def test_unknown_action():
    event = {"action": "dance"}

    return lambda_function.lambda_handler(event, None)


def test_invalid_json_body():
    event = {
        "body": "{not valid json",
        "requestContext": {
            "http": {"method": "POST"}
        }
    }

    return lambda_function.lambda_handler(event, None)


def run_tests(mock_table):
    results = [
        ("plan", test_plan(), 200),
        ("meter", test_meter(), 200),
        ("meter_over", test_meter_over_limit(), 200),
        ("bad_input", test_bad_input(), 400),
        ("unknown_action", test_unknown_action(), 400),
        ("invalid_json", test_invalid_json_body(), 400),
    ]

    print("\n========== TEST SUMMARY ==========")

    all_ok = True

    for name, response, expected in results:
        actual = response.get("statusCode")
        passed = actual == expected
        all_ok = all_ok and passed

        print(
            f"[{'PASS' if passed else 'FAIL'}] "
            f"{name}: got {actual}, expected {expected}"
        )

    save_ok = len(mock_table.items) == 1
    all_ok = all_ok and save_ok

    print(
        f"[{'PASS' if save_ok else 'FAIL'}] "
        f"DynamoDB save count: {len(mock_table.items)}"
    )

    print("\nAll tests passed." if all_ok else "\nSome tests failed.")


def main():
    print("Bijli Gayi - Local Test Runner")
    print("Using mocked Gemini and DynamoDB.")
    setup_mocks()


if __name__ == "__main__":
    main()