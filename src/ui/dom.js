/* DOM helpers, screens, toasts, modal */

export const $ = (id) => document.getElementById(id);

export function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $(id).classList.add("active");
}

let toastH = null;
export function toast(msg, isErr) {
  const t = $("toast");
  t.innerHTML = msg;
  t.className = "show" + (isErr ? " err" : "");
  clearTimeout(toastH);
  toastH = setTimeout(() => { t.className = ""; }, 4200);
}

export function openModal(title, bodyHTML) {
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = bodyHTML;
  $("modal").classList.remove("hidden");
}
export function closeModal() {
  $("modal").classList.add("hidden");
}

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function confetti(parent) {
  const colors = ["#f5b83d","#3ddc84","#4da3e8","#ff6b6b","#c792ea","#ffd98a"];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
    c.style.animationDelay = (Math.random() * 0.6) + "s";
    c.style.width = (6 + Math.random() * 6) + "px";
    c.style.height = (9 + Math.random() * 8) + "px";
    parent.appendChild(c);
    setTimeout(() => c.remove(), 5000);
  }
}
