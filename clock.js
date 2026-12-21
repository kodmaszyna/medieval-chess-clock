const whiteClock = document.querySelector("#white-clock");
const blackClock = document.querySelector("#black-clock");
const whiteTime = document.querySelector("#white-time");
const blackTime = document.querySelector("#black-time");
const whiteHint = document.querySelector("#white-hint");
const blackHint = document.querySelector("#black-hint");
const minutesInput = document.querySelector("#minutes");
const incrementInput = document.querySelector("#increment");
const startPauseButton = document.querySelector("#start-pause");
const resetButton = document.querySelector("#reset");
const statusMessage = document.querySelector("#game-status");

const clocks = {
  white: { button: whiteClock, display: whiteTime, hint: whiteHint },
  black: { button: blackClock, display: blackTime, hint: blackHint },
};

let remaining = { white: 300_000, black: 300_000 };
let activeSide = null;
let matchStarted = false;
let running = false;
let incrementMs = 0;
let previousTick = 0;
let intervalId = null;

function formatTime(milliseconds) {
  const tenths = Math.ceil(milliseconds / 100);
  if (milliseconds < 10_000) {
    const seconds = Math.floor(tenths / 10);
    return `0:${String(seconds).padStart(2, "0")}.${tenths % 10}`;
  }

  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function render() {
  for (const [side, clock] of Object.entries(clocks)) {
    clock.display.textContent = formatTime(remaining[side]);
    clock.button.classList.toggle("is-active", running && activeSide === side);
    clock.button.classList.toggle("is-low", remaining[side] <= 10_000);
    clock.button.setAttribute("aria-pressed", String(running && activeSide === side));
    clock.button.disabled = !running || activeSide !== side;
    clock.hint.textContent = running
      ? activeSide === side ? "Your move — press to pass" : "Time is running"
      : matchStarted
        ? activeSide === side ? "Match paused" : "Waiting for your turn"
        : "Ready";
  }

  minutesInput.disabled = matchStarted;
  incrementInput.disabled = matchStarted;
  startPauseButton.textContent = running ? "Pause" : matchStarted ? "Resume" : "Begin match";
}

function finishMatch(side) {
  remaining[side] = 0;
  running = false;
  matchStarted = false;
  activeSide = null;
  clearInterval(intervalId);
  intervalId = null;
  statusMessage.textContent = `${side === "white" ? "White" : "Black"} ran out of time. Match over.`;
  render();
}

function tick() {
  const now = performance.now();
  remaining[activeSide] -= now - previousTick;
  previousTick = now;

  if (remaining[activeSide] <= 0) {
    finishMatch(activeSide);
    return;
  }

  render();
}

function startTimer() {
  running = true;
  previousTick = performance.now();
  intervalId = window.setInterval(tick, 100);
  statusMessage.textContent = `${activeSide === "white" ? "White" : "Black"} to move.`;
  render();
}

function changeTurn(side) {
  if (!running || side !== activeSide) return;

  remaining[side] += incrementMs;
  activeSide = side === "white" ? "black" : "white";
  previousTick = performance.now();
  statusMessage.textContent = `${activeSide === "white" ? "White" : "Black"} to move.`;
  render();
}

function beginOrPause() {
  if (running) {
    tick();
    if (!running) return;
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    statusMessage.textContent = "Match paused.";
    render();
    return;
  }

  if (!matchStarted) {
    const minutes = Number(minutesInput.value);
    const increment = Number(incrementInput.value);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180 ||
        !Number.isInteger(increment) || increment < 0 || increment > 60) {
      statusMessage.textContent = "Choose 1–180 minutes and a 0–60 second move bonus.";
      return;
    }

    remaining = { white: minutes * 60_000, black: minutes * 60_000 };
    incrementMs = increment * 1000;
    activeSide = "white";
    matchStarted = true;
  }

  startTimer();
}

function resetMatch() {
  running = false;
  matchStarted = false;
  activeSide = null;
  clearInterval(intervalId);
  intervalId = null;

  const minutes = Number(minutesInput.value);
  const startingTime = Number.isInteger(minutes) && minutes >= 1 && minutes <= 180
    ? minutes * 60_000
    : 300_000;
  remaining = { white: startingTime, black: startingTime };
  incrementMs = 0;
  statusMessage.textContent = "Set the time, then begin your match.";
  render();
}

whiteClock.addEventListener("click", () => changeTurn("white"));
blackClock.addEventListener("click", () => changeTurn("black"));
startPauseButton.addEventListener("click", beginOrPause);
resetButton.addEventListener("click", resetMatch);

minutesInput.addEventListener("change", resetMatch);
incrementInput.addEventListener("change", () => {
  if (!matchStarted) incrementMs = Number(incrementInput.value) * 1000;
});

render();