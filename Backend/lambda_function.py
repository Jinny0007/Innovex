import os
import json
import base64
import traceback
from datetime import datetime, timezone
from decimal import Decimal

import boto3
from google import genai
from google.genai import types

from botocore.exceptions import ClientError
from prompts import SYSTEM_PROMPT, build_user_prompt
from meter import check_meter


# GEMINI CONFIGURATION
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

GEMINI_MODEL = os.environ.get(
    "GEMINI_MODEL",
    "gemini-2.5-flash"
)

client = genai.Client(api_key=GEMINI_API_KEY)


# DYNAMODB CONFIGURATION
TABLE_NAME = os.environ.get("TABLE_NAME", "")

dynamodb = boto3.resource("dynamodb")

table = dynamodb.Table(TABLE_NAME) if TABLE_NAME else None
CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
}


def _get_float(value, name, min_value=None, max_value=None):
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} must be a number.")

    if min_value is not None and number < min_value:
        raise ValueError(f"{name} must be at least {min_value}.")
    if max_value is not None and number > max_value:
        raise ValueError(f"{name} must be at most {max_value}.")

    return number
def _parse_body(event):
    """Get the JSON body from an API Gateway/Function URL event or a direct test event."""
    body = event.get("body", event)

    if isinstance(body, str):
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body).decode("utf-8")
        body = json.loads(body) if body.strip() else {}

    return body if isinstance(body, dict) else {}
def _json_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError(f"Not JSON serializable:{type(obj)}")  
def _response(status_code, payload):
        return {
            "statusCode": status_code,
            "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "OPTIONS,POST",
        },
        "body": json.dumps(payload, default=_json_default),
    }


def _json_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError(f"Not JSON serializable: {type(obj)}")


def _call_gemini_for_plan(home_id, cut_hours, phone_battery, appliances):
    """Ask Gemini for a power-cut plan and return it as a dict."""
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not set.")

    user_prompt = build_user_prompt(home_id, cut_hours, phone_battery, appliances)

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            temperature=0.3,
        ),
    )

    text = (response.text or "").strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.lower().startswith("json"):
            text = text[4:]
        text = text.strip()

    result = json.loads(text)
    if not isinstance(result, dict):
        raise ValueError("Gemini did not return a JSON object.")
    return result


def _build_frontend_plan(ai_result, phone_battery):
    """Convert Gemini's {plan, phone_lasts_hours, tips} into the shape the frontend expects."""
    # If the model already returned the frontend shape, pass it through
    if isinstance(ai_result.get("actions"), list) and ai_result["actions"]:
        return ai_result

    steps = ai_result.get("plan") or []
    if not isinstance(steps, list):
        steps = [str(steps)]
    tips = ai_result.get("tips") or []
    if not isinstance(tips, list):
        tips = [str(tips)]

    actions = []
    for i, step in enumerate(steps[:6]):
        title = str(step).strip()
        if not title:
            continue
        impact = "High" if i < 2 else ("Medium" if i < 4 else "Low")
        actions.append({
            "rank": len(actions) + 1,
            "title": title,
            "reason": "",
            "impact": impact,
        })

    try:
        hours = float(ai_result.get("phone_lasts_hours", 0))
    except (TypeError, ValueError):
        hours = 0.0
    hours = max(hours, 0.0)

    explanation = " ".join(str(t).strip() for t in tips if str(t).strip())

    return {
        "actions": actions,
        "estimates": {
            "phoneHoursMin": round(hours * 0.8, 1),
            "phoneHoursMax": round(hours * 1.2, 1),
            "wifiHoursMin": 0,
            "wifiHoursMax": 1,
        },
        "explanation": explanation,
    }

def _save_plan_to_dynamodb(home_id, request_data, plan_result):
    """Best-effort save. Does nothing if TABLE_NAME is not set."""
    if table is None:
        return

    item = {
        "home_id": home_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "request": request_data,
        "plan": plan_result,
    }
    # DynamoDB needs Decimal instead of float
    item = json.loads(json.dumps(item), parse_float=Decimal)
    table.put_item(Item=item)

    
def handle_plan(body):
    required = [
        "home_id",
        "cut_hours",
        "phone_battery",
        "appliances"
    ]

    for field in required:
        if field not in body:
            return _response(400, {
                "error": f"Missing required field: {field}"
            })

    home_id = str(body["home_id"]).strip()

    if not home_id:
        return _response(400, {
            "error": "home_id cannot be empty"
        })

    try:
        cut_hours = _get_float(
            body["cut_hours"], "cut_hours", 0, 72
        )

        phone_battery = _get_float(
            body["phone_battery"], "phone_battery", 0, 100
        )

    except ValueError as exc:
        return _response(400, {"error": str(exc)})

    appliances = body["appliances"]

    if not isinstance(appliances, list):
        return _response(400, {
            "error": "appliances must be a list"
        })

    appliances = [
        str(a).strip()
        for a in appliances
        if str(a).strip()
    ]

    try:
        ai_result = _call_gemini_for_plan(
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
        print("Gemini error:", str(exc))
        print(traceback.format_exc())

        return _response(502, {
            "error": "Could not generate power-cut plan."
        })

    request_data = {
        "home_id": home_id,
        "cut_hours": cut_hours,
        "phone_battery": phone_battery,
        "appliances": appliances
    }

    try:
        _save_plan_to_dynamodb(
            home_id,
            request_data,
            plan_result
        )
    except Exception as exc:
        print("DynamoDB warning:", str(exc))

    return _response(200, plan_result)

def handle_meter(body):
    """Handle the 'meter' action: validate input, compute, return result."""
    required = ["previous_reading", "current_reading", "free_units"]
    for field in required:
        if field not in body:
            return _response(400, {"error": f"Missing required field: '{field}'."})

    try:
        result = check_meter(
            previous_reading=body["previous_reading"],
            current_reading=body["current_reading"],
            free_units=body["free_units"],
        )
    except ValueError as exc:
        return _response(400, {"error": str(exc)})

    return _response(200, result)


# --- Main Lambda entry point ---

def lambda_handler(event, context):
    """
    Main entry point for AWS Lambda.

    Expects a JSON body with an "action" field:
      - "plan"  -> power-cut plan (uses Bedrock)
      - "meter" -> meter reading check (pure Python)

    Also handles CORS preflight (OPTIONS) requests.
    """
    # Handle CORS preflight
    http_method = ""
    if isinstance(event, dict):
        # Function URL / HTTP API style
        http_method = (
            event.get("requestContext", {}).get("http", {}).get("method", "")
            or event.get("httpMethod", "")
        ).upper()

    if http_method == "OPTIONS":
        return {"statusCode": 200, "headers": CORS_HEADERS, "body": ""}

    # Parse the incoming body
    body = _parse_body(event)

    if body == "__INVALID_JSON__":
        return _response(400, {"error": "Invalid JSON in request body."})

    if not isinstance(body, dict) or not body:
        return _response(
            400,
            {
                "error": "Request body must be a JSON object with an 'action' field.",
                "example_plan": {
                    "action": "plan",
                    "home_id": "demo",
                    "cut_hours": 4,
                    "phone_battery": 30,
                    "appliances": ["geyser", "router", "fan"],
                },
                "example_meter": {
                    "action": "meter",
                    "previous_reading": 1200,
                    "current_reading": 1290,
                    "free_units": 125,
                },
            },
        )

    action = str(body.get("action", "")).strip().lower()

    if action == "plan":
        return handle_plan(body)
    elif action == "meter":
        return handle_meter(body)
    else:
        return _response(
            400,
            {
                "error": "Unknown or missing 'action'. Use 'plan' or 'meter'.",
                "allowed_actions": ["plan", "meter"],
            },
        )
        