"""Version 7 Bollywood + Tom & Jerry + Meme Comedy Script Config.

Zero narrator lecture — 100% character-driven dialogue across Chai, Iron, Vitamin C, and RBC,
strictly preserving all 12 medical/scientific accuracy rules inside a 40-43s YouTube Short.
"""

import json
from pathlib import Path

FPS = 30

_BIBLE_PATH = Path(__file__).resolve().parent.parent.parent / "src" / "characters" / "bible.json"
_BIBLE = json.loads(_BIBLE_PATH.read_text(encoding="utf-8"))

CHARACTERS = {
    "chai": {
        "name": "CHAI",
        "color": "#F59E0B",
        "bg": "rgba(120, 53, 15, 0.92)",
        "gemini_voice": "Algenib",
        "acting_prompt": "Deep, playful, overconfident Mumbai tapori villain swag, cheeky smirk in voice, punchy Bollywood delivery",
    },
    "iron": {
        "name": "IRON",
        "color": "#E2E8F0",
        "bg": "rgba(51, 65, 85, 0.92)",
        "gemini_voice": "Puck",
        "acting_prompt": "Energetic, frustrated, relatable hardworking underdog male voice, comical exasperation",
    },
    "nimbu": {
        "name": "VITAMIN C",
        "color": "#FFD43B",
        "bg": "rgba(21, 128, 61, 0.92)",
        "gemini_voice": "Zephyr",
        "acting_prompt": "High-energy, overdramatic, charismatic Bollywood superhero entrance voice, upbeat and heroic",
    },
    "rbc": {
        "name": "RBC",
        "color": "#FB7185",
        "bg": "rgba(159, 18, 57, 0.92)",
        "gemini_voice": "Aoede",
        "acting_prompt": "Curious, slightly clueless, expressive comic sidekick breaking the 4th wall",
    },
}

# 12 punchy Hinglish comedy lines across 7 storyboard scenes (target 41.5-42.5s total)
SCENES = [
    # Scene 1 (0-5s): Chai's grand swagger entry, bumps hardworking Iron
    {
        "scene": 1,
        "target_start": 0.0,
        "target_end": 5.2,
        "lines": [
            {
                "char": "chai",
                "gap": 0.15,
                "direction": "Mumbai tapori swagger strut, cocky grin",
                "tts_text": "सुबह हो या शाम, सबको मेरी ही तलब है! अपुन के आगे सब फीका है!",
                "caption_text": "Subah ho ya shaam, sabko meri hi talab hai! Apun ke aage sab fika hai!",
            },
            {
                "char": "iron",
                "gap": 0.12,
                "direction": "Annoyed comedic exasperation after getting bumped",
                "tts_text": "ओए! हर जगह तेरा ही ड्रामा क्यों?",
                "caption_text": "Oye! Har jagah tera hi drama kyun?",
            },
        ],
    },
    # Scene 2 (5-11s): Chai's Secret (polyphenols) + confused RBC 4th-wall reaction
    {
        "scene": 2,
        "target_start": 5.2,
        "target_end": 11.2,
        "lines": [
            {
                "char": "chai",
                "gap": 0.14,
                "direction": "Smug sarcastic villain brag",
                "tts_text": "मेरे पॉलीफेनॉल्स नॉन-हीम आयरन का एब्ज़ॉर्प्शन कम कर सकते हैं!",
                "caption_text": "Mere polyphenols non-heme iron ka absorption kam kar sakte hain!",
            },
            {
                "char": "rbc",
                "gap": 0.12,
                "direction": "Clueless comic 4th-wall eyebrow raise",
                "tts_text": "हैं?! ये चाय सब रोक रही है क्या?",
                "caption_text": "Hein?! Yeh chai sab rok rahi hai kya?",
            },
        ],
    },
    # Scene 3 (11-17s): Where Iron comes from (dal, chana, rajma, beans, leafy greens, fortified foods)
    {
        "scene": 3,
        "target_start": 11.2,
        "target_end": 17.2,
        "lines": [
            {
                "char": "iron",
                "gap": 0.14,
                "direction": "Proud presentation turning into comical frustration at Chai photobombing",
                "tts_text": "मैं दाल, चना, राजमा, बीन्स और लीफी ग्रीन्स में मिलता हूँ… भाई, मुझे भी काम करने दे!",
                "caption_text": "Main dal, chana, rajma, beans aur leafy greens mein milta hoon… bhai, mujhe bhi kaam karne de!",
            },
        ],
    },
    # Scene 4 (17-23s): The Small-Intestine Absorption Twist (no RBC/bloodstream block!)
    {
        "scene": 4,
        "target_start": 17.2,
        "target_end": 23.2,
        "lines": [
            {
                "char": "rbc",
                "gap": 0.12,
                "direction": "Cheerful reassuring sidekick cruise in healthy bloodstream",
                "tts_text": "रिलैक्स बॉस! चाय ब्लडस्ट्रीम या आरबीसी ब्लॉक नहीं करती!",
                "caption_text": "Relax boss! Chai bloodstream ya RBC block nahi karti!",
            },
            {
                "char": "iron",
                "gap": 0.10,
                "direction": "Pleading comic urgency",
                "tts_text": "हाँ, पर स्मॉल इंटेस्टाइन में जो अवेलेबल है, उसे एब्ज़ॉर्ब तो होने दे!",
                "caption_text": "Haan, par small intestine mein jo available hai, use absorb toh hone de!",
            },
        ],
    },
    # Scene 5 (23-30s): Vitamin C Superhero Landing -> Chai gets roasted
    {
        "scene": 5,
        "target_start": 23.2,
        "target_end": 30.0,
        "lines": [
            {
                "char": "nimbu",
                "gap": 0.14,
                "direction": "Dramatic Bollywood superhero landing, high energy!",
                "tts_text": "विटामिन सी की एंट्री हो गई, बॉस! नींबू, आंवला, अमरूद आयरन एब्ज़ॉर्प्शन इम्प्रूव करते हैं!",
                "caption_text": "Vitamin C ki entry ho gayi, boss! Nimbu, amla, amrood iron absorption improve karte hain!",
            },
            {
                "char": "chai",
                "gap": 0.10,
                "direction": "Shocked, dramatic outraged reaction",
                "tts_text": "ये तो चीटिंग है, भाई!",
                "caption_text": "Yeh toh cheating hai, bhai!",
            },
        ],
    },
    # Scene 6 (30-36.5s): One-Hour Gap Clock Stand-off
    {
        "scene": 6,
        "target_start": 30.0,
        "target_end": 36.5,
        "lines": [
            {
                "char": "iron",
                "gap": 0.14,
                "direction": "Firm, practical comic warning pointing at clock",
                "tts_text": "लो आयरन या रिस्क हो, तो मील के साथ चाय मत पीना! लगभग एक घंटे का गैप!",
                "caption_text": "Low iron ya risk ho, toh meal ke saath chai mat peena! Lagbhag ek ghante ka gap!",
            },
            {
                "char": "chai",
                "gap": 0.10,
                "direction": "Playful impatient shrug",
                "tts_text": "इतना तो वेट कर ही सकता है!",
                "caption_text": "Itna toh wait kar hi sakta hai!",
            },
        ],
    },
    # Scene 7 (36.5-42.0s): Bollywood Buddy Ending Punchline
    {
        "scene": 7,
        "target_start": 36.5,
        "target_end": 42.0,
        "lines": [
            {
                "char": "chai",
                "gap": 0.12,
                "direction": "Cheeky smiling wink",
                "tts_text": "ठीक है बॉस, सबको चाय छोड़नी नहीं है…",
                "caption_text": "Theek hai boss, sabko chai chhodni nahi hai…",
            },
            {
                "char": "iron",
                "gap": 0.08,
                "direction": "Triumphant funny Bollywood punchline",
                "tts_text": "बस टाइमिंग सही रखनी है!",
                "caption_text": "bas timing sahi rakhni hai!",
            },
        ],
    },
]

HIGHLIGHTS = {
    "chai": "#FFD43B", "fika": "#FFD43B", "drama": "#FFD43B",
    "polyphenols": "#FFD43B", "non-heme": "#FFD43B", "iron": "#FFD43B", "absorption": "#FFD43B",
    "dal": "#FFD43B", "chana": "#FFD43B", "rajma": "#FFD43B", "beans": "#FFD43B", "leafy": "#FFD43B", "greens": "#FFD43B",
    "bloodstream": "#FFD43B", "rbc": "#FFD43B", "small": "#FFD43B", "intestine": "#FFD43B",
    "vitamin": "#FFD43B", "c": "#FFD43B", "entry": "#FFD43B", "nimbu": "#FFD43B", "amla": "#FFD43B", "amrood": "#FFD43B", "improve": "#FFD43B",
    "cheating": "#FFD43B", "low": "#FFD43B", "ek": "#FFD43B", "ghante": "#FFD43B", "gap": "#FFD43B",
    "timing": "#FFD43B", "sahi": "#FFD43B",
}
