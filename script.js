const API = "http://localhost:3000"; // updated to match your backend port

/* =========================================================
   DASHBOARD — COUNTS UPDATE
========================================================= */

async function loadDashboardCounts() {
    try {
        const res = await fetch(`${API}/responses`);
        const data = await res.json();

        // Count surveys, polls, total responses
        const surveySet = new Set();
        const pollSet = new Set();
        data.forEach(item => {
            if (item.type === "Survey") surveySet.add(item.title);
            if (item.type === "Poll") pollSet.add(item.title);
        });

        document.getElementById("surveyCount").textContent = surveySet.size;
        document.getElementById("pollCount").textContent = pollSet.size;
        document.getElementById("responseCount").textContent = data.length;

    } catch (error) {
        console.error("Error loading counts:", error);
    }
}

if (window.location.pathname.includes("dashboard.html")) {
    loadDashboardCounts();
}

/* =========================================================
   LOGIN
========================================================= */

async function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const errorBox = document.getElementById("loginError");

    try {
        const res = await fetch(`${API}/login`, {  // ✅ updated fetch URL
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (data.success) {
            localStorage.setItem("isLoggedIn", "true"); // save login status
            window.location.href = "dashboard.html";
        } else {
            errorBox.innerText = data.message || "Invalid username or password";
        }
    } catch (err) {
        console.error("Login Error:", err);
        errorBox.innerText = "Server error. Try again later.";
    }
}

/* =========================================================
   CREATE SURVEY
========================================================= */

function addQuestion() {
    const questionList = document.getElementById("questionList");
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Enter question";
    input.className = "question-input";
    questionList.appendChild(input);
}

async function submitSurvey() {
    const title = document.getElementById("surveyTitle").value.trim();
    const questionInputs = document.querySelectorAll(".question-input");

    if (!title) return alert("Please enter a survey title!");

    const questions = Array.from(questionInputs)
        .map(q => q.value.trim())
        .filter(q => q !== "");

    if (questions.length === 0) return alert("Please add at least one question!");

    try {
        const res = await fetch(`${API}/survey/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, questions })
        });
        const data = await res.json();
        alert("Survey Created Successfully!");
        shareSurvey(data.id);
        window.location.href = "dashboard.html";
    } catch (err) {
        console.error("Survey creation error:", err);
        alert("Failed to create survey");
    }
}

/* =========================================================
   CREATE POLL
========================================================= */

function addOption() {
    const optionsList = document.getElementById("optionsList");
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Enter option";
    input.className = "option-input";
    optionsList.appendChild(input);
}

async function submitPoll() {
    const question = document.getElementById("pollQuestion").value.trim();
    const sticker = document.getElementById("sticker")?.value.trim() || "";
    const desc = document.getElementById("pollDescription")?.value.trim() || "";
    const optionInputs = document.querySelectorAll(".option-input");

    const options = Array.from(optionInputs)
        .map(op => op.value.trim())
        .filter(op => op !== "");

    if (!question) return alert("Please enter the poll question!");
    if (options.length < 2) return alert("Please add at least 2 options!");

    try {
        const res = await fetch(`${API}/poll/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question, options, sticker, description: desc })
        });
        const data = await res.json();
        alert("Poll Created Successfully!");
        sharePoll(data.id);
        window.location.href = "dashboard.html";
    } catch (err) {
        console.error("Poll creation error:", err);
        alert("Failed to create poll");
    }
}

/* =========================================================
   SUBMIT VOTE
========================================================= */

async function submitVote(pollId, index) {
    try {
        const res = await fetch(`${API}/poll/vote`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pollId, index })
        });
        await res.json();
        alert("Vote Submitted!");
        location.reload();
    } catch (err) {
        console.error("Vote submission error:", err);
        alert("Failed to submit vote");
    }
}

/* =========================================================
   RESPONSES PAGE
========================================================= */

if (window.location.pathname.includes("responses.html")) {

    function formatDate(dateString) {
        const d = new Date(dateString);
        return `${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;
    }

    (async function loadResponses() {
        try {
            const res = await fetch(`${API}/responses`);
            const data = await res.json();
            const table = document.getElementById("responseTable");

            data.forEach(item => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td>${item.type}</td>
                    <td>${item.title}</td>
                    <td>${item.response}</td>
                    <td>${formatDate(item.date)}</td>
                    <td>${item.totalResponses}</td>
                `;
                table.appendChild(row);
            });
        } catch (err) {
            console.error("Failed to load responses:", err);
        }
    })();
}

/* =========================================================
   WHATSAPP SHARE
========================================================= */

function shareSurvey(surveyId) {
    const link = `http://localhost:3000/take_survey.html?id=${surveyId}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(link)}`);
}

function sharePoll(pollId) {
    const link = `http://localhost:3000/take_poll.html?id=${pollId}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(link)}`);
}

/* =========================================================
   SPEECH-TO-TEXT
========================================================= */

function startVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Speech Recognition not supported");
    const recog = new SpeechRecognition();
    recog.lang = "en-US";
    recog.interimResults = false;

    recog.onresult = e => {
        document.getElementById("pollDescription").value = e.results[0][0].transcript;
    };

    recog.start();
}

/* =========================================================
   TEXT-TO-SPEECH
========================================================= */

function speakDescription() {
    const text = document.getElementById("pollDescription").value.trim();
    if (!text) return alert("Please enter a description to speak.");

    const speech = new SpeechSynthesisUtterance(text);
    speech.rate = 1;
    speech.pitch = 1;
    speech.lang = "en-US";

    window.speechSynthesis.speak(speech);
}
