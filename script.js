
(() => {

  function init() {

    const $ = id => document.getElementById(id);

    const scanScreen = $("scanScreen");
    const balloonScreen = $("balloonScreen");
    const inviteScreen = $("inviteScreen");

    const scanner = $("scanner");
    const fill = $("progressFill");
    const status = $("scanStatus");
    const hint = $("scanHint");

    const choices = [
      ...document.querySelectorAll(".balloon-choice")
    ];

    const confetti = $("confetti");

    let phase = "scan";
    let active = false;
    let frame = 0;
    let start = 0;
    let audioContext;

    const duration = 3000;

    // FOTOGRAFÍA

    const photo = $("eventPhoto");
    const photoPlaceholder = $("photoPlaceholder");

    function showPhoto() {

      if (photo.naturalWidth > 0) {

        photo.hidden = false;
        photoPlaceholder.hidden = true;

      }

    }

    photo.addEventListener("load", showPhoto);

    photo.addEventListener("error", () => {

      photo.hidden = true;
      photoPlaceholder.hidden = false;

    });

    if (photo.complete) {
      showPhoto();
    }

    // CAMBIAR DE PANTALLA

    function show(screen) {

      [
        scanScreen,
        balloonScreen,
        inviteScreen
      ].forEach(el => {

        el.hidden = el !== screen;

      });

      window.scrollTo(0, 0);

    }

    // PORCENTAJE DEL ESCÁNER

    function setProgress(p) {

      const n = Math.floor(p);

      fill.style.width = n + "%";

      fill.parentElement.setAttribute(
        "aria-valuenow", n
      );

      status.textContent = n + " %";

    }

    // ACTIVAR EFECTOS DE SONIDO

    function unlockAudio() {

      try {

        const Audio = window.AudioContext ||
          window.webkitAudioContext;

        if (!Audio) return;

        if (!audioContext) {
          audioContext = new Audio();
        }

        if (audioContext.state === "suspended") {
          audioContext.resume().catch(() => {});
        }

      } catch (_) {}

    }

    // SONIDO DE ACCESO CONCEDIDO

    function chime(notes) {

      if (!audioContext ||
          audioContext.state !== "running") return;

      try {

        notes.forEach((freq, i) => {

          const oscillator =
            audioContext.createOscillator();

          const gain = audioContext.createGain();

          const t =
            audioContext.currentTime + i * .12;

          oscillator.type = "sine";

          oscillator.frequency.value = freq;

          gain.gain.setValueAtTime(.001, t);

          gain.gain.exponentialRampToValueAtTime(
            .06, t + .025
          );

          gain.gain.exponentialRampToValueAtTime(
            .001, t + .24
          );

          oscillator.connect(gain);
          gain.connect(audioContext.destination);

          oscillator.start(t);
          oscillator.stop(t + .26);

        });

      } catch (_) {}

    }

    // SONIDO DE EXPLOSIÓN

    function popSound() {

      if (!audioContext ||
          audioContext.state !== "running") return;

      try {

        const ctx = audioContext;

        const buffer = ctx.createBuffer(
          1,
          Math.floor(ctx.sampleRate * .16),
          ctx.sampleRate
        );

        const data = buffer.getChannelData(0);

        for (let i = 0; i < data.length; i++) {

          data[i] =
            (Math.random() * 2 - 1) *
            Math.pow(1 - i / data.length, 3) * .2;

        }

        const source = ctx.createBufferSource();

        source.buffer = buffer;

        source.connect(ctx.destination);

        source.start();

      } catch (_) {}

    }

    // COMENZAR ESCANEO

    function begin() {

      if (phase !== "scan" || active) return;

      unlockAudio();

      active = true;

      start = performance.now();

      scanner.classList.add("scanning");

      hint.textContent = "No levantes tu dedo…";

      function tick(now) {

        if (!active) return;

        const p = Math.min(
          100,
          (now - start) * 100 / duration
        );

        setProgress(p);

        if (p >= 100) {

          complete();

        } else {

          frame = requestAnimationFrame(tick);

        }

      }

      frame = requestAnimationFrame(tick);

    }

    // CANCELAR SI LEVANTA EL DEDO

    function cancel() {

      if (!active || phase !== "scan") return;

      active = false;

      cancelAnimationFrame(frame);

      scanner.classList.remove("scanning");

      setProgress(0);

      hint.textContent =
        "Mantén tu dedo sobre la huella durante 3 segundos.";

    }

    // ACCESO CONCEDIDO

    function complete() {

      active = false;

      phase = "unlocked";

      cancelAnimationFrame(frame);

      setProgress(100);

      scanner.classList.remove("scanning");

      scanner.classList.add("done");

      status.textContent = "¡Acceso concedido!";

      hint.textContent = "Una sorpresa te espera…";

      try {

        if (navigator.vibrate) {
          navigator.vibrate(65);
        }

      } catch (_) {}

      chime([523.25, 659.25, 783.99]);

      setTimeout(() => {

        phase = "balloons";

        show(balloonScreen);

        choices[0].focus({ preventScroll: true });

      }, 950);

    }

    // DETECTAR DEDO O RATÓN

    scanner.addEventListener("pointerdown", e => {

      if (e.button !== 0 || !e.isPrimary) return;

      e.preventDefault();

      try {

        scanner.setPointerCapture(e.pointerId);

      } catch (_) {}

      begin();

    });

    [
      "pointerup",
      "pointercancel",
      "lostpointercapture"
    ].forEach(event => {

      scanner.addEventListener(event, cancel);

    });

    scanner.addEventListener("contextmenu", e => {

      e.preventDefault();

    });

    // ACCESIBILIDAD CON TECLADO

    scanner.addEventListener("keydown", e => {

      if (e.key === " " || e.key === "Enter") {

        e.preventDefault();

        if (!e.repeat) begin();

      }

    });

    scanner.addEventListener("keyup", e => {

      if (e.key === " " || e.key === "Enter") {

        e.preventDefault();

        cancel();

      }

    });

    scanner.addEventListener("click", e => {

      if (e.detail === 0 &&
          phase === "scan" &&
          !active) {

        begin();

      }

    });

    window.addEventListener("blur", cancel);

    document.addEventListener(
      "visibilitychange", () => {

        if (document.hidden) cancel();

      }
    );

    // EXPLOSIÓN DE CONFETI

    function burst(x, y, color) {

      const colors = color === "blue"

        ? [
            "#77b7e9",
            "#b4ddff",
            "#e4f5ff",
            "#d8b679",
            "#ffffff"
          ]

        : [
            "#e58db6",
            "#f8b6d3",
            "#ffe7f1",
            "#d8b679",
            "#ffffff"
          ];

      for (let i = 0; i < 75; i++) {

        const piece =
          document.createElement("span");

        piece.className = "confetti-piece";

        const angle =
          Math.random() * Math.PI * 2;

        const speed =
          55 + Math.random() * 250;

        piece.style.left = x + "px";

        piece.style.top = y + "px";

        piece.style.background =
          colors[i % colors.length];

        piece.style.setProperty(
          "--dx",
          Math.cos(angle) * speed + "px"
        );

        piece.style.setProperty(
          "--dy",
          Math.sin(angle) * speed + 100 + "px"
        );

        piece.style.setProperty(
          "--rot",
          (Math.random() * 720 - 360) + "deg"
        );

        confetti.appendChild(piece);

        setTimeout(() => piece.remove(), 1250);

      }

    }

    // REPRODUCTOR DE MÚSICA

    const audio = $("audioTrack");
    const playBtn = $("playBtn");
    const prevBtn = $("prevBtn");
    const nextBtn = $("nextBtn");
    const progress = $("musicProgress");

    const playIcon = $("playIcon");
    const pauseIcon = $("pauseIcon");

    const equalizer = $("equalizer");
    const audioStatus = $("audioStatus");

    let primeraReproduccion = true;
    let buscarInicio = false;

    // SEGUNDO EN EL QUE COMIENZA LA CANCIÓN

    const inicioMusica = 30;

    // FORMATO DE TIEMPO

    function formatTime(t) {

      if (!Number.isFinite(t)) return "0:00";

      t = Math.max(0, t);

      const minutos = Math.floor(t / 60);

      const segundos = Math.floor(t % 60);

      return minutos + ":" +
        String(segundos).padStart(2, "0");

    }

    // ACTUALIZAR EL REPRODUCTOR

    function updateMusic() {

      $("currentTime").textContent =
        formatTime(audio.currentTime);

      if (Number.isFinite(audio.duration) &&
          audio.duration > 0) {

        const percentage =
          (audio.currentTime / audio.duration) * 100;

        progress.value = percentage;

        progress.style.setProperty(
          "--played", percentage + "%"
        );

        $("totalTime").textContent =
          "−" + formatTime(
            audio.duration - audio.currentTime
          );

      }

    }

    // EMPEZAR DESDE EL SEGUNDO 30

    function seekStart() {

      if (!Number.isFinite(audio.duration)) return;

      audio.currentTime =
        inicioMusica < audio.duration
          ? inicioMusica
          : 0;

      buscarInicio = false;

    }

    audio.addEventListener(
      "loadedmetadata", () => {

        if (buscarInicio) seekStart();

        updateMusic();

      }
    );

    // REPRODUCIR MÚSICA

    function reproducir() {

      audioStatus.hidden = true;

      if (primeraReproduccion) {

        buscarInicio = true;

        if (audio.readyState >= 1) {
          seekStart();
        }

      }

      audio.play().then(() => {

        primeraReproduccion = false;

        audioStatus.hidden = true;

      }).catch(() => {

        audioStatus.hidden = false;

        audioStatus.textContent =
          "Pulsa reproducir. Si no suena, comprueba el archivo MP3.";

      });

    }

    // BOTÓN PLAY Y PAUSA

    playBtn.addEventListener("click", () => {

      if (audio.paused) {

        reproducir();

      } else {

        audio.pause();

      }

    });

    audio.addEventListener("play", () => {

      playIcon.hidden = true;

      pauseIcon.hidden = false;

      equalizer.classList.add("playing");

      playBtn.setAttribute(
        "aria-label", "Pausar"
      );

    });

    audio.addEventListener("pause", () => {

      playIcon.hidden = false;

      pauseIcon.hidden = true;

      equalizer.classList.remove("playing");

      playBtn.setAttribute(
        "aria-label", "Reproducir"
      );

    });

    // RETROCEDER 10 SEGUNDOS

    prevBtn.addEventListener("click", () => {

      audio.currentTime = Math.max(
        0,
        audio.currentTime - 10
      );

      updateMusic();

    });

    // ADELANTAR 10 SEGUNDOS

    nextBtn.addEventListener("click", () => {

      if (Number.isFinite(audio.duration)) {

        audio.currentTime = Math.min(
          audio.duration,
          audio.currentTime + 10
        );

      }

      updateMusic();

    });

    // MOVER LA BARRA DE PROGRESO

    progress.addEventListener("input", () => {

      if (Number.isFinite(audio.duration)) {

        audio.currentTime =
          (progress.value / 100) * audio.duration;

        updateMusic();

      }

    });

    audio.addEventListener(
      "timeupdate", updateMusic
    );

    audio.addEventListener(
      "durationchange", updateMusic
    );

    audio.addEventListener("error", () => {

      audioStatus.hidden = false;

      audioStatus.textContent =
        "La música todavía no está disponible. Comprueba el enlace del MP3.";

    });

    // SELECCIONAR GLOBO

    choices.forEach(button => {

      button.addEventListener("click", () => {

        if (phase !== "balloons") return;

        phase = "popping";

        unlockAudio();

        const color = button.dataset.color;

        const rect = button
          .querySelector(".balloon")
          .getBoundingClientRect();

        choices.forEach(b => {

          b.disabled = true;

          if (b !== button) {
            b.classList.add("dim");
          }

        });

        button.classList.add("popped");

        burst(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          color
        );

        popSound();

        // INICIAR LA MÚSICA AL TOCAR EL GLOBO

        reproducir();

        $("balloonHint").textContent =
          color === "blue"
            ? "¡Team príncipe! 💙"
            : "¡Team princesa! 🩷";

        $("team").textContent =
          color === "blue"
            ? "Tu predicción: príncipe 💙"
            : "Tu predicción: princesa 🩷";

        setTimeout(() => {

          phase = "invite";

          show(inviteScreen);

        }, 850);

      });

    });

    // CUENTA REGRESIVA

    const target = new Date(
      "2027-01-02T19:00:00-05:00"
    ).getTime();

    function updateCountdown() {

      const seconds = Math.max(
        0,
        Math.floor((target - Date.now()) / 1000)
      );

      const vals = {

        days: Math.floor(seconds / 86400),

        hours: Math.floor(seconds % 86400 / 3600),

        minutes: Math.floor(seconds % 3600 / 60),

        seconds: seconds % 60

      };

      for (const key in vals) {

        $(key).textContent =
          String(vals[key]).padStart(2, "0");

      }

      if (seconds === 0) {

        $("countTitle").textContent =
          "¡LLEGÓ EL GRAN DÍA!";

      }

    }

    updateCountdown();

    setInterval(updateCountdown, 1000);

    // VOLVER AL INICIO

    $("replay").addEventListener("click", () => {

      phase = "scan";

      active = false;

      cancelAnimationFrame(frame);

      scanner.classList.remove(
        "done", "scanning"
      );

      setProgress(0);

      hint.textContent =
        "Mantén tu dedo sobre la huella durante 3 segundos.";

      $("balloonHint").textContent =
        "Tu elección es solo una predicción.";

      choices.forEach(b => {

        b.disabled = false;

        b.classList.remove("popped", "dim");

      });

      confetti.replaceChildren();

      // REINICIAR MÚSICA

      audio.pause();

      primeraReproduccion = true;

      buscarInicio = false;

      if (audio.readyState >= 1) {

        audio.currentTime = 0;

      }

      updateMusic();

      show(scanScreen);

      scanner.focus({ preventScroll: true });

    });

  }

  // INICIAR CUANDO CARGUE LA PÁGINA

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      init,
      { once: true }
    );

  } else {

    init();

  }

})();