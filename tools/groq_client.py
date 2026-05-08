import os
from dotenv import load_dotenv

# Always reload .env at call time so key changes and leading spaces are handled
def _get_client():
    load_dotenv(override=True)
    key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip()
    if not key or key == "your_groq_api_key_here":
        raise ValueError("GROQ_API_KEY not configured or invalid in .env")
    from groq import Groq
    return Groq(api_key=key), model


def chat(messages: list[dict], system: str = "") -> str:
    client, model = _get_client()
    full_messages = []
    if system:
        full_messages.append({"role": "system", "content": system})
    full_messages.extend(messages)
    response = client.chat.completions.create(
        model=model,
        messages=full_messages,
        max_tokens=2048,
        temperature=0.7,
    )
    return response.choices[0].message.content


def generate(prompt: str) -> str:
    return chat([{"role": "user", "content": prompt}])
