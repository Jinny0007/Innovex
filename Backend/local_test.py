
import json
from unittest.mock import MagicMock, patch

import lambda_function


def print_result(name, response):
    print(f"\n{name}")
    print("Status:", response.get("statusCode"))
    print("Body:", response.get("body"))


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

    mock_bedrock_response = {
        "output": {
            "message": {
                "content": [
                    {"text": json.dumps(mock_ai_result)}
                ]
            }
        }
    }

    bedrock_mock = MagicMock()
    bedrock_mock.converse.return_value = mock_bedrock_response

    with patch.object(lambda_function, "bedrock", bedrock_mock):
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
    print("Using mocked Bedrock and DynamoDB.")
    setup_mocks()


if __name__ == "__main__":
    main()
