/* =========================================================
   8-BIT CHRISTMAS TICKET: app logic
   ========================================================= */
(() => {
  const $ = (id) => document.getElementById(id);

  const screens = {
    ticket: $("ticket-screen"),
    paper: $("paper-screen"),
    nope: $("nope-screen"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let current = null;     // current friend object
  let typingTimer = null; // typewriter interval
  let typingDone = false;

  /* ---------------- routing ---------------- */
  function getKey() {
    // supports  #/KEY  and  #KEY
    return decodeURIComponent(location.hash.replace(/^#\/?/, "")).trim();
  }

  function show(name) {
    Object.entries(screens).forEach(([k, el]) => (el.hidden = k !== name));
    window.scrollTo(0, 0);
  }

  function route() {
    const key = getKey();
    const friend = Object.prototype.hasOwnProperty.call(FRIENDS, key) ? FRIENDS[key] : null;
    stopTyping();

    if (!friend) {
      current = null;
      document.title = "🔒 Ticket not found";
      snow.start();
      show("nope");
      return;
    }

    current = friend;
    document.title = `🎟️ A Ticket For ${friend.name}`;
    showTicket();
  }

  /* ---------------- ticket screen ---------------- */
  function showTicket() {
    const t = $("ticket");
    t.classList.remove("breaking");
    $("ticket-name").textContent = current.name.toUpperCase();
    // random per-friend ticket number (configured in friends.js)
    $("ticket-no").textContent =
      current.ticketNo || String(Math.floor(100 + Math.random() * 900));
    snow.start();
    show("ticket");
  }

  $("ticket").addEventListener("click", () => {
    const t = $("ticket");
    if (t.classList.contains("breaking")) return;
    t.classList.add("breaking");
    setTimeout(showPaper, reduceMotion ? 50 : 1000);
  });

  /* ---------------- paper screen ---------------- */
  function showPaper() {
    const paper = $("paper");
    const note = $("note");
    const sig = $("signature");
    const btn = $("song-btn");
    const back = $("back-btn");

    $("paper-name").textContent = current.name.toUpperCase();
    note.textContent = "";
    sig.textContent = typeof SIGNATURE === "string" ? SIGNATURE : "";
    sig.classList.remove("show");
    btn.classList.remove("show");
    back.classList.remove("show");
    $("skip-hint").hidden = false;

    btn.href = current.song?.url || "#";
    $("song-title").textContent = current.song?.title || "";

    paper.classList.remove("unroll");
    void paper.offsetWidth; // restart animation
    paper.classList.add("unroll");

    show("paper");
    setTimeout(() => typeNote(current.note || ""), reduceMotion ? 0 : 900);
  }

  function typeNote(text) {
    const note = $("note");
    const chars = Array.from(text); // emoji-safe
    let i = 0;
    typingDone = false;

    if (reduceMotion) return finishTyping(text);

    note.classList.add("typing");
    typingTimer = setInterval(() => {
      // type a little faster on long notes
      const step = chars.length > 400 ? 2 : 1;
      i += step;
      note.textContent = chars.slice(0, i).join("");
      if (i >= chars.length) finishTyping(text);
    }, 32);
  }

  function stopTyping() {
    clearInterval(typingTimer);
    typingTimer = null;
  }

  function finishTyping(text) {
    stopTyping();
    if (typingDone) return;
    typingDone = true;
    const note = $("note");
    note.textContent = text;
    note.classList.remove("typing");
    $("skip-hint").hidden = true;
    $("signature").classList.add("show");
    setTimeout(() => {
      $("song-btn").classList.add("show");
      $("back-btn").classList.add("show");
    }, reduceMotion ? 0 : 350);
  }

  // tap the paper to skip the typewriter
  $("paper").addEventListener("click", () => {
    if (current && !typingDone && typingTimer) finishTyping(current.note || "");
  });

  $("back-btn").addEventListener("click", showTicket);

  /* ---------------- 8-bit background music ---------------- */
  const music = (() => {
    const audio = $("bgm");
    const btn = $("music-btn");
    audio.volume = 0.5;
    let wanted = false;  // should music be playing?
    let touched = false; // has the user (or ticket tap) ever controlled it?

    function render(on) {
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-pressed", String(on));
      $("music-state").textContent = on ? "ON" : "OFF";
    }

    function play() {
      wanted = touched = true;
      // mobile browsers only allow play() inside a tap, so this is called from click handlers
      audio.play().then(() => render(true)).catch(() => render(false));
    }

    function pause(remember = true) {
      if (remember) { wanted = false; touched = true; }
      audio.pause();
      render(false);
    }

    btn.addEventListener("click", () => (audio.paused ? play() : pause()));

    // pause when the app goes to the background, resume when it comes back
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { audio.pause(); render(false); }
      else if (wanted) audio.play().then(() => render(true)).catch(() => {});
    });

    return { play, pause, get started() { return touched; } };
  })();

  // start the music with the first ticket tap
  $("ticket").addEventListener("click", () => {
    if (!music.started) music.play();
  });

  // going to listen to "their" song: stop the Christmas tune so they don't overlap
  $("song-btn").addEventListener("click", () => music.pause());

  /* ---------------- pixel snow (ticket only) ---------------- */
  const snow = (() => {
    const canvas = $("snow");
    const ctx = canvas.getContext("2d");
    const PX = 4; // render at 1/4 resolution, then upscale = chunky pixels
    let w, h, flakes = [], raf = null, last = 0;

    function resize() {
      w = canvas.width = Math.ceil(window.innerWidth / PX);
      h = canvas.height = Math.ceil(window.innerHeight / PX);
      const count = Math.round((w * h) / 90);
      flakes = Array.from({ length: count }, () => newFlake(true));
    }

    function newFlake(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -2,
        s: Math.random() < 0.25 ? 2 : 1,          // size in big pixels
        v: 0.15 + Math.random() * 0.35,           // fall speed
        d: Math.random() * Math.PI * 2,           // drift phase
      };
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (t - last < 66) return; // ~15fps for retro feel
      last = t;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      for (const f of flakes) {
        f.y += f.v * 2;
        f.d += 0.05;
        const x = Math.round(f.x + Math.sin(f.d) * 1.5);
        ctx.globalAlpha = f.s === 2 ? 0.95 : 0.7;
        ctx.fillRect(x, Math.round(f.y), f.s, f.s);
        if (f.y > h + 2) Object.assign(f, newFlake(false));
      }
    }

    window.addEventListener("resize", resize);
    resize();

    return {
      start() {
        canvas.classList.remove("off");
        if (reduceMotion || raf) return;
        raf = requestAnimationFrame(frame);
      },
      stop() {
        canvas.classList.add("off");
        setTimeout(() => {
          if (canvas.classList.contains("off") && raf) {
            cancelAnimationFrame(raf);
            raf = null;
            ctx.clearRect(0, 0, w, h);
          }
        }, 700);
      },
    };
  })();

  window.addEventListener("hashchange", route);
  route();
})();
