const player = document.querySelector("#player");
const status = document.querySelector("#agora");
const buttons = [...document.querySelectorAll("[data-id],[data-src]")];
let selected = buttons[0];
function highlight() {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected && !player.paused && !player.ended));
}
for (const button of buttons) {
  const name = button.dataset.nome || button.querySelector("span").firstChild.textContent;
  button.setAttribute("aria-label", "Ouvir " + name);
  button.addEventListener("click", async () => {
    if (selected === button && !player.paused) { player.pause(); return; }
    if (button !== selected) {
      selected = button;
      player.src = button.dataset.src || "clipes/" + button.dataset.id + ".wav";
    }
    status.textContent = name;
    try { await player.play(); } catch { status.textContent = "Áudio indisponível · " + name; }
    highlight();
  });
}
for (const event of ["playing","pause","ended"]) player.addEventListener(event,highlight);
highlight();
