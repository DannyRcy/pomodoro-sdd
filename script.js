(() => {
  "use strict";

  const WORK_SECONDS = 1500;
  const SHORT_BREAK_SECONDS = 300;
  const UPDATE_PERIOD_MS = 250;
  const FEEDBACK_DURATION_MS = 3000;
  const TITLE = "Pomodoro";

  const elements = {
    panel: document.querySelector(".timer-panel"),
    modeLabel: document.querySelector("#mode-label"),
    timerDisplay: document.querySelector("#timer-display"),
    timerStatus: document.querySelector("#timer-status"),
    feedback: document.querySelector("#completion-feedback"),
    count: document.querySelector("#pomodoro-count"),
    startButton: document.querySelector("#start-button"),
    pauseButton: document.querySelector("#pause-button"),
    resetButton: document.querySelector("#reset-button")
  };

  const now = typeof window.performance?.now === "function"
    ? () => window.performance.now()
    : () => Date.now();

  const state = {
    mode: "work",
    timerStatus: "idle",
    remainingSeconds: WORK_SECONDS,
    completedPomodoros: 0
  };

  let deadline = null;
  let scheduleHandle = null;
  let runToken = 0;
  let titleHandle = null;
  let feedbackHandle = null;
  let audioContext = null;

  function durationFor(mode) {
    return mode === "work" ? WORK_SECONDS : SHORT_BREAK_SECONDS;
  }

  function modeLabelFor(mode) {
    return mode === "work" ? "Work" : "Short Break";
  }

  function statusLabelFor(timerStatus) {
    if (timerStatus === "running") {
      return "En curso";
    }

    if (timerStatus === "paused") {
      return "Pausado";
    }

    return "En espera";
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const displaySeconds = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(displaySeconds).padStart(2, "0")}`;
  }

  function render() {
    const formattedTime = formatTime(state.remainingSeconds);

    elements.modeLabel.textContent = modeLabelFor(state.mode);
    elements.timerDisplay.textContent = formattedTime;
    elements.timerDisplay.setAttribute(
      "aria-label",
      `Tiempo restante: ${Math.floor(state.remainingSeconds / 60)} minutos y ${state.remainingSeconds % 60} segundos`
    );
    elements.timerStatus.textContent = statusLabelFor(state.timerStatus);
    elements.count.textContent = String(state.completedPomodoros);
    document.body.dataset.timerStatus = state.timerStatus;
    document.body.dataset.mode = state.mode;
  }

  function stopSchedule() {
    runToken += 1;

    if (scheduleHandle !== null) {
      window.clearTimeout(scheduleHandle);
      scheduleHandle = null;
    }
  }

  function scheduleTick(token) {
    scheduleHandle = window.setTimeout(() => {
      scheduleHandle = null;

      if (token !== runToken || state.timerStatus !== "running") {
        return;
      }

      synchronizeTimer();

      if (token === runToken && state.timerStatus === "running") {
        scheduleTick(token);
      }
    }, UPDATE_PERIOD_MS);
  }

  function synchronizeTimer() {
    if (state.timerStatus !== "running" || deadline === null) {
      return;
    }

    const secondsUntilDeadline = Math.ceil((deadline - now()) / 1000);

    if (secondsUntilDeadline <= 0) {
      state.remainingSeconds = 0;
      finalizeInterval();
      return;
    }

    state.remainingSeconds = Math.min(
      durationFor(state.mode),
      secondsUntilDeadline
    );
    render();
  }

  function startTimer() {
    if (state.timerStatus === "running") {
      return;
    }

    if (state.remainingSeconds <= 0) {
      finalizeInterval();
      return;
    }

    stopSchedule();
    deadline = now() + state.remainingSeconds * 1000;
    state.timerStatus = "running";
    render();
    scheduleTick(runToken);
  }

  function pauseTimer() {
    if (state.timerStatus !== "running") {
      return;
    }

    synchronizeTimer();

    if (state.timerStatus !== "running") {
      return;
    }

    stopSchedule();
    state.timerStatus = "paused";
    deadline = null;
    render();
  }

  function clearFeedback() {
    if (feedbackHandle !== null) {
      window.clearTimeout(feedbackHandle);
      feedbackHandle = null;
    }

    elements.panel.classList.remove("is-complete");
    elements.feedback.textContent = "";
  }

  function showFeedback(completedMode) {
    clearFeedback();
    elements.panel.classList.add("is-complete");
    elements.feedback.textContent = completedMode === "work"
      ? "Work completado. Short Break preparado."
      : "Short Break terminado. Work preparado.";
    feedbackHandle = window.setTimeout(clearFeedback, FEEDBACK_DURATION_MS);
  }

  function restoreTitle() {
    if (titleHandle !== null) {
      window.clearTimeout(titleHandle);
      titleHandle = null;
    }

    document.title = TITLE;
  }

  function showTitleNotification(completedMode) {
    restoreTitle();
    document.title = completedMode === "work"
      ? "Work completado - Pomodoro"
      : "Short Break terminado - Pomodoro";
    titleHandle = window.setTimeout(() => {
      document.title = TITLE;
      titleHandle = null;
    }, FEEDBACK_DURATION_MS);
  }

  function notifyWithAudio() {
    try {
      if (audioContext === null) {
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextConstructor) {
          return;
        }
        audioContext = new AudioContextConstructor();
      }

      const resumeResult = audioContext.state === "suspended"
        ? audioContext.resume()
        : null;

      Promise.resolve(resumeResult)
        .then(() => {
          if (!audioContext || audioContext.state === "closed") {
            return;
          }

          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const startTime = audioContext.currentTime;
          const endTime = startTime + 0.15;

          oscillator.type = "sine";
          oscillator.frequency.value = 440;
          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.exponentialRampToValueAtTime(0.2, startTime + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
          oscillator.connect(gain);
          gain.connect(audioContext.destination);
          oscillator.start(startTime);
          oscillator.stop(endTime);
        })
        .catch(() => {});
    } catch {
    }
  }

  function finalizeInterval() {
    if (state.timerStatus !== "running" && state.remainingSeconds !== 0) {
      return;
    }

    stopSchedule();
    deadline = null;
    state.remainingSeconds = 0;
    render();

    const completedMode = state.mode;
    if (completedMode === "work") {
      state.completedPomodoros += 1;
    }

    state.mode = completedMode === "work" ? "short-break" : "work";
    state.remainingSeconds = durationFor(state.mode);
    state.timerStatus = "idle";
    render();
    showFeedback(completedMode);
    showTitleNotification(completedMode);
    notifyWithAudio();
  }

  function resetTimer() {
    stopSchedule();
    deadline = null;
    state.mode = "work";
    state.timerStatus = "idle";
    state.remainingSeconds = WORK_SECONDS;
    state.completedPomodoros = 0;
    clearFeedback();
    restoreTitle();
    render();
  }

  function initialize() {
    elements.startButton.addEventListener("click", startTimer);
    elements.pauseButton.addEventListener("click", pauseTimer);
    elements.resetButton.addEventListener("click", resetTimer);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && state.timerStatus === "running") {
        synchronizeTimer();
      }
    });

    document.title = TITLE;
    render();
  }

  document.addEventListener("DOMContentLoaded", initialize, { once: true });
})();
