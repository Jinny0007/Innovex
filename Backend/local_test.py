response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 1: Power-cut plan (action=plan)", response)
    return response


def test_meter():
    """Test the meter check endpoint."""
    event = {
        "action": "meter",
        "previous_reading": 1200,
        "current_reading": 1290,
        "free_units": 125,
    }
    response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 2: Meter check (action=meter)", response)
    return response


def test_meter_over_limit():
    """Test meter when usage exceeds free units."""
    event = {
        "action": "meter",
        "previous_reading": 1200,
        "current_reading": 1400,
        "free_units": 125,
    }
    response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 3: Meter check (over limit)", response)
    return response


def test_bad_input():
    """Test that bad input returns a clear 400 error."""
    event = {"action": "plan", "home_id": "demo"}  # missing fields
    response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 4: Bad input (missing fields)", response)
    return response


def test_unknown_action():
    """Test unknown action returns 400."""
    event = {"action": "dance"}
    response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 5: Unknown action", response)
    return response


def test_invalid_json_body():
    """Test Function-URL style event with invalid JSON body."""
    event = {"body": "{not valid json", "requestContext": {"http": {"method": "POST"}}}
    response = lambda_function.lambda_handler(event, context=None)
    print_result("TEST 6: Invalid JSON body", response)
    return response


def main():
    print("Bijli Gayi - Local Test Runner")
    print("No AWS credentials needed (Bedrock + DynamoDB are mocked).\n")

    mock_table = setup_mocks()

    results = []
    results.append(("plan", test_plan()))
    results.append(("meter", test_meter()))
    results.append(("meter_over", test_meter_over_limit()))
    results.append(("bad_input", test_bad_input()))
    results.append(("unknown_action", test_unknown_action()))
    results.append(("invalid_json", test_invalid_json_body()))

    # Simple pass/fail summary
    print(f"\n{'=' * 60}")
    print("SUMMARY")
    print(f"{'=' * 60}")
    expected = {
        "plan": 200,
        "meter": 200,
        "meter_over": 200,
        "bad_input": 400,
        "unknown_action": 400,
        "invalid_json": 400,
    }
    all_ok = True
    for name, resp in results:
        got = resp.get("statusCode")
        want = expected[name]
        ok = got == want
        all_ok = all_ok and ok
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] {name}: got {got}, expected {want}")

    # Extra check: DynamoDB mock was called once (for the plan test)
    save_ok = len(mock_table.items) == 1
    all_ok = all_ok and save_ok
    print(f"  [{'PASS' if save_ok else 'FAIL'}] DynamoDB save called once: {len(mock_table.items)}")

    print()
    if all_ok:
        print("All tests passed.")
        return 0
    else:
        print("Some tests FAILED.")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())