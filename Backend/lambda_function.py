
import os
import json
import base64
import traceback
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from botocore.exceptions import ClientError

from prompts import SYSTEM_PROMPT, build_user_prompt
from meter import check_meter


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

MODEL_ID = os.environ.get(
    "MODEL_ID",
    "amazon.nova-lite-v1:0"
)

TABLE_NAME = os.environ.get("TABLE_NAME", "")

bedrock = boto3.client("bedrock-runtime")

dynamodb = boto3.resource("dynamodb")

table = dynamodb.Table(TABLE_NAME) if TABLE_NAME else None


CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Accept",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
}


# --------------------------------------------------
# HTTP RESPONSE
# --------------------------------------------------

def _response(status_code, data):
    return {
        "statusCode": status_code,
        "headers": CORS_HEADERS,
        "body": json.dumps(data, default=str),
    }


# --------------------------------------------------
# REQUEST BODY
# --------------------------------------------------

def _parse_body(event):

    if not isinstance(event, dict):
        return None

    body = event.get("body")

    if body is None:
        return event

    if isinstance(body, dict):
        return body

    if not isinstance(body, str):
        return "__INVALID_JSON__"

    if event.get("isBase64Encoded"):
        try:
            body = base64.b64decode(body).decode("utf-8")
        except Exception:
            return "__INVALID_JSON__"

    try:
        return json.loads(body)
    except (json.JSONDecodeError, TypeError):
        return "__INVALID_JSON__"


# --------------------------------------------------
# INPUT VALIDATION
# --------------------------------------------------

def _get_float(value, field, min_value=None, max_value=None):

    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"'{field}' must be a number.")

    if not __import__("math").isfinite(number):
        raise ValueError(f"'{field}' must be a finite number.")

    if min_value is not None and number < min_value:
        raise ValueError(f"'{field}' must be at least {min_value}.")

    if max_value is not None and number > max_value:
        raise ValueError(f"'{field}' must not exceed {max_value}.")

    return number


# --------------------------------------------------
# BEDROCK AI
# --------------------------------------------------

def _call_bedrock_for_plan(
    home_id,
    cut_hours,
    phone_battery,
    appliances
):

    user_prompt = build_user_prompt(
        home_id,
        cut_hours,
        phone_battery,
        appliances
    )

    response = bedrock.converse(
        modelId=MODEL_ID,
        system=[
            {"text": SYSTEM_PROMPT}
        ],
        messages=[
            {
                "role": "user",
                "content": [
                    {"text": user_prompt}
                ],
            }
        ],
        inferenceConfig={
            "temperature": 0.2,
            "maxTokens": 1000,
        },
    )

    model_text = response["output"]["message"]["content"][0]["text"]

    # Remove accidental markdown fences if returned by model.
    model_text = model_text.strip()

    if model_text.startswith("```"):
        model_text = model_text.replace("```json", "", 1)
        model_text = model_text.replace("```", "").strip()

    result = json.loads(model_text)

    if not isinstance(result, dict):
        raise ValueError("AI returned an invalid JSON object.")

    return result


# --------------------------------------------------
# NORMALIZE AI OUTPUT FOR FRONTEND
# --------------------------------------------------

def _build_frontend_plan(ai_result, phone_battery):

    plan = ai_result.get("plan", [])

    tips = ai_result.get("tips", [])

    if not isinstance(plan, list):
        plan = []

    if not isinstance(tips, list):
        tips = []

    actions = []

    for index, item in enumerate(plan):

        if isinstance(item, dict):
            title = str(item.get("title", "Suggested action"))
            reason = str(item.get("reason", ""))
        else:
            title = str(item)
            reason = ""

        actions.append({
            "rank": index + 1,
            "title": title,
            "reason": reason or "Helps conserve available backup power.",
            "impact": "Helps reduce unnecessary electricity use.",
        })

    phone_hours = ai_result.get("phone_lasts_hours")

    try:
        phone_hours = float(phone_hours)
        if phone_hours < 0:
            phone_hours = None
    except (TypeError, ValueError):
        phone_hours = None

    # Do not invent a Wi-Fi backup duration.
    # It cannot be calculated from the supplied input alone.
    explanation = " ".join(str(tip) for tip in tips)

    return {
        "actions": actions,
        "estimates": {
            "phoneHoursMin": phone_hours,
            "phoneHoursMax": phone_hours,
            "wifiHoursMin": None,
            "wifiHoursMax": None,
        },
        "explanation": explanation or
            "Follow the recommended actions to conserve backup power.",
    }


# --------------------------------------------------
# SAVE PLAN TO DYNAMODB
# --------------------------------------------------

def _save_plan_to_dynamodb(home_id, request_data, plan_result):

    if table is None:
        print("DynamoDB table not configured; skipping save.")
        return

    item = {
        "home_id": home_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "request": request_data,
        "plan": plan_result,
    }

    table.put_item(Item=item)


# --------------------------------------------------
# PLAN ACTION
# --------------------------------------------------

def handle_plan(body):

    required = [
        "home_id",
        "cut_hours",
        "phone_battery",
        "appliances",
    ]

    for field in required:
        if field not in body:
            return _response(400, {
                "error": f"Missing required field: '{field}'."
            })

    home_id = str(body["home_id"]).strip()

    if not home_id:
        return _response(400, {
            "error": "'home_id' must be a non-empty string."
        })

    try:
        cut_hours = _get_float(
            body["cut_hours"],
            "cut_hours",
            0,
            72
        )

        phone_battery = _get_float(
            body["phone_battery"],
            "phone_battery",
            0,
            100
        )

    except ValueError as exc:
        return _response(400, {"error": str(exc)})

    appliances = body["appliances"]

    if not isinstance(appliances, list):
        return _response(400, {
            "error": "'appliances' must be a list."
        })

    appliances = [
        str(a).strip()
        for a in appliances
        if str(a).strip()
    ]

    try:
        ai_result = _call_bedrock_for_plan(
            home_id,
            cut_hours,
            phone_battery,
            appliances
        )

        plan_result = _build_frontend_plan(
            ai_result,
            phone_battery
        )

    except Exception as exc:
        print("Bedrock plan generation failed:", str(exc))
        print(traceback.format_exc())

        return _response(502, {
            "error": "Could not generate a power-cut plan.",
            "details": str(exc),
        })

    request_data = {
        "home_id": home_id,
        "cut_hours": cut_hours,
        "phone_battery": phone_battery,
        "appliances": appliances,
    }

    try:
        _save_plan_to_dynamodb(
            home_id,
            request_data,
            plan_result
        )

    except Exception as exc:
        print("DynamoDB save warning:", str(exc))

    return _response(200, plan_result)


# --------------------------------------------------
# METER ACTION
# --------------------------------------------------

def handle_meter(body):

    required = [
        "previous_reading",
        "current_reading",
        "free_units",
    ]

    for field in required:

        if field not in body:
            return _response(400, {
                "error": f"Missing required field: '{field}'."
            })

    try:

        result = check_meter(
            previous_reading=body["previous_reading"],
            current_reading=body["current_reading"],
            free_units=body["free_units"],
        )

    except ValueError as exc:

        return _response(400, {
            "error": str(exc)
        })

    return _response(200, result)


# --------------------------------------------------
# MAIN LAMBDA HANDLER
# --------------------------------------------------

def lambda_handler(event, context):

    if not isinstance(event, dict):
        return _response(400, {
            "error": "Invalid request."
        })

    http_method = (
        event.get("requestContext", {})
        .get("http", {})
        .get("method", "")
        or event.get("httpMethod", "")
    ).upper()

    if http_method == "OPTIONS":
        return {
            "statusCode": 200,
            "headers": CORS_HEADERS,
            "body": "",
        }

    body = _parse_body(event)

    if body == "__INVALID_JSON__":
        return _response(400, {
            "error": "Invalid JSON in request body."
        })

    if not isinstance(body, dict) or not body:

        return _response(400, {
            "error": "Request body must be a JSON object with an action field.",
            "example_plan": {
                "action": "plan",
                "home_id": "demo",
                "cut_hours": 4,
                "phone_battery": 60,
                "appliances": ["Fan", "Laptop", "Router"],
            },
            "example_meter": {
                "action": "meter",
                "previous_reading": 1200,
                "current_reading": 1290,
                "free_units": 125,
            },
        })

    action = str(body.get("action", "")).strip().lower()

    if action == "plan":
        return handle_plan(body)

    elif action == "meter":
        return handle_meter(body)

    return _response(400, {
        "error": "Unknown or missing action. Use plan or meter.",
        "allowed_actions": ["plan", "meter"],
    })
