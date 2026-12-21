import asyncio
import unittest
from gemini_client import strip_code_fences
from main import build_questions_prompt, health, parse_question_drafts
from stt_service import transcribe_audio_bytes
from tts_service import generate_edge_mp3


class TestAiServiceCore(unittest.TestCase):
    def test_health(self):
        self.assertEqual(health(), {"status": "ok", "service": "ai-service"})

    def test_strip_code_fences(self):
        raw = '```json\n[{"question": "What is Java?", "type": "THEORY"}]\n```'
        self.assertEqual(strip_code_fences(raw), '[{"question": "What is Java?", "type": "THEORY"}]')

    def test_build_questions_prompt(self):
        prompt = build_questions_prompt("Java", "Backend dev", "Junior", "Spring Boot resume")
        self.assertIn("Java", prompt)
        self.assertIn("Junior", prompt)
        self.assertIn("Backend dev", prompt)

    def test_parse_question_drafts(self):
        items = [
            {"question": "Explain JVM", "type": "theory"},
            {"question": "Reverse a linked list", "type": "CODING"},
            {"question": "Tell me about a conflict", "type": "invalid"},
            {"question": "   ", "type": "THEORY"},
        ]
        drafts = parse_question_drafts(items)
        self.assertEqual(len(drafts), 3)
        self.assertEqual(drafts[0].type, "THEORY")
        self.assertEqual(drafts[1].type, "CODING")
        self.assertEqual(drafts[2].type, "THEORY")

    def test_edge_tts_generates_mp3(self):
        audio = asyncio.run(generate_edge_mp3("Hello, welcome to your mock interview."))
        self.assertGreater(len(audio), 1000)

    def test_stt_empty_audio_returns_empty_string(self):
        self.assertEqual(transcribe_audio_bytes(b""), "")

    def test_stt_decodes_real_audio(self):
        audio = asyncio.run(generate_edge_mp3("Hello Java developer."))
        text = transcribe_audio_bytes(audio, suffix=".mp3")
        self.assertIn("hello", text.lower())


if __name__ == "__main__":
    unittest.main()
