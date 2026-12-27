"""Version 6 Revised Scientific Hinglish script config — strict medical accuracy & Character Bible."""

import json
from pathlib import Path

FPS = 30

_BIBLE_PATH = Path(__file__).resolve().parent.parent.parent / "src" / "characters" / "bible.json"
_BIBLE = json.loads(_BIBLE_PATH.read_text(encoding="utf-8"))

CHARACTERS = {
    "narrator": {
        "name": "NARRATOR",
        "color": "#FFD43B",
        "bg": "rgba(15, 23, 42, 0.90)",
        "gemini_voice": "Orus",
        "elevenlabs_voice_id": "pNInz6obpgDQGcFmaJgB",
        "sarvam_speaker": "abhilash",
        "acting_prompt": "Conversational, clear, educational, confident Indian Hinglish science narrator, warm and natural",
    },
    **{
        cid: {
            "name": spec["name"],
            "color": spec["ui"]["color"],
            "bg": spec["ui"]["bg"],
            "gemini_voice": spec["voice"]["geminiVoice"],
            "elevenlabs_voice_id": spec["voice"]["elevenlabsVoiceId"],
            "sarvam_speaker": spec["voice"]["sarvamSpeaker"],
            "acting_prompt": spec["voice"]["actingPrompt"],
        }
        for cid, spec in _BIBLE["characters"].items()
        if cid in ("chai", "iron", "nimbu", "rbc")
    },
}

# Exact 7 scenes (target 40–43 seconds total) with verbatim Section 4 captions and phonetic Devanagari tts_text
SCENES = [
    {
        "id": 1,
        "target_start": 0.0,
        "target_end": 4.2,
        "char": "narrator",
        "direction": "Conversational intriguing hook with gentle curiosity, clear pacing",
        "tts_text": "खाने के साथ चाय? इससे प्लांट-बेस्ड आयरन का एब्ज़ॉर्प्शन कम हो सकता है!",
        "caption_text": "Khaane ke saath chai? Isse plant-based iron ka absorption kam ho sakta hai!",
    },
    {
        "id": 2,
        "target_start": 4.2,
        "target_end": 11.0,
        "char": "chai",
        "direction": "Playful, confident, cheeky explanation of tea polyphenols and tannins",
        "tts_text": "चाय के पॉलीफेनॉल्स, जिनमें टैनिन्स भी होते हैं, इंटेस्टाइन में नॉन-हीम आयरन से बाइंड कर सकते हैं।",
        "caption_text": "Chai ke polyphenols, jinmein tannins bhi hote hain, intestine mein non-heme iron se bind kar sakte hain.",
    },
    {
        "id": 3,
        "target_start": 11.0,
        "target_end": 17.0,
        "char": "iron",
        "direction": "Serious, friendly, informative tone showcasing plant and fortified iron sources",
        "tts_text": "यह आयरन दाल, चना, राजमा, बीन्स और लीफी ग्रीन्स जैसे फूड्स में मिलता है।",
        "caption_text": "Yeh iron dal, chana, rajma, beans aur leafy greens jaise foods mein milta hai.",
    },
    {
        "id": 4,
        "target_start": 17.0,
        "target_end": 24.2,
        "char": "narrator",
        "direction": "Clear, reassuring, medically accurate explanation of small intestine absorption",
        "tts_text": "आयरन एब्ज़ॉर्ब होता है स्मॉल इंटेस्टाइन के शुरुआती हिस्सों में। चाय ब्लडस्ट्रीम को स्लो या रेड ब्लड सेल्स को ब्लॉक नहीं करती।",
        "caption_text": "Iron absorb hota hai small intestine ke shuruati hisson mein. Chai bloodstream ko slow ya red blood cells ko block nahi karti.",
    },
    {
        "id": 5,
        "target_start": 24.2,
        "target_end": 30.2,
        "char": "nimbu",
        "direction": "Energetic, positive, uplifting female voice highlighting Vitamin C foods",
        "tts_text": "मील के साथ आंवला, अमरूद, नींबू या संतरा जैसे विटामिन सी फूड्स नॉन-हीम आयरन एब्ज़ॉर्प्शन इम्प्रूव करते हैं।",
        "caption_text": "Meal ke saath amla, amrood, nimbu ya santra jaise Vitamin C foods non-heme iron absorption improve karte hain.",
    },
    {
        "id": 6,
        "target_start": 30.2,
        "target_end": 36.4,
        "char": "narrator",
        "direction": "Calm, practical guidance for people with low iron or higher risk",
        "tts_text": "अगर आयरन की कमी है या रिस्क है, चाय को आयरन-रिच मील से अलग रखें। लगभग एक घंटे का गैप मदद कर सकता है।",
        "caption_text": "Agar iron ki kami hai ya risk hai, chai ko iron-rich meal se alag rakhein. Lagbhag ek ghante ka gap madad kar sakta hai.",
    },
    {
        "id": 7,
        "target_start": 36.4,
        "target_end": 42.0,
        "char": "narrator",
        "direction": "Warm, smiling, reassuring sign-off",
        "tts_text": "हर किसी को चाय छोड़ने की ज़रूरत नहीं। बस टाइमिंग का ध्यान रखें!",
        "caption_text": "Har kisi ko chai chhodne ki zaroorat nahi. Bas timing ka dhyan rakhein!",
    },
]

# Yellow (#FFD43B) highlights for important educational words per Section 6
HIGHLIGHTS = {
    "chai": "#FFD43B",
    "plant-based": "#FFD43B",
    "iron": "#FFD43B",
    "absorption": "#FFD43B",
    "polyphenols": "#FFD43B",
    "tannins": "#FFD43B",
    "non-heme": "#FFD43B",
    "bind": "#FFD43B",
    "dal": "#FFD43B",
    "chana": "#FFD43B",
    "rajma": "#FFD43B",
    "beans": "#FFD43B",
    "leafy": "#FFD43B",
    "greens": "#FFD43B",
    "small": "#FFD43B",
    "intestine": "#FFD43B",
    "bloodstream": "#FFD43B",
    "red": "#FFD43B",
    "blood": "#FFD43B",
    "cells": "#FFD43B",
    "amla": "#FFD43B",
    "amrood": "#FFD43B",
    "nimbu": "#FFD43B",
    "santra": "#FFD43B",
    "vitamin": "#FFD43B",
    "c": "#FFD43B",
    "improve": "#FFD43B",
    "ek": "#FFD43B",
    "ghante": "#FFD43B",
    "gap": "#FFD43B",
    "timing": "#FFD43B",
    "dhyan": "#FFD43B",
}
