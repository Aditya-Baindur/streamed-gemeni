from flask import Flask, Response, request
from google import genai
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("Missing GEMINI_API_KEY in .env")

client = genai.Client(api_key=api_key)

app = Flask(__name__)


@app.get("/stream")
def stream():
    prompt = request.args.get("prompt", "Explain how AI works")

    def generate():
        response = client.models.generate_content_stream(
            model="gemini-2.5-flash-lite",
            contents=[prompt],
        )

        for chunk in response:
            # chunk.text is the incremental output
            if chunk.text:
                yield chunk.text

    return Response(generate(), mimetype="text/plain")


if __name__ == "__main__":
    app.run(debug=True, threaded=True)
