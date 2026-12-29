// Opens a picture of the page in the one dialog, in full width. Left and right go through all of them.
//   <button data-shot commandfor="lightbox" command="show-modal"><img /></button>, with its title and note in data-*
//   <dialog id="lightbox" data-dialog data-lightbox> [data-picture] [data-title] [data-note] [data-step="-1|1"] </dialog>
// htmx-ui's dialog opens and closes it.

export function initLightbox(root: ParentNode) {
  root.querySelectorAll<HTMLDialogElement>("[data-lightbox]:not([data-ready])").forEach((box) => {
    box.dataset.ready = "";
    const shots = [...document.querySelectorAll<HTMLElement>("[data-shot]")];
    const picture = box.querySelector<HTMLImageElement>("[data-picture]")!;
    let at = 0;

    const show = (i: number) => {
      at = (i + shots.length) % shots.length;
      const shot = shots[at]!;
      const image = shot.querySelector("img")!;
      picture.width = Number(image.getAttribute("width"));
      picture.height = Number(image.getAttribute("height"));
      picture.src = image.src;
      picture.alt = image.alt;
      box.querySelector("[data-title]")!.textContent = shot.dataset.title ?? "";
      box.querySelector("[data-note]")!.textContent = shot.dataset.note ?? "";
    };

    shots.forEach((shot, i) => shot.addEventListener("click", () => show(i)));
    box.querySelectorAll<HTMLElement>("[data-step]").forEach((b) => b.addEventListener("click", () => show(at + Number(b.dataset.step))));
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(at - 1);
      if (e.key === "ArrowRight") show(at + 1);
    });
  });
}
