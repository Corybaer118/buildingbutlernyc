// Building Butler: small, dependency-free interactions.

// Where inquiries go. Set EMAIL_LIVE to true only after the domain is bought and a test
// message to hello@ has arrived. Until then the form copies the message and sends nothing.
const CONTACT_EMAIL = "hello@buildingbutlernyc.com";
const EMAIL_LIVE = false;

// Lets the stylesheet know the fade-in can safely hide sections.
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav__toggle");
  const menu = document.getElementById("menu");

  // Solid nav after scrolling.
  const onScroll = () => nav.classList.toggle("is-solid", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Mobile menu.
  const setOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  // Escape closes an open menu and returns focus to its button, so keyboard users keep their place.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !nav.classList.contains("is-open")) return;
    setOpen(false);
    toggle.focus();
  });
  // Widening past the menu breakpoint (rotating a tablet) must not leave the page scroll-locked.
  // Keep this width in step with the max-width:1100px rule in styles.css.
  window.matchMedia("(min-width: 1101px)").addEventListener("change", (e) => { if (e.matches) setOpen(false); });

  // Gentle reveal on scroll.
  const items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add("is-in"));
  }

  // ---- Illustrative load curve (made-up numbers) ----
  const svgW = 300, svgH = 150, yMax = 440;
  const state = { hvac: true, light: true, lift: true, stagger: false };
  const bump = (h, center, width) => Math.exp(-((h - center) ** 2) / (2 * width * width));
  const between = (h, a, b, ramp = 0.75) =>
    Math.max(0, Math.min(1, (h - a) / ramp + 0.5)) * Math.max(0, Math.min(1, (b - h) / ramp + 0.5));

  const loadAt = (h) => {
    let kw = 45; // always-on base: pumps, hallways, fridges
    if (state.hvac) {
      kw += 120 * between(h, 7, 19) + 25 * bump(h, 15, 2.5);
      // Everything switching on together at 8 am makes a start-up spike.
      kw += state.stagger ? 35 * bump(h, 6.5, 1.1) : 120 * bump(h, 8.25, 0.45);
    }
    if (state.light) kw += 55 * between(h, 6.5, 22.5) + (state.stagger ? 0 : 20 * bump(h, 8.25, 0.45));
    if (state.lift) kw += 30 * bump(h, 8.5, 0.8) + 25 * bump(h, 18, 1) + 8 * between(h, 7, 23);
    return kw;
  };

  const curveLine = document.querySelector(".curve__line");
  if (curveLine) {
    const area = document.querySelector(".curve__area");
    const peakDot = document.querySelector(".curve__peak");
    const peakLine = document.querySelector(".curve__peakline");
    const peakValue = document.getElementById("peak-value");
    const peakTime = document.getElementById("peak-time");
    const fmtTime = (h) => {
      const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
      const ampm = hh < 12 || hh === 24 ? "am" : "pm";
      const h12 = hh % 12 === 0 ? 12 : hh % 12;
      return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
    };

    const draw = () => {
      const pts = [];
      for (let i = 0; i <= 96; i++) {
        const h = i / 4;
        pts.push([ (h / 24) * svgW, svgH - (loadAt(h) / yMax) * svgH, h, loadAt(h) ]);
      }
      // Demand is billed on the busiest half hour: average pairs of 15-minute points.
      let peak = { kw: 0, h: 0, i: 0 };
      for (let i = 0; i < 96; i += 2) {
        const avg = (pts[i][3] + pts[i + 1][3] + pts[i + 2][3]) / 3;
        if (avg > peak.kw) peak = { kw: avg, h: pts[i][2], i: i + 1 };
      }
      const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
      curveLine.setAttribute("d", d);
      area.setAttribute("d", `${d} L${svgW} ${svgH} L0 ${svgH} Z`);
      const py = svgH - (peak.kw / yMax) * svgH;
      peakDot.setAttribute("cx", pts[peak.i][0]);
      peakDot.setAttribute("cy", pts[peak.i][1]);
      peakLine.setAttribute("y1", py);
      peakLine.setAttribute("y2", py);
      peakValue.textContent = Math.round(peak.kw);
      peakTime.textContent = `at ${fmtTime(peak.h)}`;
      return peak.kw;
    };
    const peakDelta = document.getElementById("peak-delta");
    const update = () => {
      const now = draw();
      // Compare with the same systems running without staggering.
      const staggered = state.stagger;
      state.stagger = false;
      const base = draw();
      state.stagger = staggered;
      draw();
      if (!staggered) {
        peakDelta.textContent = "Try “Stagger start-up” to see the peak come down.";
      } else {
        const cut = base - now;
        peakDelta.innerHTML = cut > 1
          ? `Staggering cuts the peak by <strong>${Math.round(cut)} kW (${Math.round((cut / base) * 100)}%)</strong>.`
          : "Little to stagger with these systems off.";
      }
    };

    document.querySelectorAll(".toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sys = btn.dataset.sys;
        state[sys] = !state[sys];
        btn.classList.toggle("is-on", state[sys]);
        btn.setAttribute("aria-pressed", String(state[sys]));
        const group = document.querySelector(`.sys[data-sys="${sys}"]`);
        if (group) group.classList.toggle("is-off", !state[sys]);
        update();
      });
    });
    update();
  }

  // ---- Quick bill check: what share of the bill is demand ----
  const totalIn = document.getElementById("check-total");
  const demandIn = document.getElementById("check-demand");
  let checkSummary = "";
  if (totalIn && demandIn) {
    const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
    const num = (el) => Number(String(el.value).replace(/[^0-9.]/g, ""));
    const shareOut = document.getElementById("check-share");
    const noteOut = document.getElementById("check-note");
    const runCheck = () => {
      const total = num(totalIn), demand = num(demandIn);
      checkSummary = "";
      // A typed 0 is a real answer (no demand line on the bill); an empty box is not.
      const hasDemand = /[0-9]/.test(demandIn.value);
      if (!total || !hasDemand) { shareOut.textContent = "Enter both amounts"; noteOut.textContent = ""; return; }
      if (!demand) {
        shareOut.textContent = "0%";
        noteOut.textContent = "No demand charge on this bill means there is no billed peak to lower. It is likely billed mainly on energy use.";
        return;
      }
      if (demand > total) { shareOut.textContent = "Check the numbers"; noteOut.textContent = "Demand charges can’t be more than the whole bill."; return; }
      const share = (demand / total) * 100;
      shareOut.textContent = `${share.toFixed(0)}%`;
      noteOut.textContent = share >= 30
        ? "A large share. The peak is likely worth a closer look."
        : share >= 15
          ? "A meaningful share. Worth knowing what sets it."
          : "A smaller share. Energy use, not the peak, drives most of this bill.";
      checkSummary = `From the bill check on your site: last bill about ${money(total)}, of which demand charges about ${money(demand)} (${share.toFixed(0)}%).`;
    };
    totalIn.addEventListener("input", runCheck);
    demandIn.addEventListener("input", runCheck);
    runCheck();
  }

  // ---- Contact ----
  if (EMAIL_LIVE) {
    document.querySelectorAll(".contact-email").forEach((el) => {
      const a = document.createElement("a");
      a.href = `mailto:${CONTACT_EMAIL}`;
      a.textContent = CONTACT_EMAIL;
      el.replaceChildren(a);
    });
    document.querySelector('#consult-form button[type="submit"]').textContent = "Send";
    document.getElementById("form-note").textContent = "This opens your email app with your details filled in, ready to send.";
  }

  // Buttons that say which service preselect it in the form.
  const form = document.getElementById("consult-form");
  document.querySelectorAll("[data-topic]").forEach((a) => {
    a.addEventListener("click", () => {
      const value = a.dataset.topic === "question" ? "Ask a question" : "Request a review";
      const radio = form.querySelector(`input[name="topic"][value="${value}"]`);
      if (radio) radio.checked = true;
      // Carry the bill-check figure into an empty message box.
      const msg = document.getElementById("message");
      if (checkSummary && a.closest("#check") && msg && !msg.value.trim()) msg.value = checkSummary;
    });
  });

  const billField = document.getElementById("bill-field");
  const syncTopic = () => {
    const isBill = form.querySelector('input[name="topic"]:checked').value.startsWith("Request");
    billField.hidden = !isBill;
  };
  form.querySelectorAll('input[name="topic"]').forEach((r) => r.addEventListener("change", syncTopic));
  document.querySelectorAll("[data-topic]").forEach((a) => a.addEventListener("click", syncTopic));
  syncTopic();

  // Sticky phone button: hide it once the form is on screen.
  const cta = document.querySelector(".mobile-cta");
  if (cta && "IntersectionObserver" in window) {
    const visible = new Set();
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      cta.classList.toggle("is-hidden", visible.size > 0);
    }, { threshold: 0.05 });
    watch.observe(document.querySelector(".hero__actions"));
    watch.observe(document.getElementById("contact"));
    const checkBtn = document.querySelector("#check .btn");
    if (checkBtn) watch.observe(checkBtn);
  }

  // The form opens the visitor's email app with the details filled in.
  // It does not claim the message was sent: only the visitor's own Send does that.
  const error = form.querySelector(".form__error");
  const note = document.getElementById("form-note");
  const clearInvalid = (field) => {
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  };
  // Drop the red outline as soon as the person starts fixing the field.
  form.addEventListener("input", (e) => {
    if (!e.target.hasAttribute("aria-invalid")) return;
    clearInvalid(e.target);
    if (!form.querySelector("[aria-invalid]")) error.hidden = true;
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "");
    // Say exactly what is missing, mark that field and move the cursor to it.
    const problems = [];
    if (!data.name || !data.name.trim()) problems.push([form.elements.name, "your name"]);
    if (!validEmail) problems.push([form.elements.email, "a valid email address"]);
    [form.elements.name, form.elements.email].forEach(clearInvalid);
    if (problems.length) {
      error.textContent = `Please add ${problems.map((p) => p[1]).join(" and ")}.`;
      error.hidden = false;
      problems.forEach(([field]) => {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", error.id);
      });
      problems[0][0].focus();
      return;
    }
    error.hidden = true;
    const subject = `${data.topic}: ${data.type}, ${data.borough}`;
    const body = [
      `Request: ${data.topic}`,
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      data.phone ? `Phone: ${data.phone}` : null,
      data.topic.startsWith("Request") ? `Typical monthly power bill: ${data.bill}` : null,
      `Property type: ${data.type}`,
      `Location: ${data.borough}`,
      "",
      data.message || "",
    ].filter((line) => line !== null).join("\n");
    if (!EMAIL_LIVE) {
      const message = `${subject}\n\n${body}`;
      let copied = false;
      try { await navigator.clipboard.writeText(message); copied = true; } catch (err) { /* shown below instead */ }
      note.className = "form__done";
      note.innerHTML = `<strong>Nothing has been sent.</strong> ${copied ? "Your message is copied." : "Select and copy the message below."} Paste it into an email or text to Spark or Cory.`;
      if (!copied) {
        const box = document.createElement("textarea");
        box.readOnly = true;
        box.rows = 8;
        box.value = message;
        box.setAttribute("aria-label", "Your message, ready to copy");
        note.append(box);
        box.select();
      }
      return;
    }
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    note.className = "form__done";
    note.innerHTML = `<strong>One more step.</strong> Your email app should now be open with your message ready. It is sent only when you press Send there. If nothing opened, write to us at <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`;
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
