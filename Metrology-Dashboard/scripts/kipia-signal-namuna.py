"""Hisoblagich testlari uchun namuna qiymatlar: ularni kipia-signal kutubxonasi hisoblaydi.

Faqat namunani yangilash kerak bo'lganda ishlatiladi (sayt ishlashi uchun Python kerak emas):

    pip install kipia-signal==0.2.0
    python scripts/kipia-signal-namuna.py

Natija: artifacts/metrologiya/src/lib/hisob/kipia-signal-namuna.json
"""

import json
import re
from pathlib import Path

import kipia_signal as ks

CHIQISH = Path(__file__).parent.parent / "artifacts/metrologiya/src/lib/hisob/kipia-signal-namuna.json"

HARORATLAR = [-200, -196, -150, -100, -50, -10, -0.5, 0, 0.5, 10, 25.5, 50, 100, 150, 200, 300, 400, 500, 600, 660, 700, 850]
QARSHILIKLAR = [18.52, 25.96, 59.64, 60.26, 80.0, 99.99, 100.0, 100.01, 119.4, 119.7, 138.51, 139.11, 177.04, 283.85, 390.48]
TOKLAR = [0, 3.5, 3.6, 3.61, 3.79, 3.8, 3.81, 3.99, 4, 8, 12, 12.08, 19.99, 20, 20.01, 20.49, 20.5, 20.99, 21, 21.75]
SHKALA = (-50, 150)

natija = {
    "manba": f"kipia-signal {ks.__version__}",
    "rtd": {
        nom: {
            "tdanR": [[t, ks.celsius_to_ohm(t, curve=egri)] for t in HARORATLAR],
            "rdanT": [[r, ks.ohm_to_celsius(r, curve=egri)] for r in QARSHILIKLAR],
        }
        for nom, egri in (("pt385", ks.PtCurve.PT385), ("pt391", ks.PtCurve.PT391))
    },
    "tok": {
        "shkala": SHKALA,
        "qiymatlar": [[i, ks.ma_to_value(i, *SHKALA), str(ks.ne43_status(i))] for i in TOKLAR],
    },
}

# Har juftlik bitta qatorda tursin
matn = re.sub(r"\[\s+([^\[\]]+?)\s+\]", lambda m: "[" + re.sub(r"\s+", " ", m[1]) + "]", json.dumps(natija, indent=1))
CHIQISH.write_text(matn + "\n", encoding="utf-8", newline="\n")
print(CHIQISH)
