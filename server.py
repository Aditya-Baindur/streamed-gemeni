from flask import Flask, Response, request, send_from_directory, jsonify
from google import genai
from dotenv import load_dotenv
import os
import json

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("Missing GEMINI_API_KEY in .env")

client = genai.Client(api_key=api_key)

app = Flask(__name__)

model_curr="gemini-2.5-flash-lite"

# Serve the HTML page
@app.get("/")
def home():
    return send_from_directory("assets", "index.html")


# Serve any other assets (css, js)
@app.get("/assets/<path:filename>")
def assets(filename):
    return send_from_directory("assets", filename)


# Streaming endpoint (SSE)
@app.get("/sse")

def sse():
    prompt = request.args.get("prompt", "").strip()
    if not prompt:
        prompt = "Explain how AI works"

    def event_stream():
        try:
            response = client.models.generate_content_stream(
                model=model_curr,
                contents=[prompt],
            )

            for chunk in response:
                if getattr(chunk, "text", None):
                    yield f"data: {json.dumps({'text': chunk.text})}\n\n"

            yield "event: done\ndata: {}\n\n"

        except Exception as e:
            msg = str(e)

            # Gemini quota errors are 429 RESOURCE_EXHAUSTED
            if "429" in msg and "RESOURCE_EXHAUSTED" in msg:
                # Try to extract "Please retry in XXs"
                retry_seconds = None
                import re

                m = re.search(r"retry in ([0-9]+)", msg)
                if m:
                    retry_seconds = m.group(1)

                nice = "=== Rate limit hit (Gemini free tier). ==="
                if retry_seconds:
                    nice += f" Try again in ~{retry_seconds}s."
                else:
                    nice += " Try again in a minute."

                nice += "\n\n**Fix:** enable billing or use a different key/project."

                yield f"data: {json.dumps({'text':nice})}\n\n"
                yield "event: done\ndata: {}\n\n"
                return

            # Generic error fallback (clean)
            yield f"data: {json.dumps({'text': 'Server error.'})}\n\n"
            yield "event: done\ndata: {}\n\n"

    return Response(event_stream(), mimetype="text/event-stream")


@app.get("/api/models")
def getModels():
    lst = models()
    return jsonify({
        "ok": True,
        "count": len(lst),
        "models": lst
    }), 200

def models():
    l = []
    for m in client.models.list():
        l.append(m.name)
    return(l)
    
@app.get("/api/which-model")
def whichModel():
    return (jsonify(model_curr),200)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True, threaded=True)
