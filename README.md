# 🎟️ 8-Bit Christmas Tickets for Regie, Sam & Azzy

A tiny pixel-art website. Each friend opens **their own secret link**, sees a golden ticket, taps it, and gets a personal note from Kenneth plus a song.

## 🔗 The 3 links
Replace `YOUR-SITE` with your real address after deploying:

| Friend | Link |
|---|---|
| Regie | `https://YOUR-SITE/#/puv2zqRClC` |
| Sam   | `https://YOUR-SITE/#/HfSQEMTvTD` |
| Azzy  | `https://YOUR-SITE/#/P5aB1kiG3o` |

Send each friend **only their own link**. Any other link shows "TICKET NOT FOUND".

## ✏️ Edit notes & songs
Open **`js/friends.js`** and change:
- `note`: your message (write between the backticks; line breaks are kept)
- `song.title`: shown on the button
- `song.url`: a Spotify or YouTube link

`— Kenneth` is added automatically (change `SIGNATURE` at the top if you want).

## 👀 Preview locally
```bash
python3 -m http.server 8000
# open http://localhost:8000/#/puv2zqRClC
```

## 🚀 Deploy (free)
**Netlify Drop (easiest):** go to https://app.netlify.com/drop and drag this whole folder in. You'll get a URL instantly.

**GitHub Pages:** push this folder to a repo, then go to Settings → Pages → Deploy from branch `main` / root.

> Note: the links stop people from *guessing* each other's pages, but all notes are in `js/friends.js`, so someone who digs into the page source could read them.

## 🎵 8-bit background music
- `assets/christmas-8bit.m4a` is a 17-second looping chiptune of **"We Wish You a Merry Christmas"** (public domain). It was generated from scratch by `tools/make_music.py`, so there are no copyright issues.
- It starts when the friend taps the ticket (phones block autoplay before a tap). The **♪ ON/OFF** button in the top-right toggles it.
- It pauses automatically when they tap their song button, or when they leave the app.
- Rebuild or tweak it (tempo, notes) and regenerate:
  ```bash
  python3 tools/make_music.py /tmp/christmas.wav
  afconvert -f m4af -d aac /tmp/christmas.wav assets/christmas-8bit.m4a
  ```
- Want to use your own MP3 instead? Drop it in `assets/` and change the `src` of `<audio id="bgm">` in `index.html`.
