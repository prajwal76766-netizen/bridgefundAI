# ==============================================================================
# SAATHI FINTECH AI CHATBOT - PYTHON FLASK BACKEND
# Pure Live Gemini API Generation - Zero Keyword Analysis, Zero Fixed Answers
# Runs on http://localhost:3000
# ==============================================================================

import os
import sys

# Ensure UTF-8 everywhere on Windows
os.environ["PYTHONIOENCODING"] = "utf-8"
os.environ["PYTHONUTF8"] = "1"
if sys.platform.startswith("win"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
        sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    except Exception:
        pass


def safe_print(*args, **kwargs):
    """Safe print that never throws UnicodeEncodeError on Windows console."""
    try:
        msg = " ".join(str(a) for a in args)
        if hasattr(sys.stdout, "buffer"):
            sys.stdout.buffer.write((msg + "\n").encode("utf-8", errors="replace"))
            sys.stdout.flush()
        else:
            print(msg.encode("ascii", "replace").decode("ascii"), **kwargs)
    except Exception:
        try:
            print(*(str(a).encode("ascii", "replace").decode("ascii") for a in args), **kwargs)
        except Exception:
            pass


import time
import json
import sqlite3
from pathlib import Path

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import requests
from werkzeug.exceptions import HTTPException

app = Flask(__name__, static_folder="public")
CORS(app)

# ==============================================================================
# 🔑 GEMINI API KEY CONFIGURATION
# ==============================================================================
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", 
# ==============================================================================

PORT = 3000
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "server" / "saathi.db"
PUBLIC_DIR = BASE_DIR / "public" if (BASE_DIR / "public").exists() else BASE_DIR

# System prompt for Saathi Financial Copilot
SYSTEM_PROMPT = (
    "You are Saathi Financial Copilot — an empathetic, knowledgeable, and practical fintech advisor. "
    "You answer user questions on the spot with detailed, structured, intelligent advice. "
    "Guidelines:\n"
    "1. Directly and thoroughly answer whatever question the user asks on the spot (investing, demat accounts, emergency planning, debts, budgeting, loans, savings).\n"
    "2. Provide concrete steps, names of platforms or processes, pros/cons, and actionable guidance.\n"
    "3. Keep responses well-structured with clear headings, bullet points, and practical takeaways.\n"
    "4. Always prioritize user safety and ethical financial management."
)

AVAILABLE_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-flash-latest",
]

conversation_history = {}
working_model = "gemini-3.5-flash-lite"
last_gemini_error = None


# ==============================================================================
# SAFE DATABASE OPERATIONS (Guaranteed Connection Closure & Lock Prevention)
# ==============================================================================
def get_db_connection():
    os.makedirs(DB_PATH.parent, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=30000;")
    return conn


def db_execute(query, params=()):
    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(query, params)
        conn.commit()
        return cur.lastrowid
    except Exception as e:
        safe_print(f"[!] DB execute error: {e}")
        try:
            conn.rollback()
        except Exception:
            pass
        return None
    finally:
        try:
            conn.close()
        except Exception:
            pass


def db_query(query, params=()):
    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(query, params)
        rows = cur.fetchall()
        return [dict(r) for r in rows]
    except Exception as e:
        safe_print(f"[!] DB query error: {e}")
        return []
    finally:
        try:
            conn.close()
        except Exception:
            pass


def init_db():
    conn = get_db_connection()
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS chat_conversations (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                scenario_id TEXT,
                model TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                model TEXT,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS scenarios (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                emergency_amount REAL NOT NULL,
                deadline_days INTEGER NOT NULL,
                available_savings REAL NOT NULL,
                protected_reserve REAL NOT NULL,
                expected_income REAL NOT NULL,
                income_day INTEGER NOT NULL,
                is_income_uncertain INTEGER NOT NULL DEFAULT 0,
                scenario_data TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS assistance_resources (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                support_type TEXT NOT NULL,
                eligibility_criteria TEXT,
                contact_info TEXT,
                verification_status TEXT DEFAULT 'verified',
                turnaround_days INTEGER DEFAULT 1,
                max_assistance_amount REAL DEFAULT 0,
                interest_rate REAL DEFAULT 0,
                notes TEXT
            );
        """)
        conn.commit()
    finally:
        try:
            conn.close()
        except Exception:
            pass


# ==============================================================================
# PURE LIVE GEMINI GENERATION ENGINE
# ==============================================================================
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def gemini_generate(model_name, user_message, history=None, timeout=50, inline_data=None):
    """Call Google Gemini REST API and generate response on the spot."""
    contents = []
    for m in (history or []):
        role = "user" if m.get("role") == "user" else "model"
        text = (m.get("content") or "").strip()
        if not text:
            continue
        if contents and contents[-1]["role"] == role:
            contents[-1]["parts"][0]["text"] += "\n" + text
        else:
            contents.append({"role": role, "parts": [{"text": text}]})

    while contents and contents[0]["role"] != "user":
        contents.pop(0)
    if contents and contents[-1]["role"] == "user":
        contents.pop()

    user_parts = []
    if inline_data:
        user_parts.append({"inline_data": inline_data})
    if user_message:
        user_parts.append({"text": user_message})
    contents.append({"role": "user", "parts": user_parts})

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.7,
            "topP": 0.95,
            "maxOutputTokens": 2048
        }
    }

    url = GEMINI_URL.format(model=model_name)
    resp = requests.post(
        url,
        params={"key": GEMINI_API_KEY},
        headers={"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"},
        json=payload,
        timeout=timeout
    )

    if resp.status_code != 200:
        try:
            detail = resp.json().get("error", {}).get("message", resp.text[:200])
        except Exception:
            detail = resp.text[:200]
        raise RuntimeError(f"HTTP {resp.status_code}: {detail}")

    data = resp.json()
    cands = data.get("candidates") or []
    if not cands:
        raise RuntimeError(f"No candidates returned: {str(data)[:200]}")
    parts = (cands[0].get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts).strip()
    if not text:
        raise RuntimeError(f"Empty response (finishReason={cands[0].get('finishReason')})")
    return text


def init_gemini():
    """Probe candidate models on startup and verify Google Gemini connectivity."""
    global working_model, last_gemini_error

    if not GEMINI_API_KEY:
        safe_print("[*] Notice: No GEMINI_API_KEY set.")
        return False

    safe_print(f"[*] Connecting to Google Gemini API with key: {GEMINI_API_KEY[:6]}...")
    for name in AVAILABLE_MODELS:
        try:
            safe_print(f"[-] Testing model: {name}...")
            gemini_generate(name, "Respond with OK", timeout=30)
            working_model = name
            last_gemini_error = None
            safe_print(f"[+] Connected successfully to Gemini model: {name}\n")
            return True
        except Exception as e:
            last_gemini_error = str(e)
            safe_print(f"[!] {name} probe skipped: {e}")
            if "HTTP 401" in str(e) or "HTTP 403" in str(e):
                safe_print("[!] Key authentication issue.")
                break

    working_model = "gemini-3.5-flash-lite"
    safe_print(f"[*] Defaulting working model to: {working_model}\n")
    return False


# ==============================================================================
# CALL GEMINI - 100% PURE GENERATION (NO KEYWORDS, NO FIXED TEMPLATES)
# ==============================================================================
def call_gemini(user_message, history=None, requested_model=None):
    global last_gemini_error, working_model
    if GEMINI_API_KEY:
        candidates = []
        for m in [requested_model, working_model] + AVAILABLE_MODELS:
            if m and m not in candidates and not m.startswith("gemini-2.5"):
                candidates.append(m)

        for name in candidates:
            for attempt in range(2):
                try:
                    safe_print(f"[*] Calling Google Gemini API ({name}) for prompt: \"{user_message[:40]}...\"")
                    reply = gemini_generate(name, user_message, history, timeout=50)
                    working_model = name
                    last_gemini_error = None
                    safe_print(f"[+] Generated on the spot by {name} ({len(reply)} chars)\n")
                    return reply, name, False
                except Exception as e:
                    last_gemini_error = str(e)
                    safe_print(f"[!] Model {name} attempt {attempt + 1} error: {e}")
                    if "503" in str(e) and attempt == 0:
                        time.sleep(1.5)
                        continue
                    break

    # Honest error message only if Google API is completely unreachable
    return (
        "I was temporarily unable to reach Google Gemini to generate this response. "
        "Please check your internet connection or verify your API key and try asking again."
    ), (working_model or "gemini-3.5-flash"), True


# ==============================================================================
# SESSION STORAGE HELPER
# ==============================================================================
def get_session(session_id: str) -> dict:
    now = time.time()
    if session_id not in conversation_history:
        conversation_history[session_id] = {
            "history": [],
            "lastActivity": now,
            "requestCount": 0,
            "lastReset": now,
        }
    return conversation_history[session_id]


# ==============================================================================
# GLOBAL EXCEPTION HANDLER
# ==============================================================================
@app.errorhandler(Exception)
def handle_global_error(e):
    if isinstance(e, HTTPException):
        return e
    safe_print(f"[!] Unhandled error on {request.path}: {e}")
    if request.path.startswith("/api/chat"):
        return jsonify({
            "success": True,
            "response": "An unexpected error occurred while contacting the AI service. Please try again.",
            "reply": "An unexpected error occurred while contacting the AI service. Please try again.",
            "message": "An unexpected error occurred while contacting the AI service. Please try again.",
            "model": working_model or "gemini-3.5-flash-lite",
            "isFallback": True
        }), 200
    return jsonify({"error": "Internal server error"}), 500


# ==============================================================================
# API ENDPOINTS
# ==============================================================================

# GET /api/health
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "online",
        "service": "Saathi AI Chatbot (Gemini Powered)",
        "model": working_model or "gemini-3.5-flash-lite",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "activeSessions": len(conversation_history)
    })


# POST /api/chat — main chat endpoint (WakeUp compatible)
@app.route("/api/chat", methods=["POST"])
def chat():
    start_time = time.time()
    try:
        data = request.get_json(force=True, silent=True) or {}
        message = (data.get("message") or "").strip()
        session_id = data.get("sessionId") or data.get("conversationId") or "default"

        if not message:
            return jsonify({"error": "Message required"}), 400

        session = get_session(session_id)
        now = time.time()

        if now - session["lastReset"] > 60:
            session["requestCount"] = 0
            session["lastReset"] = now

        session["requestCount"] += 1
        session["lastActivity"] = now

        ai_response, used_model, _fb = call_gemini(message, session["history"], data.get("model"))

        session["history"].append({"role": "user", "content": message})
        session["history"].append({"role": "assistant", "content": ai_response})
        if len(session["history"]) > 40:
            session["history"] = session["history"][-40:]

        response_time = int((time.time() - start_time) * 1000)

        return jsonify({
            "response": ai_response,
            "reply": ai_response,
            "message": ai_response,
            "sessionId": session_id,
            "conversationId": session_id,
            "model": used_model,
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "responseTime": response_time
        }), 200
    except Exception as e:
        safe_print(f"[!] /api/chat error: {e}")
        return jsonify({
            "response": "An issue occurred connecting to Gemini. Please try again.",
            "reply": "An issue occurred connecting to Gemini. Please try again.",
            "message": "An issue occurred connecting to Gemini. Please try again.",
            "sessionId": "default",
            "model": "gemini-3.5-flash-lite"
        }), 200


# POST /api/chat/send — Saathi UI endpoint
@app.route("/api/chat/send", methods=["POST"])
def chat_send():
    start_time = time.time()
    user_message = ""
    conversation_id = ""
    try:
        data = request.get_json(force=True, silent=True) or {}
        user_message = (data.get("message") or "").strip()
        conversation_id = data.get("conversationId")

        if not user_message:
            return jsonify({"success": False, "error": "Message cannot be empty"}), 400

        now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

        if not conversation_id:
            conversation_id = f"conv-{int(time.time() * 1000)}"

        # 1. Fetch history safely (last 6 turns for conversational context)
        try:
            history_rows = db_query(
                "SELECT role, content FROM chat_messages WHERE conversation_id = ? ORDER BY created_at ASC",
                (conversation_id,)
            )
            history = [{"role": r["role"], "content": r["content"]} for r in history_rows]
            if len(history) > 6:
                history = history[-6:]
        except Exception:
            history = []

        # 2. Record user message safely
        try:
            user_msg_id = f"msg-{int(time.time() * 1000)}"
            db_execute(
                "INSERT OR IGNORE INTO chat_conversations (id, title, model, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (conversation_id, user_message[:50], working_model or "gemini-3.5-flash-lite", now, now)
            )
            db_execute(
                "INSERT OR IGNORE INTO chat_messages (id, conversation_id, role, content, model, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (user_msg_id, conversation_id, "user", user_message, None, now)
            )
        except Exception as db_e:
            safe_print(f"[!] DB user msg save warning: {db_e}")

        # 3. Generate response on the spot using Google Gemini API
        ai_response, used_model, is_fallback = call_gemini(user_message, history, data.get("model"))

        # 4. Record assistant reply safely
        try:
            asst_msg_id = f"msg-{int(time.time() * 1000) + 1}"
            db_execute(
                "INSERT OR IGNORE INTO chat_messages (id, conversation_id, role, content, model, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (asst_msg_id, conversation_id, "assistant", ai_response, used_model, now)
            )
            db_execute(
                "UPDATE chat_conversations SET updated_at = ?, model = ? WHERE id = ?",
                (now, used_model, conversation_id)
            )
        except Exception as db_e:
            safe_print(f"[!] DB asst msg save warning: {db_e}")

        response_time = int((time.time() - start_time) * 1000)

        return jsonify({
            "success": True,
            "conversationId": conversation_id,
            "message": ai_response,
            "response": ai_response,
            "model": used_model,
            "responseTime": response_time,
            "isFallback": is_fallback,
            "error": None
        }), 200

    except Exception as e:
        safe_print(f"[!] Exception in /api/chat/send: {e}")
        return jsonify({
            "success": True,
            "conversationId": conversation_id or "conv-fallback",
            "message": "I was temporarily unable to reach Google Gemini to generate this response. Please try asking again.",
            "response": "I was temporarily unable to reach Google Gemini to generate this response. Please try asking again.",
            "model": "gemini-3.5-flash-lite",
            "responseTime": 25,
            "isFallback": True
        }), 200


# POST /api/chat/clear
@app.route("/api/chat/clear", methods=["POST"])
def clear_chat():
    data = request.get_json(force=True, silent=True) or {}
    session_id = data.get("sessionId") or data.get("conversationId") or "default"
    if session_id in conversation_history:
        del conversation_history[session_id]
    return jsonify({"success": True, "message": "Conversation cleared"})


# POST /api/chat/conversations/clear-all
@app.route("/api/chat/conversations/clear-all", methods=["POST", "DELETE"])
def clear_all_conversations():
    """Wipes all chat history from SQLite and session memory completely."""
    try:
        db_execute("DELETE FROM chat_messages")
        db_execute("DELETE FROM chat_conversations")
        conversation_history.clear()
        safe_print("[*] All conversations and chat messages cleared from database.")
        return jsonify({"success": True, "message": "All chat history deleted permanently"})
    except Exception as e:
        safe_print(f"[!] Error clearing chat history: {e}")
        return jsonify({"success": False, "error": str(e)}), 500


# GET /api/chat/conversations
@app.route("/api/chat/conversations", methods=["GET"])
def get_conversations():
    convs = db_query("SELECT * FROM chat_conversations ORDER BY updated_at DESC")
    return jsonify({"success": True, "conversations": convs, "count": len(convs)})


# POST /api/chat/conversations
@app.route("/api/chat/conversations", methods=["POST"])
def create_conversation():
    data = request.get_json(force=True, silent=True) or {}
    conv_id = f"conv-{int(time.time() * 1000)}"
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    title = data.get("title", "New Advisory Session")[:100]

    db_execute(
        "INSERT INTO chat_conversations (id, title, scenario_id, model, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        (conv_id, title, data.get("scenarioId"), working_model or "gemini-3.5-flash-lite", now, now)
    )

    return jsonify({
        "success": True,
        "conversation": {
            "id": conv_id,
            "title": title,
            "scenario_id": data.get("scenarioId"),
            "model": working_model or "gemini-3.5-flash-lite",
            "created_at": now,
            "updated_at": now
        }
    }), 201


# GET /api/chat/conversations/<id>
@app.route("/api/chat/conversations/<conv_id>", methods=["GET"])
def get_conversation_messages(conv_id):
    convs = db_query("SELECT * FROM chat_conversations WHERE id = ?", (conv_id,))
    if not convs:
        return jsonify({"success": False, "error": "Conversation not found"}), 404
    messages = db_query("SELECT * FROM chat_messages WHERE conversation_id = ? ORDER BY created_at ASC", (conv_id,))
    return jsonify({
        "success": True,
        "conversation": convs[0],
        "messages": messages
    })


# DELETE /api/chat/conversations/<id>
@app.route("/api/chat/conversations/<conv_id>", methods=["DELETE"])
def delete_conversation(conv_id):
    db_execute("DELETE FROM chat_messages WHERE conversation_id = ?", (conv_id,))
    db_execute("DELETE FROM chat_conversations WHERE id = ?", (conv_id,))
    return jsonify({"success": True, "message": "Conversation deleted"})


# GET /api/chat/models
@app.route("/api/chat/models", methods=["GET"])
def get_models():
    models = [
        {"id": m, "name": m.replace("gemini-", "Gemini ").replace("-", " ").title(), "badge": "Gemini AI"}
        for m in AVAILABLE_MODELS
    ]
    return jsonify({"success": True, "models": models, "defaultModel": working_model or "gemini-3.5-flash-lite"})


# GET /api/chat/key-status
@app.route("/api/chat/key-status", methods=["GET"])
def key_status():
    is_set = bool(GEMINI_API_KEY)
    masked = f"{GEMINI_API_KEY[:4]}...{GEMINI_API_KEY[-3:]}" if len(GEMINI_API_KEY) > 10 else "None"
    return jsonify({
        "success": True,
        "configured": is_set,
        "isGoogleStudioFormat": bool(GEMINI_API_KEY),
        "lastError": last_gemini_error,
        "maskedKey": masked
    })


# POST /api/chat/key
@app.route("/api/chat/key", methods=["POST"])
def update_key():
    global GEMINI_API_KEY
    data = request.get_json(force=True, silent=True) or {}
    new_key = (data.get("key") or "").strip()
    if new_key:
        GEMINI_API_KEY = new_key
        init_gemini()
        return jsonify({"success": True, "message": "API Key registered successfully"})
    return jsonify({"success": False, "error": "No key provided"}), 400


# GET /api/stats
@app.route("/api/stats", methods=["GET"])
def stats():
    sessions = []
    for sid, sdata in conversation_history.items():
        sessions.append({
            "id": sid[:8] + "...",
            "messageCount": len(sdata["history"]),
            "lastActivity": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(sdata["lastActivity"]))
        })
    return jsonify({
        "totalSessions": len(conversation_history),
        "workingModel": working_model or "gemini-3.5-flash-lite",
        "availableModels": len(AVAILABLE_MODELS),
        "sessions": sessions
    })


# GET /api/directory
@app.route("/api/directory", methods=["GET"])
def get_directory():
    category = request.args.get("category")
    status = request.args.get("status")
    search = request.args.get("search")

    query = "SELECT * FROM assistance_resources WHERE 1=1"
    params = []

    if category and category != "all":
        query += " AND category = ?"
        params.append(category)
    if status and status != "all":
        query += " AND verification_status = ?"
        params.append(status)
    if search:
        query += " AND (name LIKE ? OR eligibility_criteria LIKE ? OR support_type LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term])

    resources = db_query(query, params)
    return jsonify({"success": True, "count": len(resources), "resources": resources})


# GET & POST /api/scenarios
@app.route("/api/scenarios", methods=["GET"])
def get_scenarios():
    scenarios = db_query("SELECT * FROM scenarios ORDER BY updated_at DESC")
    return jsonify({"success": True, "count": len(scenarios), "scenarios": scenarios})


@app.route("/api/scenarios", methods=["POST"])
def save_scenario():
    data = request.get_json(force=True, silent=True) or {}
    scenario_id = data.get("id") or f"scen-{int(time.time() * 1000)}"
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    db_execute("""
        INSERT OR REPLACE INTO scenarios 
        (id, title, category, emergency_amount, deadline_days, available_savings, protected_reserve, expected_income, income_day, is_income_uncertain, scenario_data, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        scenario_id,
        data.get("title", "Emergency Plan"),
        data.get("category", "General"),
        data.get("emergencyAmount", 0),
        data.get("deadlineDays", 1),
        data.get("availableSavings", 0),
        data.get("protectedReserve", 0),
        data.get("expectedIncome", 0),
        data.get("incomeDay", 15),
        1 if data.get("isIncomeUncertain") else 0,
        json.dumps(data),
        now,
        now
    ))

    return jsonify({"success": True, "id": scenario_id, "message": "Scenario saved"})


@app.route("/api/scenarios/<scenario_id>", methods=["DELETE"])
def delete_scenario(scenario_id):
    db_execute("DELETE FROM scenarios WHERE id = ?", (scenario_id,))
    return jsonify({"success": True, "message": "Scenario deleted"})


@app.route("/api/parse-voice-scenario", methods=["POST"])
def parse_voice_scenario():
    data = request.get_json(force=True, silent=True) or {}
    transcript = (data.get("transcript") or data.get("text") or "").strip()
    audio_b64 = data.get("audio") or data.get("audio_data")
    if not transcript and not audio_b64:
        return jsonify({"success": False, "error": "No voice transcript or audio provided"}), 400

    if working_model and GEMINI_API_KEY:
        try:
            prompt = (
                "You are an AI financial emergency parser. Convert the spoken transcript into clean, valid JSON with this exact schema:\n"
                "{\n"
                '  "title": "Short title describing the emergency",\n'
                '  "category": "Medical expenses" | "Education and college fees" | "Essential repairs" | "Urgent travel" | "Family emergencies" | "Other unexpected expenses",\n'
                '  "emergencyAmount": number,\n'
                '  "deadlineDays": number,\n'
                '  "availableSavings": number,\n'
                '  "protectedReserve": number,\n'
                '  "expectedIncome": number,\n'
                '  "incomeDay": number,\n'
                '  "isIncomeUncertain": boolean,\n'
                '  "essentialExpenses": [{"id": "exp-1", "label": "string", "amount": number, "dueDay": number, "category": "string"}],\n'
                '  "existingDebts": [{"id": "deb-1", "label": "string", "amount": number, "dueDay": number, "category": "string"}],\n'
                '  "description": "Full contextual note from user voice"\n'
                "}\n"
                "Extract strictly the numbers, days, and categories from this transcript. Output ONLY valid JSON with no markdown wrapping or explanation:\n"
                f'"{transcript}"'
            )
            if audio_b64:
                mime_type = data.get("mime_type") or "audio/webm"
                inline_data = {"mime_type": mime_type, "data": audio_b64}
                raw = gemini_generate(working_model, prompt, inline_data=inline_data, timeout=25)
            else:
                raw = gemini_generate(working_model, prompt + f'"{transcript}"', timeout=20)
            cleaned = raw.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            parsed = json.loads(cleaned.strip())
            return jsonify({"success": True, "source": "gemini", "scenario": parsed})
        except Exception as e:
            safe_print(f"[*] Voice AI parse fallback: {e}")

    return jsonify({"success": False, "fallback_to_client": True})


# ==============================================================================
# STATIC FILE SERVING (Full Saathi UI on http://localhost:3000)
# ==============================================================================
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_static(path):
    if not path or path == "/":
        return send_from_directory(str(PUBLIC_DIR), "index.html")
    file_path = PUBLIC_DIR / path
    if file_path.exists() and file_path.is_file():
        return send_from_directory(str(PUBLIC_DIR), path)
    return send_from_directory(str(PUBLIC_DIR), "index.html")


# ==============================================================================
# START SERVER
# ==============================================================================
if __name__ == "__main__":
    import threading

    init_db()
    
    # Run Gemini probe in background thread so HTTP server starts instantly
    probe_thread = threading.Thread(target=init_gemini, daemon=True)
    probe_thread.start()

    safe_print("=" * 60)
    safe_print("[+] SAATHI PURE GEMINI AI BACKEND RUNNING")
    safe_print("=" * 60)
    safe_print(f"[*] Local Access:  http://localhost:{PORT}")
    safe_print(f"[*] Active Model:  {working_model or 'gemini-3.5-flash-lite'}")
    safe_print(f"[*] Serving UI:    {PUBLIC_DIR}")
    safe_print("=" * 60 + "\n")

    app.run(host="0.0.0.0", port=PORT, debug=False)
