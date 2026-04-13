const state = {
  countries: [],
  sessionQuestions: [],
  current: null,
  score: 0,
  round: 0,
  locked: false,
  startTime: null,
  timerId: null,
  elapsedMs: 0,
};

const GAME_COUNTRY_COUNT = 12;
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ROUNDS = 10;

const COUNTRY_POOL = [
  "United States",
  "Canada",
  "Mexico",
  "Brazil",
  "Argentina",
  "Chile",
  "Peru",
  "Colombia",
  "United Kingdom",
  "France",
  "Germany",
  "Italy",
  "Spain",
  "Portugal",
  "Netherlands",
  "Belgium",
  "Sweden",
  "Norway",
  "Finland",
  "Denmark",
  "Poland",
  "Greece",
  "Turkey",
  "Japan",
  "South Korea",
  "China",
  "India",
  "Pakistan",
  "Bangladesh",
  "Thailand",
  "Vietnam",
  "Indonesia",
  "Australia",
  "New Zealand",
  "South Africa",
  "Egypt",
  "Morocco",
  "Nigeria",
  "Kenya",
  "Saudi Arabia",
  "United Arab Emirates",
];

const difficultySelect = document.getElementById("difficulty");
const startButton = document.getElementById("start-btn");
const nextButton = document.getElementById("next-btn");
const statusEl = document.getElementById("status");
const scoreEl = document.getElementById("score");
const roundEl = document.getElementById("round");
const flagWrap = document.getElementById("flag-wrap");
const flagImg = document.getElementById("flag");
const capitalEl = document.getElementById("capital");
const populationEl = document.getElementById("population");
const optionsEl = document.getElementById("options");
const timerEl = document.getElementById("timer");
const finalScreenEl = document.getElementById("final-screen");
const finalScoreEl = document.getElementById("final-score");
const finalAccuracyEl = document.getElementById("final-accuracy");
const finalTimeEl = document.getElementById("final-time");
const playAgainButton = document.getElementById("play-again-btn");
const quizCardEl = document.querySelector(".quiz-card");

function formatPopulation(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatTime(totalMs) {
  const totalSeconds = Math.floor(totalMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function shuffle(values) {
  return [...values].sort(() => Math.random() - 0.5);
}

function pickRandom(list, count, excluded = new Set()) {
  const pool = list.filter((item) => !excluded.has(item.name));
  return shuffle(pool).slice(0, count);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchCountryDetails(name) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/country?name=${encodeURIComponent(name)}`, {
    headers: {
      "X-Api-Key": API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load ${name}.`);
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`No data returned for ${name}.`);
  }

  const country = data[0];

  return {
    name: country.name,
    iso2: country.iso2,
    capital: country.capital ?? "Unknown",
    population: country.population ?? 0,
  };
}

async function fetchFlag(iso2) {
  const response = await fetchWithTimeout(`${API_BASE_URL}/countryflag?country=${encodeURIComponent(iso2)}`, {
    headers: {
      "X-Api-Key": API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load flag for ${iso2}.`);
  }

  const data = await response.json();

  if (!data?.rectangle_image_url) {
    throw new Error(`No flag returned for ${iso2}.`);
  }

  return data.rectangle_image_url;
}

async function loadCountries() {
  const selected = shuffle(COUNTRY_POOL).slice(0, GAME_COUNTRY_COUNT);

  const countryTasks = selected.map(async (name) => {
    const details = await fetchCountryDetails(name);
    const flag = await fetchFlag(details.iso2);

    return {
      ...details,
      flag,
    };
  });

  const settled = await Promise.allSettled(countryTasks);

  return settled
    .filter((task) => task.status === "fulfilled")
    .map((task) => task.value);
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.dataset.type = type;
}

function updateScoreboard() {
  scoreEl.textContent = `Score: ${state.score}`;
  roundEl.textContent = `Round: ${Math.min(state.round, MAX_ROUNDS)} / ${MAX_ROUNDS}`;
  timerEl.textContent = `Time: ${formatTime(state.elapsedMs)}`;
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  state.startTime = Date.now();
  state.elapsedMs = 0;
  updateScoreboard();

  state.timerId = setInterval(() => {
    state.elapsedMs = Date.now() - state.startTime;
    updateScoreboard();
  }, 250);
}

function showGameScreen() {
  quizCardEl.classList.remove("hidden");
  finalScreenEl.classList.add("hidden");
}

function showFinalScreen() {
  quizCardEl.classList.add("hidden");
  finalScreenEl.classList.remove("hidden");
}

function endGame() {
  stopTimer();
  const finalElapsedMs = state.elapsedMs;

  const accuracy = Math.round((state.score / MAX_ROUNDS) * 100);

  finalScoreEl.textContent = `Score: ${state.score} / ${MAX_ROUNDS}`;
  finalAccuracyEl.textContent = `Accuracy: ${accuracy}%`;
  finalTimeEl.textContent = `Final Time: ${formatTime(finalElapsedMs)}`;

  state.elapsedMs = 0;
  updateScoreboard();

  nextButton.classList.add("hidden");
  setStatus("Game over. Here is your final scoreboard.", "success");
  showFinalScreen();
}

function clearOptions() {
  optionsEl.innerHTML = "";
}

function renderCurrentCountry() {
  const difficulty = difficultySelect.value;
  const current = state.current;

  if (!current) {
    return;
  }

  if (difficulty === "easy") {
    flagWrap.classList.remove("hidden");
    flagImg.src = current.flag;
    flagImg.alt = `Flag of ${current.name}`;
    capitalEl.parentElement.classList.remove("hidden");
    populationEl.parentElement.classList.remove("hidden");
  } else if (difficulty === "medium") {
    flagWrap.classList.add("hidden");
    flagImg.removeAttribute("src");
    capitalEl.parentElement.classList.remove("hidden");
    populationEl.parentElement.classList.remove("hidden");
  } else {
    flagWrap.classList.add("hidden");
    flagImg.removeAttribute("src");
    capitalEl.parentElement.classList.add("hidden");
    populationEl.parentElement.classList.remove("hidden");
  }

  capitalEl.textContent = current.capital;
  populationEl.textContent = formatPopulation(current.population);
}

function createRound() {
  if (state.countries.length < 4) {
    setStatus("Not enough country data loaded to start a round.", "error");
    return;
  }

  if (state.round >= MAX_ROUNDS) {
    endGame();
    return;
  }

  if (!state.sessionQuestions[state.round]) {
    endGame();
    return;
  }

  state.locked = false;
  const correct = state.sessionQuestions[state.round];
  state.round += 1;
  const wrongAnswers = pickRandom(state.countries, 3, new Set([correct.name]));

  state.current = correct;

  const choices = shuffle([correct, ...wrongAnswers]);

  clearOptions();
  renderCurrentCountry();

  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.className = "option";
    button.type = "button";
    button.textContent = choice.name;
    button.addEventListener("click", () => handleGuess(choice.name, button));
    optionsEl.appendChild(button);
  });

  nextButton.classList.add("hidden");
  const mode = difficultySelect.value;
  const prompt = mode === "easy"
    ? "Look at the flag and facts to choose the country."
    : mode === "medium"
      ? "No flag this round. Use the facts to choose the country."
      : "Hard mode: population only. Choose the country.";
  setStatus(prompt);
  updateScoreboard();
}

function lockAnswers(correctName) {
  const buttons = [...document.querySelectorAll(".option")];

  buttons.forEach((button) => {
    button.disabled = true;
    if (button.textContent === correctName) {
      button.classList.add("correct");
    }
  });
}

function handleGuess(selectedName, button) {
  if (state.locked) {
    return;
  }

  state.locked = true;

  const isCorrect = selectedName === state.current.name;

  if (isCorrect) {
    state.score += 1;
    button.classList.add("correct");
    setStatus(`Correct. ${state.current.name} is the right answer.`, "success");
  } else {
    button.classList.add("wrong");
    setStatus(`Wrong. The correct answer was ${state.current.name}.`, "error");
  }

  lockAnswers(state.current.name);

  if (state.round >= MAX_ROUNDS) {
    endGame();
  } else {
    nextButton.classList.remove("hidden");
  }

  updateScoreboard();
}

async function startGame() {
  if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
    setStatus("Add your API key in config.js before starting the game.", "error");
    return;
  }

  startButton.disabled = true;
  startButton.textContent = "Loading...";
  setStatus("Loading countries...", "");

  try {
    state.countries = await loadCountries();

    if (state.countries.length < MAX_ROUNDS) {
      throw new Error(`At least ${MAX_ROUNDS} countries are required for a full session.`);
    }

    state.score = 0;
    state.round = 0;
    state.sessionQuestions = shuffle(state.countries).slice(0, MAX_ROUNDS);
    state.elapsedMs = 0;
    showGameScreen();
    startTimer();
    setStatus("Game loaded. Pick an answer.");
    createRound();
  } catch (error) {
    console.error(error);
    const reason = error instanceof Error ? error.message : "Unknown error";
    setStatus(`Could not load countries. ${reason}`, "error");
  } finally {
    startButton.disabled = false;
    startButton.textContent = "Restart Game";
  }
}

startButton.addEventListener("click", startGame);
nextButton.addEventListener("click", createRound);
playAgainButton.addEventListener("click", startGame);

difficultySelect.addEventListener("change", () => {
  if (state.countries.length > 0 && state.current) {
    renderCurrentCountry();
  }
});

updateScoreboard();