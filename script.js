const women = [
  { name: "Savitri", week: 24, status: "safe" },
  { name: "Lakshmi", week: 32, status: "danger" },
  { name: "Rekha", week: 16, status: "safe" },
  { name: "Meena", week: 28, status: "safe" },
  { name: "Gita", week: 20, status: "safe" },
  { name: "Poonam", week: 30, status: "safe" },
  { name: "Radha", week: 34, status: "danger" },
  { name: "Suman", week: 12, status: "safe" },
  { name: "Kiran", week: 8, status: "safe" },
  { name: "Anita", week: 27, status: "safe" },
  { name: "Kamla", week: 22, status: "safe" },
  { name: "Shanti", week: 18, status: "safe" }
];

const hindiMap = {
  "पेट दर्द": "सामान्य हो सकता है। पानी पिएं, हल्का भोजन लें। आराम न मिले तो क्लिनिक जाएं।",
  "बुखार": "Paracetamol 500mg लें। 101°F से ऊपर हो तो तुरंत क्लिनिक जाएं।",
  "सूजन": "खतरा! तुरंत ASHA या 108 पर कॉल करें।"
};

const twilioConfig = {
  smsWebhook: "/.netlify/functions/send-sms",
  voiceWebhook: "/voice",
  judgePhone: "+14155238886"
};

function appendBubble(container, text, who = "user") {
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = `${who === "user" ? "User" : "AI"}: ${text}`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function getHindiAdvice(input) {
  const clean = input.trim().toLowerCase();
  if (clean.includes("पेट दर्द")) return hindiMap["पेट दर्द"];
  if (clean.includes("बुखार")) return hindiMap["बुखार"];
  if (clean.includes("सूजन")) return hindiMap["सूजन"];
  return "माफ करें, समझ नहीं आया। Fallback के लिए SMS 98765 करें।";
}

function setupVoiceBot() {
  const btn = document.getElementById("voiceInputBtn");
  const chat = document.getElementById("voiceChat");
  if (!btn || !chat) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  btn.addEventListener("click", () => {
    if (!SpeechRecognition) {
      appendBubble(chat, "Speech API unavailable", "user");
      appendBubble(chat, "कृपया SMS 98765 करें।", "ai");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "hi-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    btn.classList.add("listening");

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      appendBubble(chat, transcript, "user");
      const answer = getHindiAdvice(transcript);
      appendBubble(chat, answer, "ai");

      const utterance = new SpeechSynthesisUtterance(answer);
      utterance.lang = "hi-IN";
      window.speechSynthesis.speak(utterance);
    };

    recognition.onerror = () => {
      appendBubble(chat, "कनेक्शन त्रुटि", "user");
      appendBubble(chat, "कृपया SMS 98765 करें।", "ai");
    };

    recognition.onend = () => btn.classList.remove("listening");
    recognition.start();
  });
}

function setupWomenCards() {
  const grid = document.getElementById("womenGrid");
  if (!grid) return;
  grid.innerHTML = "";
  women.forEach((w) => {
    const col = document.createElement("div");
    col.className = "col-6 col-md-3";
    col.innerHTML = `
      <article class="woman-card ${w.status === "danger" ? "danger" : ""}">
        <h6 class="mb-1">${w.name}</h6>
        <p class="mb-1">Week ${w.week}</p>
        <p class="mb-0 fw-bold">${w.status === "danger" ? "🚨 Danger" : "✅ Safe"}</p>
      </article>
    `;
    grid.appendChild(col);
  });
}

function setupChart() {
  const ctx = document.getElementById("progressChart");
  if (!ctx || !window.Chart) return;
  const labels = women.map((w) => w.name);
  const data = women.map((w) => w.week);
  const colors = women.map((w) => (w.status === "danger" ? "#ff3b3b" : "#2fbf66"));
  new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{ label: "Pregnancy Week", data, backgroundColor: colors }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, max: 40 },
        x: { ticks: { maxRotation: 45, minRotation: 45 } }
      }
    }
  });
}

function setupTwilioButtons() {
  const sendToJudgeBtn = document.getElementById("sendToJudgeBtn");
  const smsJudgeBtn = document.getElementById("smsJudgeBtn");
  const bulkSmsBtn = document.getElementById("bulkSmsBtn");
  const missedCallBtn = document.getElementById("missedCallBtn");

  const sendSms = async (payload) => {
    try {
      const response = await fetch(twilioConfig.smsWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok === false) {
        const reason = result.error || `HTTP ${response.status}`;
        throw new Error(reason);
      }
      alert("SMS sent successfully.");
    } catch {
      alert("SMS webhook failed. Configure Netlify env vars for Twilio and redeploy.");
    }
  };

  if (sendToJudgeBtn) {
    sendToJudgeBtn.addEventListener("click", () =>
      sendSms({
        to: twilioConfig.judgePhone,
        message: "GRAVIDCARE demo alert: Judge buzz test!"
      })
    );
  }

  if (smsJudgeBtn) {
    smsJudgeBtn.addEventListener("click", () =>
      sendSms({
        to: twilioConfig.judgePhone,
        message: "SMS Judge: Rural voice + Urban tracker live demo."
      })
    );
  }

  if (bulkSmsBtn) {
    bulkSmsBtn.addEventListener("click", () =>
      sendSms({
        group: "asha",
        message: "ASHA BULK: 2 emergency cases active. Please follow up now."
      })
    );
  }

  if (missedCallBtn) {
    missedCallBtn.addEventListener("click", () => {
      window.location.href = "tel:9876543210";
    });
  }
}

function setupTheme() {
  const btn = document.getElementById("themeToggle");
  const root = document.documentElement;
  const stored = localStorage.getItem("gravid-theme");
  if (stored) root.setAttribute("data-theme", stored);
  btn.textContent = root.getAttribute("data-theme") === "dark" ? "Light Mode" : "Dark Mode";
  btn.addEventListener("click", () => {
    const current = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", current);
    localStorage.setItem("gravid-theme", current);
    btn.textContent = current === "dark" ? "Light Mode" : "Dark Mode";
  });
}

function setupJudgeVoice() {
  const btn = document.getElementById("testVoiceBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const line =
      "नमस्ते जज! GravidCare में rural voice bot, urban tracker और ASHA emergency dashboard लाइव है।";
    const u = new SpeechSynthesisUtterance(line);
    u.lang = "hi-IN";
    window.speechSynthesis.speak(u);
  });
}

function setupPwa() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  setupVoiceBot();
  setupWomenCards();
  setupChart();
  setupTwilioButtons();
  setupJudgeVoice();
  setupPwa();
  console.info("Twilio voice webhook endpoint ready:", twilioConfig.voiceWebhook);
});
