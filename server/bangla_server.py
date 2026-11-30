"""
SpeakIt — Bangla Neural TTS Local Server
Uses Microsoft Edge Neural TTS (edge-tts) for studio-quality Bangla & English speech,
with automatic fallback to gTTS if edge-tts is unavailable.
Runs on http://127.0.0.1:5588
"""

import asyncio
import base64
import io
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from gtts import gTTS

try:
    import edge_tts
    EDGE_TTS_AVAILABLE = True
except ImportError:
    EDGE_TTS_AVAILABLE = False

app = Flask(__name__)
CORS(app)

VOICE_MAP = {
    "bangla-neural-female": "bn-BD-NabanitaNeural",
    "bangla-neural-male": "bn-BD-PradeepNeural",
    "female": "bn-BD-NabanitaNeural",
    "male": "bn-BD-PradeepNeural",
    "en-neural-female": "en-US-AriaNeural",
    "en-neural-male": "en-US-GuyNeural",
}


def format_rate(rate: float) -> str:
    """Convert numeric rate (e.g. 1.5 -> '+50%', 0.7 -> '-30%') for edge-tts."""
    rate = max(0.5, min(2.5, float(rate)))
    pct = round((rate - 1.0) * 100)
    return f"{pct:+d}%"


def format_pitch(pitch: float) -> str:
    """Convert numeric pitch (e.g. 1.2 -> '+10Hz', 0.8 -> '-10Hz') for edge-tts."""
    pitch = max(0.5, min(2.0, float(pitch)))
    hz = round((pitch - 1.0) * 25)
    return f"{hz:+d}Hz"


async def synthesize_edge(text: str, edge_voice: str, rate: float, pitch: float) -> bytes:
    """Synthesize MP3 audio bytes using Microsoft Edge Neural TTS."""
    communicate = edge_tts.Communicate(
        text=text,
        voice=edge_voice,
        rate=format_rate(rate),
        pitch=format_pitch(pitch),
    )
    buf = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            buf.write(chunk["data"])
    return buf.getvalue()


@app.route("/health", methods=["GET"])
def health():
    """Health check endpoint."""
    return jsonify({
        "status": "ok",
        "service": "BanglaTTS-Neural" if EDGE_TTS_AVAILABLE else "BanglaTTS-gTTS",
        "edge_tts": EDGE_TTS_AVAILABLE,
    })


@app.route("/speak", methods=["POST"])
def speak():
    """
    Convert Bangla/English text to speech audio.

    Request JSON:
        text (str): Text to speak
        voice (str): e.g. "bangla-neural-female", "bangla-neural-male"
        rate (float): Playback speed (0.5 to 2.5, default 1.0)
        pitch (float): Pitch (0.5 to 2.0, default 1.0)
        format (str): "mp3" or "base64" (default: "base64")
    """
    data = request.get_json(silent=True)
    if not data or "text" not in data:
        return jsonify({"error": "Missing 'text' field"}), 400

    text = str(data["text"]).strip()
    if not text:
        return jsonify({"error": "Empty text"}), 400

    if len(text) > 5000:
        text = text[:5000]

    voice = data.get("voice", "bangla-neural-female")
    rate = float(data.get("rate", 1.0))
    pitch = float(data.get("pitch", 1.0))
    output_format = data.get("format", "base64")

    audio_bytes = None
    engine = "gtts"

    if EDGE_TTS_AVAILABLE:
        edge_voice = VOICE_MAP.get(voice, "bn-BD-NabanitaNeural")
        try:
            audio_bytes = asyncio.run(synthesize_edge(text, edge_voice, rate, pitch))
            if audio_bytes:
                engine = "edge-neural"
        except Exception as e:
            print(f"[BanglaTTS] edge-tts failed, falling back to gTTS: {e}")
            audio_bytes = None

    if not audio_bytes:
        try:
            tts = gTTS(text=text, lang="bn", slow=False)
            mp3_buffer = io.BytesIO()
            tts.write_to_fp(mp3_buffer)
            audio_bytes = mp3_buffer.getvalue()
            engine = "gtts"
        except Exception as e:
            print(f"[BanglaTTS] gTTS error: {e}")
            return jsonify({"error": str(e)}), 500

    if output_format == "mp3":
        return send_file(io.BytesIO(audio_bytes), mimetype="audio/mpeg", as_attachment=False)

    b64 = base64.b64encode(audio_bytes).decode("utf-8")
    return jsonify({
        "audio": f"data:audio/mpeg;base64,{b64}",
        "text": text,
        "voice": voice,
        "engine": engine,
    })


@app.route("/voices", methods=["GET"])
def voices():
    """List available Bangla voices."""
    return jsonify({
        "voices": [
            {"id": "bangla-neural-female", "name": "বাংলা নারী Neural (Nabanita)", "lang": "bn-BD"},
            {"id": "bangla-neural-male", "name": "বাংলা পুরুষ Neural (Pradeep)", "lang": "bn-BD"},
        ]
    })


if __name__ == "__main__":
    print("=" * 55)
    print("  SpeakIt — Bangla Neural TTS Server")
    print("  http://127.0.0.1:5588")
    print(f"  Engine: {'Edge Neural TTS (Nabanita/Pradeep)' if EDGE_TTS_AVAILABLE else 'gTTS (install edge-tts for Neural)'}")
    print("=" * 55)
    print("Press Ctrl+C to stop.\n")
    app.run(host="127.0.0.1", port=5588, debug=False)
