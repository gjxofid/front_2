// Section 8: FAQ accordion. Each button toggles its own panel; several can be open at once.
// Closed panels are visibility:hidden (see CSS), so links inside them are not focusable.

export function initFaq() {
  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", open);
      document.getElementById(btn.getAttribute("aria-controls")).classList.toggle("open", open);
    });
  });
}
