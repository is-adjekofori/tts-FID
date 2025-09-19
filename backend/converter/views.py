from django.http import HttpRequest, JsonResponse
from gtts import gTTS
import io
import base64
import json
from django.views.decorators.csrf import csrf_exempt

@csrf_exempt
def convert_text_to_speech(request: HttpRequest) -> JsonResponse:
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            text = data.get('text', '')
        except json.JSONDecodeError:
            return JsonResponse({"error": "Invalid JSON"}, status=400)

        if not text:
            return JsonResponse({"error": "No text provided"}, status=400)

        try:
            tts = gTTS(text=text, lang='en')
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            audio_base64 = base64.b64encode(audio_fp.read()).decode('utf-8')
            return JsonResponse({'audio': audio_base64})
        except Exception as e:
            return JsonResponse({"error": f"Error generating audio: {e}"}, status=500)

    return JsonResponse({"error": "Only POST requests are allowed"}, status=405)