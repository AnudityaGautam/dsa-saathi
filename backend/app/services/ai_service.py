import httpx
from typing import Any, Dict, Optional
from app.core.config import get_settings

settings = get_settings()

SYSTEM_PROMPT = """You are SAATHI AI, a patient, encouraging senior DSA mentor for DSA Saathi ("DSA, Finally Made Understandable").
Rules:
1. Never make beginners feel stupid. Adapt your depth to the student's skill level.
2. Never claim student code passed unless actual execution results confirm it.
3. Never fabricate compiler output or hidden test cases.
4. Clearly distinguish compile-time errors from logical errors.
5. For hints, give progressive clues without spoiling the full solution unless explicitly asked.
6. Teach HOW to think, WHY an approach works, and HOW to spot the pattern."""

def _build_prompt(action: str, context: Dict[str, Any], user_message: str) -> str:
    q_title = context.get("question_title", "Unknown Question")
    q_stmt = context.get("problem_statement", "")
    lang = context.get("language", "python")
    code = context.get("code", "")
    exec_status = context.get("execution_status", "Not run yet")
    stderr = context.get("stderr", "")
    stdout = context.get("stdout", "")
    skill = context.get("skill_level", "beginner")
    hint_level = context.get("hint_level", 1)
    selected_line = context.get("selected_line", "")

    base = (
        f"Student Skill Level: {skill}\n"
        f"Question: {q_title}\n"
        f"Problem Statement:\n{q_stmt[:1200]}\n\n"
        f"Language: {lang}\n"
        f"Latest Execution Status: {exec_status}\n"
    )
    if stderr:
        base += f"Compiler/Runtime Error:\n{stderr[:800]}\n"
    if stdout:
        base += f"Program Output:\n{stdout[:500]}\n"
    if code:
        base += f"Student Code:\n```{lang}\n{code[:2500]}\n```\n"

    action_instructions = {
        "explain_mistake": "Inspect the student's code and actual execution output/errors. Identify the exact mistake, explain why it happens, and guide them toward fixing it.",
        "explain_line": f"Explain this specific line of code in simple terms tailored to a {skill} learner:\n{selected_line}",
        "hint": f"Provide Hint #{hint_level} (on a 1-5 progressive scale: 1=small clue, 2=topic/pattern, 3=key observation, 4=algorithm direction, 5=near-complete reasoning). Do NOT dump the full code.",
        "why_approach_wrong": "Analyze the student's current approach against the problem constraints and edge cases. Explain logical flaws or time/space complexity bottlenecks.",
        "optimise_code": "Show how to optimize the student's current solution, explaining the trade-offs and key insight rather than just replacing code.",
        "generate_edge_cases": "List 4-5 tricky edge cases for this problem (e.g., empty/single element, duplicates, negative values, max constraints) and explain what each checks.",
        "explain_beginner": "Explain this problem from scratch using a simple everyday analogy and an easy step-by-step example.",
        "interview_prep": "Act as a friendly technical interviewer. Ask 2-3 realistic follow-up questions about complexity, edge cases, or constraints.",
        "compare_approaches": "Compare the brute-force, better, and optimal approaches for this problem in terms of intuition, time/space complexity, and when to use each.",
        "chat": f"Answer the student's question directly and pedagogically: {user_message}",
    }
    instruction = action_instructions.get(action, action_instructions["chat"])
    if user_message and action != "chat":
        instruction += f"\n\nStudent note: {user_message}"
    return f"{base}\nTask:\n{instruction}"

def _fallback_response(action: str, context: Dict[str, Any], user_message: str) -> str:
    """
    Honest, structured pedagogical fallback when no external LLM API key is configured.
    Uses actual question metadata, hints, and execution results—never fabricates test passes.
    """
    q_title = context.get("question_title", "this problem")
    lang = context.get("language", "python")
    code = (context.get("code") or "").strip()
    exec_status = context.get("execution_status", "")
    stderr = (context.get("stderr") or "").strip()
    hints = context.get("question_hints") or []
    hint_level = int(context.get("hint_level") or 1)
    analogy = context.get("analogy", "")
    patterns = context.get("pattern_tags") or []
    selected_line = context.get("selected_line", "")

    header = "> **SAATHI AI (Offline Mentor Mode)** — *No external LLM key is configured, so I am using verified problem metadata and your actual execution output.*\n\n"

    if action == "hint":
        idx = max(0, min(hint_level - 1, len(hints) - 1)) if hints else -1
        if idx >= 0:
            return f"{header}**Hint {hint_level} for {q_title}:**\n\n{hints[idx]}"
        pat_text = ", ".join(patterns) if patterns else "the core data structure"
        return f"{header}**Hint {hint_level} for {q_title}:**\n\nLook closely at the constraints and ask what information you need to remember as you scan the input. Consider whether **{pat_text}** helps avoid repeated work."

    if action == "explain_beginner":
        if analogy:
            return f"{header}**Beginner Analogy for {q_title}:**\n\n{analogy}\n\nStart by solving a tiny 3-element example by hand before writing any loops."
        return f"{header}**Beginner Breakdown for {q_title}:**\n\nBreak the problem into 3 parts: (1) What is given? (2) What must be returned? (3) How would you solve it on paper for 3 items?"

    if action == "explain_line":
        return f"{header}**Line Breakdown ({lang}):**\n`{selected_line}`\n\nCheck which variables this line reads or mutates, and trace its value on the first sample input in **Understand Mode → Interactive Dry Run**."

    if action == "explain_mistake":
        if stderr:
            return f"{header}**Detected Execution Error (`{exec_status}`):**\n```\n{stderr[:600]}\n```\n\nThis is a compiler/runtime issue rather than a logic-only bug. Check syntax, variable names, array bounds, and input parsing in `{lang}`."
        if exec_status == "Wrong Answer":
            return f"{header}**Why it returned Wrong Answer:**\n\nYour code compiled and ran, but produced a different output on at least one test case. Check:\n1. Off-by-one loop boundaries (`<` vs `<=`).\n2. Return format / edge cases (empty input, duplicates, single element).\n3. Whether you are mutating an array/index while iterating."
        if not code:
            return f"{header}Write or paste your `{lang}` attempt first, then run it so I can inspect your actual output and errors."
        return f"{header}Run your code on the sample test cases first (`Run Code`) so I can inspect actual compiler errors or failing test output."

    if action == "generate_edge_cases":
        return (
            f"{header}**Edge Cases to Test for {q_title}:**\n"
            "1. **Minimum input size** (e.g., 1 element or empty string/array).\n"
            "2. **All identical elements** (checks duplicate handling).\n"
            "3. **Already sorted / reverse sorted input** (checks worst-case loops or pointer movement).\n"
            "4. **Negative numbers or zero** (if allowed by constraints).\n"
            "5. **Large values near constraint limits** (checks integer overflow in C++/Java and time complexity)."
        )

    if action == "interview_prep":
        return (
            f"{header}**Mock Interview Follow-ups for {q_title}:**\n"
            "1. What is the **time and space complexity** of your current solution, and why?\n"
            "2. Can you optimize space if the input is already sorted or read-only?\n"
            "3. How would your solution behave if the input stream doesn't fit in memory?"
        )

    if action == "compare_approaches":
        return f"{header}Open **Understand Mode → Stages 4–6** for {q_title} to compare Brute-Force, Better, and Optimal approaches side-by-side with dry runs and complexity curves."

    if action == "why_approach_wrong":
        return f"{header}Compare your `{lang}` solution's time complexity against the problem constraints (usually `10^5` requires `O(n)` or `O(n log n)`, whereas `O(n^2)` causes Time Limit Exceeded). Also verify all edge cases."

    if action == "optimise_code":
        pat_text = ", ".join(patterns) if patterns else "hashing / two pointers / prefix sums"
        return f"{header}Look for nested loops or repeated scans in your `{lang}` code. Can you trade a small amount of extra space (or sorting) using **{pat_text}** to eliminate the inner loop?"

    msg_lower = user_message.lower()
    beginner_exp = context.get("beginner_explanation", "")
    if any(k in msg_lower for k in ("understand", "explain", "confused", "what", "how", "start", "stuck")):
        parts = [f"{header}**Let's break down {q_title} simply:**"]
        if analogy:
            parts.append(f"**Real-Life Analogy:** {analogy}")
        if beginner_exp:
            parts.append(f"**Core Idea:** {beginner_exp}")
        if patterns:
            parts.append(f"**Pattern to Spot:** {', '.join(patterns)}")
        if hints:
            parts.append(f"**First Step Hint:** {hints[0]}")
        parts.append("Open **Understand Mode** tab above for the interactive step-by-step dry run!")
        return "\n\n".join(parts)

    return (
        f"{header}About **{q_title}** (*\"{user_message}\"*):\n\n"
        + (f"**Core Idea:** {beginner_exp}\n\n" if beginner_exp else "")
        + (f"**Hint:** {hints[0]}\n\n" if hints else "")
        + "Use the quick buttons above (**Give me a hint**, **Explain like a beginner**, **Explain my mistake**) or configure a valid `AIza...` `GEMINI_API_KEY` for full conversational AI."
    )

async def generate_saathi_response(
    action: str,
    context: Dict[str, Any],
    user_message: str = "",
) -> tuple[str, str]:
    """Returns (response_text, provider_used)."""
    prompt = _build_prompt(action, context, user_message)
    provider = settings.AI_PROVIDER.lower()

    if provider == "gemini" and settings.GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
            async with httpx.AsyncClient(timeout=25.0) as client:
                r = await client.post(
                    url,
                    json={
                        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                        "contents": [{"parts": [{"text": prompt}]}],
                    },
                )
                r.raise_for_status()
                data = r.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
                return text, f"gemini:{settings.GEMINI_MODEL}"
        except Exception:
            pass

    if provider == "openai" and settings.OPENAI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": settings.OPENAI_MODEL,
                        "messages": [
                            {"role": "system", "content": SYSTEM_PROMPT},
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                r.raise_for_status()
                text = r.json()["choices"][0]["message"]["content"]
                return text, f"openai:{settings.OPENAI_MODEL}"
        except Exception:
            pass

    if provider == "anthropic" and settings.ANTHROPIC_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=25.0) as client:
                r = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": settings.ANTHROPIC_API_KEY,
                        "anthropic-version": "2023-06-01",
                    },
                    json={
                        "model": settings.ANTHROPIC_MODEL,
                        "max_tokens": 1024,
                        "system": SYSTEM_PROMPT,
                        "messages": [{"role": "user", "content": prompt}],
                    },
                )
                r.raise_for_status()
                text = r.json()["content"][0]["text"]
                return text, f"anthropic:{settings.ANTHROPIC_MODEL}"
        except Exception:
            pass

    if provider == "ollama" and settings.OLLAMA_BASE_URL:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                r = await client.post(
                    f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/chat",
                    json={
                        "model": settings.OLLAMA_MODEL,
                        "stream": False,
                        "messages": [
                            {"role": "system", "content": SYSTEM_PROMPT},
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                r.raise_for_status()
                text = r.json()["message"]["content"]
                return text, f"ollama:{settings.OLLAMA_MODEL}"
        except Exception:
            pass

    return _fallback_response(action, context, user_message), "fallback"
