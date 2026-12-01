// Building Butler — small, dependency-free interactions.

// Where consultation requests are sent. Change this once the domain email is live.
const CONTACT_EMAIL = "hello@buildingbutlernyc.com";

document.addEventListener("DOMContentLoaded", () => {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav__toggle");
  const menu = document.getElementById("menu");

  // Solid nav after scrolling past the top of the hero.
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
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });

  // Gentle reveal on scroll.
  const items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add("is-in"));
  }

  // Contact email link.
  document.querySelectorAll(".contact-email").forEach((a) => {
    a.href = `mailto:${CONTACT_EMAIL}`;
    a.textContent = CONTACT_EMAIL;
  });

  // Consultation form: opens the visitor's email app with the details filled in.
  const form = document.getElementById("consult-form");
  const error = form.querySelector(".form__error");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "");
    if (!data.name || !data.name.trim() || !validEmail) {
      error.hidden = false;
      return;
    }
    error.hidden = true;
    const subject = `Consultation request: ${data.type}, ${data.borough}`;
    const body = [
      `Name: ${data.name}`,
      `Email: ${data.email}`,
      `Property type: ${data.type}`,
      `Location: ${data.borough}`,
      "",
      data.message || "",
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    form.innerHTML = `<div class="form__thanks"><h3>Thank you.</h3><p>Your email app should open with your inquiry ready to send. We reply personally, usually within one business day.</p></div>`;
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
});
