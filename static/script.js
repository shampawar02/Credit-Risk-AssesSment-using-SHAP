(() => {
  const form = document.getElementById("riskForm");
  const submitBtn = document.getElementById("submitBtn");
  const errorNote = document.getElementById("errorNote");
  const verdict = document.getElementById("verdict");

  const incomeInput = document.getElementById("person_income");
  const amountInput = document.getElementById("loan_amnt");
  const percentInput = document.getElementById("loan_percent_income");

  const gaugeFill = document.getElementById("gaugeFill");
  const gaugeThreshold = document.getElementById("gaugeThreshold");
  const probNumber = document.getElementById("probNumber");
  const stampBadge = document.getElementById("stampBadge");
  const stampText = document.getElementById("stampText");

  const factProb = document.getElementById("factProb");
  const factThreshold = document.getElementById("factThreshold");
  const factResult = document.getElementById("factResult");

  const apiDot = document.getElementById("apiDot");
  const apiStatusText = document.getElementById("apiStatusText");

  const explainSummary = document.getElementById("explainSummary");
  const explainLegend = document.getElementById("explainLegend");
  const explainList = document.getElementById("explainList");
  const explainNote = document.getElementById("explainNote");

  const FEATURE_LABELS = {
    person_age: "Age",
    person_income: "Annual income",
    person_home_ownership: "Home ownership",
    person_emp_length: "Employment length",
    loan_intent: "Purpose",
    loan_grade: "Loan grade",
    loan_amnt: "Loan amount",
    loan_int_rate: "Interest rate",
    loan_percent_income: "Loan as % of income",
    cb_person_default_on_file: "Prior default on file",
    cb_person_cred_hist_length: "Credit history length",
  };

  // Only the latest submission may draw its explanation.
  let latestRequest = 0;

  const GAUGE_CIRCUMFERENCE = 540.35; // 2 * PI * 86, matches CSS

  // ---------- Auto-calculate loan-to-income ratio ----------
  function recalcPercent() {
    const income = parseFloat(incomeInput.value);
    const amount = parseFloat(amountInput.value);
    if (income > 0 && amount >= 0) {
      percentInput.value = (amount / income).toFixed(2);
    }
  }
  incomeInput.addEventListener("input", recalcPercent);
  amountInput.addEventListener("input", recalcPercent);
  recalcPercent();

  // ---------- Service status check ----------
  fetch("/openapi.json", { method: "GET" })
    .then((res) => {
      if (res.ok) {
        apiDot.classList.add("ok");
        apiStatusText.textContent = "service ready";
      } else {
        throw new Error("bad status");
      }
    })
    .catch(() => {
      apiDot.classList.add("down");
      apiStatusText.textContent = "service unreachable";
    });

  // ---------- Helpers ----------
  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle("loading", isLoading);
    submitBtn.querySelector(".btn-label").textContent = isLoading
      ? "Reviewing file…"
      : "Assess risk";
  }

  function showError(message) {
    errorNote.textContent = message;
    errorNote.hidden = false;
  }

  function clearError() {
    errorNote.hidden = true;
    errorNote.textContent = "";
  }

  function animateNumber(el, from, to, duration) {
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = from + (to - from) * eased;
      el.textContent = value.toFixed(1);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = to.toFixed(1);
    }
    requestAnimationFrame(tick);
  }

  function renderVerdict(data) {
    const probabilityPct = data.default_probability * 100;
    const thresholdPct = data.threshold * 100;
    const isHighRisk = data.default_prediction === 1;

    verdict.hidden = false;
    verdict.scrollIntoView({ behavior: "smooth", block: "nearest" });

    // Gauge fill
    const offset = GAUGE_CIRCUMFERENCE * (1 - probabilityPct / 100);
    gaugeFill.style.stroke = isHighRisk ? "var(--risk-red)" : "var(--brass)";
    requestAnimationFrame(() => {
      gaugeFill.style.strokeDashoffset = offset;
    });

    // Threshold tick
    gaugeThreshold.style.transform = `rotate(${thresholdPct * 3.6}deg)`;

    // Number readout
    animateNumber(probNumber, 0, probabilityPct, 1000);

    // Stamp
    stampBadge.classList.remove("stamp--in", "risk-high");
    void stampBadge.offsetWidth; // restart animation
    if (isHighRisk) {
      stampBadge.classList.add("risk-high");
      stampText.textContent = "HIGH RISK";
    } else {
      stampText.textContent = "LOW RISK";
    }
    requestAnimationFrame(() => stampBadge.classList.add("stamp--in"));

    // Ledger facts
    factProb.textContent = `${probabilityPct.toFixed(1)}%`;
    factThreshold.textContent = `${thresholdPct.toFixed(1)}%`;
    factResult.textContent = data.Result;
  }

  // ---------- SHAP explanation ----------
  // The value as the user sees it in the form.
  function displayValue(feature, payload) {
    const input = document.getElementById(feature);
    if (input.tagName === "SELECT") {
      return [...input.options].find((o) => o.value === payload[feature]).text;
    }
    const value = payload[feature];
    if (feature === "person_income" || feature === "loan_amnt") {
      return `₹${value.toLocaleString("en-IN")}`;
    }
    if (feature === "loan_int_rate") return `${value}%`;
    if (feature === "loan_percent_income") return `${Math.round(value * 100)}%`;
    return `${value} years`;
  }

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function resetExplanation(message) {
    explainSummary.textContent = message;
    explainList.replaceChildren();
    explainLegend.hidden = true;
    explainNote.hidden = true;
  }

  function renderExplanation(data, payload) {
    const total = data.contributions.reduce((sum, c) => sum + c.contribution, data.base_value);
    const largest = Math.max(...data.contributions.map((c) => Math.abs(c.contribution)));

    explainSummary.textContent =
      `An average applicant scores ${(data.base_value * 100).toFixed(1)}%. ` +
      `The factors below move this applicant to ${(total * 100).toFixed(1)}%.`;

    explainList.replaceChildren(
      ...data.contributions.map((c) => {
        const points = c.contribution * 100;
        const rounded = Math.abs(points).toFixed(1);
        const direction = rounded === "0.0" ? "flat" : points > 0 ? "up" : "down";
        const sign = { up: "+", down: "−", flat: "" }[direction];

        const item = document.createElement("li");
        item.className = `factor factor--${direction}`;

        const name = span("factor__name", FEATURE_LABELS[c.feature]);
        name.append(span("factor__value", displayValue(c.feature, payload)));

        const track = span("factor__track");
        track.setAttribute("aria-hidden", "true");
        const bar = span("factor__bar");
        bar.style.width = `${largest ? (Math.abs(c.contribution) / largest) * 50 : 0}%`;
        track.append(bar);

        const effect = span("factor__points", `${sign}${rounded}`);
        effect.setAttribute(
          "aria-label",
          direction === "flat"
            ? "no noticeable effect"
            : `${direction === "up" ? "raises" : "lowers"} risk by ${rounded} points`
        );

        item.append(name, track, effect);
        return item;
      })
    );

    explainLegend.hidden = false;
    explainNote.hidden = false;
  }

  async function loadExplanation(payload, requestId) {
    try {
      const res = await fetch("/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (requestId === latestRequest) renderExplanation(data, payload);
    } catch (err) {
      if (requestId === latestRequest) {
        resetExplanation(`The explanation could not be loaded (${err.message}). The verdict above still stands.`);
      }
    }
  }

  // ---------- Submit ----------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();
    setLoading(true);
    const requestId = ++latestRequest;

    const payload = {
      person_age: parseInt(document.getElementById("person_age").value, 10),
      person_income: parseFloat(incomeInput.value),
      person_home_ownership: document.getElementById("person_home_ownership").value,
      person_emp_length: parseFloat(document.getElementById("person_emp_length").value),
      loan_intent: document.getElementById("loan_intent").value,
      loan_grade: document.getElementById("loan_grade").value,
      loan_amnt: parseFloat(amountInput.value),
      loan_int_rate: parseFloat(document.getElementById("loan_int_rate").value),
      loan_percent_income: parseFloat(percentInput.value),
      cb_person_default_on_file: document.getElementById("cb_person_default_on_file").value,
      cb_person_cred_hist_length: parseInt(document.getElementById("cb_person_cred_hist_length").value, 10),
    };

    try {
      const res = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const detail = body && body.detail ? JSON.stringify(body.detail) : `HTTP ${res.status}`;
        throw new Error(detail);
      }

      const data = await res.json();
      resetExplanation("Working out what drove this result…");
      renderVerdict(data);
      loadExplanation(payload, requestId);
    } catch (err) {
      showError(`Could not reach the ledger. ${err.message || "Check the service is running."}`);
    } finally {
      setLoading(false);
    }
  });
})();
