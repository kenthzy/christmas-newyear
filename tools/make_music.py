"""Generate an 8-bit chiptune of "We Wish You a Merry Christmas" (public domain).
Pure Python (no numpy). Writes a 16-bit mono WAV; convert with afconvert.
Usage: python3 make_music.py out.wav
"""
import math, random, struct, sys, wave

SR = 22050
BPM = 168
BEAT = 60 / BPM

NOTE = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}

def freq(n):
    name, octv = n[:-1], int(n[-1])
    midi = 12 * (octv + 1) + NOTE[name]
    return 440 * 2 ** ((midi - 69) / 12)

q, e, h = 1, 0.5, 2  # quarter / eighth / half (in beats)

# ---- melody (G major, 3/4) ----
verse = [
    ("D4", q),
    ("G4", q), ("G4", e), ("A4", e), ("G4", e), ("F#4", e),
    ("E4", q), ("E4", q), ("E4", q),
    ("A4", q), ("A4", e), ("B4", e), ("A4", e), ("G4", e),
    ("F#4", q), ("D4", q), ("D4", q),
    ("B4", q), ("B4", e), ("C5", e), ("B4", e), ("A4", e),
    ("G4", q), ("E4", q), ("D4", e), ("D4", e),
    ("E4", q), ("A4", q), ("F#4", q),
    ("G4", h), ("D4", q),
]
chorus = [
    ("G4", q), ("G4", q), ("G4", q),
    ("F#4", h), ("F#4", q),
    ("G4", q), ("F#4", q), ("E4", q),
    ("D4", h), ("A4", q),
    ("B4", q), ("A4", q), ("G4", q),
    ("D5", q), ("D4", q), ("D4", e), ("D4", e),
    ("E4", q), ("A4", q), ("F#4", q),
    ("G4", h + q),
]
# bass roots per 3/4 measure (after the 1-beat pickup)
verse_bass = ["G2", "C3", "A2", "D3", "B2", "E2", "C3|D3", "G2"]
chorus_bass = ["G2", "D3", "A2", "D3", "G2", "B2", "C3|D3", "G2"]

def fifth(n):
    f = freq(n) * 1.5
    return f

def render():
    melody = verse + chorus
    bass = verse_bass + chorus_bass
    total_beats = sum(d for _, d in melody)
    n = int(total_beats * BEAT * SR)  # exact length = seamless loop
    buf = [0.0] * n

    # lead: 25% duty square, staccato, quick decay + slight vibrato on long notes
    t = 0.0
    for name, dur in melody:
        f = freq(name)
        start = int(t * BEAT * SR)
        length = int(dur * BEAT * SR * 0.88)
        period = SR / f
        for i in range(length):
            env = 0.9 * math.exp(-1.8 * i / SR) if dur < 2 else 0.9 * math.exp(-0.9 * i / SR)
            vib = 1 + (0.006 * math.sin(2 * math.pi * 6 * i / SR) if i > SR * 0.25 else 0)
            phase = (i * vib / period) % 1
            buf[start + i] += (0.22 if phase < 0.25 else -0.22) * env
        t += dur

    # bass: triangle "oom-pah-pah" (root, fifth, fifth), starting after pickup beat
    for m, roots in enumerate(bass):
        parts = roots.split("|")
        for beat in range(3):
            root = parts[0] if (len(parts) == 1 or beat < 2) else parts[1]
            f = freq(root) if beat == 0 or (len(parts) > 1 and beat == 2) else fifth(root)
            start = int((1 + m * 3 + beat) * BEAT * SR)
            length = int(BEAT * SR * 0.7)
            period = SR / f
            for i in range(length):
                if start + i >= n: break
                p = (i / period) % 1
                tri = 4 * p - 1 if p < 0.5 else 3 - 4 * p
                # 4-bit quantize triangle, NES style
                tri = round(tri * 7.5) / 7.5
                buf[start + i] += tri * 0.18 * (1 - i / length) ** 0.5

    # noise hi-hat on every beat, accent on beat 1
    rnd = random.Random(7)
    beats = int(total_beats)
    for b in range(1, beats):
        start = int(b * BEAT * SR)
        accent = 1.0 if (b - 1) % 3 == 0 else 0.55
        length = int(0.04 * SR)
        val = 0
        for i in range(length):
            if i % 3 == 0:
                val = rnd.choice((-1, 1))
            if start + i < n:
                buf[start + i] += val * 0.06 * accent * (1 - i / length)

    peak = max(abs(x) for x in buf) or 1
    return [x / peak * 0.85 for x in buf]

def main(out):
    samples = render()
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(s * 32767)) for s in samples))
    print(f"wrote {out}: {len(samples)/SR:.1f}s")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "christmas.wav")
