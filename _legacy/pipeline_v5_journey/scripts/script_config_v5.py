"""Version 5 Journey Short script config — shared Character Bible + separated phonetic tts_text & Hinglish caption_text."""

import json
from pathlib import Path

FPS = 30

_BIBLE_PATH = Path(__file__).resolve().parent.parent.parent / "src" / "characters" / "bible.json"
_BIBLE = json.loads(_BIBLE_PATH.read_text(encoding="utf-8"))

CHARACTERS = {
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
}

# 18 Hinglish lines mapped across the 5 Journey beats (phonetic Devanagari tts_text separated from Hinglish caption_text)
SEGMENTS = [
    # Beat 1 (0–5s): Kulhad raise -> whip-pan into translucent torso cutaway with falling sip
    {"beat": 1, "char": "chai", "gap": 0.22, "direction": "Sharp cheeky ambush callout",
     "tts_text": "ओए आयरन!", "caption_text": "Oye Iron!"},
    {"beat": 1, "char": "chai", "gap": 0.10, "direction": "Amused eyebrow-raised challenge",
     "tts_text": "कहाँ घुसा जा रहा है?", "caption_text": "Kahan ghusa ja raha hai?"},
    {"beat": 1, "char": "iron", "gap": 0.12, "direction": "Exasperated, hurried push",
     "tts_text": "भाई, साइड हट!", "caption_text": "Bhai side hat,"},
    {"beat": 1, "char": "iron", "gap": 0.10, "direction": "Urgent superhero mission vibe",
     "tts_text": "बॉडी को एनर्जी और ऑक्सीजन देनी है!", "caption_text": "body ko energy aur oxygen deni hai!"},

    # Beat 2 (5–13s): Amber stream enters stomach pool past Iron capsules at absorption wall
    {"beat": 2, "char": "chai", "gap": 0.15, "direction": "Teasing bouncer brag",
     "tts_text": "खाने के तुरंत बाद मुझे पिया गया है!", "caption_text": "Khane ke turant baad mujhe piya gaya hai!"},
    {"beat": 2, "char": "chai", "gap": 0.10, "direction": "Playfully menacing smirk",
     "tts_text": "मेरे टैनिन्स तुझे यहीं लॉक कर देंगे!", "caption_text": "Mere Tannins tujhe yahin lock kar denge."},
    {"beat": 2, "char": "iron", "gap": 0.12, "direction": "Panicking fast rant",
     "tts_text": "तू मेरा एब्जॉर्प्शन साठ परसेंट तक कम कर देता है, भाई!", "caption_text": "Tu mera absorption 60% tak kam kar deta hai, bhai!"},
    {"beat": 2, "char": "iron", "gap": 0.10, "direction": "Dramatic distressed exclamation",
     "tts_text": "इंसान को थकान होगी!", "caption_text": "Insaan ko thakaan hogi!"},

    # Beat 3 (13–22s): Tannin strands wrap Iron's briefcase -> cut to Bloodstream tube with sluggish RBCs
    {"beat": 3, "char": "chai", "gap": 0.15, "direction": "Carefree cheeky shrug",
     "tts_text": "नॉट माय प्रॉब्लम!", "caption_text": "Not my problem!"},
    {"beat": 3, "char": "chai", "gap": 0.10, "direction": "Smug matter-of-fact swagger",
     "tts_text": "मैं दाल, पालक और रोटी वाले नॉन-हीम आयरन से चिपक जाता हूँ।", "caption_text": "Main dal, palak aur roti wale non-heme iron se chipak jaata hoon."},
    {"beat": 3, "char": "chai", "gap": 0.10, "direction": "Cheeky gloating finish",
     "tts_text": "बॉडी तुझे एब्जॉर्ब ही नहीं कर पाती!", "caption_text": "Body tujhe absorb hi nahi kar paati!"},
    {"beat": 3, "char": "iron", "gap": 0.12, "direction": "Frustrated realization inside bloodstream view",
     "tts_text": "तभी तो इतना हेल्दी खाने के बाद भी लोगों का हीमोग्लोबिन लो रहता है!", "caption_text": "Tabhi toh itna healthy khane ke baad bhi logo ka hemoglobin low rehta hai!"},

    # Beat 4 (22–31s): Nimbu arcs across stomach with citrus burst -> breaks lock -> Iron rushes vessel wall
    {"beat": 4, "char": "nimbu", "gap": 0.15, "direction": "Heroic dynamic entrance",
     "tts_text": "टेंशन मत ले आयरन!", "caption_text": "Tension mat le Iron!"},
    {"beat": 4, "char": "nimbu", "gap": 0.10, "direction": "Sparkling upbeat confidence, female phrasing",
     "tts_text": "खाने में थोड़ा विटामिन सी हो, तो मैं तेरा वीआईपी एंट्री पास बनवा दूंगी!", "caption_text": "Khane mein thoda Vitamin C ho, toh main tera VIP entry pass banwa dungi."},
    {"beat": 4, "char": "iron", "gap": 0.12, "direction": "Triumphant playful warning pointing at Chai",
     "tts_text": "और चाय भाई, तू बस खाने के एक घंटे बाद आया कर!", "caption_text": "Aur Chai bhai, tu bas khane ke 1 ghante baad aaya kar!"},

    # Beat 5 (31–42s): Pull back to clock/kulhad outside; Chai nods; clean 1-hour gap takeaway
    {"beat": 5, "char": "chai", "gap": 0.14, "direction": "Crisp cool nod and handshake snap",
     "tts_text": "डील डन!", "caption_text": "Deal done!"},
    {"beat": 5, "char": "chai", "gap": 0.10, "direction": "Warm winking farewell",
     "tts_text": "एक घंटे बाद मिलते हैं।", "caption_text": "1 ghante baad milte hain…"},
    {"beat": 5, "char": "chai", "gap": 0.10, "direction": "High-energy viral Reels sign-off looking at camera",
     "tts_text": "पर तब तक ये वीडियो उस दोस्त को भेज दो जो खाने के साथ ही चाय पीता है!", "caption_text": "par tab tak ye video us dost ko bhej do jo khane ke saath hi chai peeta hai!"},
]

HIGHLIGHTS = {
    "iron": "#38BDF8", "chai": "#F59E0B", "tannins": "#FF7A18", "lock": "#EF4444",
    "60%": "#EF4444", "energy": "#FFD43B", "oxygen": "#38BDF8", "thakaan": "#EF4444",
    "dal": "#FFD43B", "palak": "#22C55E", "roti": "#FFD43B", "non-heme": "#38BDF8",
    "chipak": "#F59E0B", "hemoglobin": "#EF4444", "low": "#EF4444", "vitamin": "#FFD43B",
    "c": "#FFD43B", "vip": "#FFD43B", "pass": "#22C55E", "1": "#22C55E", "ghante": "#22C55E",
    "deal": "#22C55E", "done": "#22C55E", "dost": "#FFD43B", "bhej": "#38BDF8",
    "tension": "#FFD43B", "nimbu": "#FFD43B", "absorb": "#EF4444", "banwa": "#FFD43B",
    "dungi": "#22C55E",
}
