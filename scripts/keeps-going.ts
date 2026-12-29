// The demo of a reply that goes on without its window. The words come from the server's side; the window only
// shows them while it is open.
//   <div data-keeps-going> [data-window] [data-closed] [data-reply] [data-log] [data-toggle] </div>

const REPLY =
  "The parser never reads the minus sign, so -12 comes back as 0. I'll check for it before the first digit, then run the tests again. There are two callers, and neither one depends on the old behaviour, so the change stays inside parse_number. The tests pass: 2 of 2. I've added a line to the change log.".split(" ");

export function initKeepsGoing(root: ParentNode) {
  root.querySelectorAll<HTMLElement>("[data-keeps-going]:not([data-ready])").forEach((el) => {
    el.dataset.ready = "";
    const part = (name: string) => el.querySelector<HTMLElement>(`[data-${name}]`)!;
    const [open, closed, reply, log, toggle] = ["window", "closed", "reply", "log", "toggle"].map(part) as HTMLElement[];
    let words = 0;
    let isOpen = true;
    let missed = 0;
    let timer = 0;

    const say = (text: string, strong = false) => {
      const line = document.createElement("div");
      line.textContent = text;
      line.className = strong ? "text-foreground" : "text-muted-foreground";
      log!.append(line);
      while (log!.children.length > 7) log!.firstElementChild!.remove();
    };
    const show = () => {
      if (isOpen) reply!.textContent = REPLY.slice(0, words).join(" ");
      open!.hidden = !isOpen;
      closed!.hidden = isOpen;
      toggle!.textContent = words >= REPLY.length && isOpen ? "Play again" : isOpen ? "Close the window" : "Open it again";
    };
    const step = () => {
      if (!el.isConnected) return clearInterval(timer);
      if (words >= REPLY.length) return;
      words += 1;
      if (!isOpen) missed += 1;
      if (words % 9 === 0) say(`reply: ${words} words${isOpen ? "" : ", nobody watching"}`);
      if (words === REPLY.length) say("reply: complete, saved", true);
      show();
    };
    const begin = () => {
      words = missed = 0;
      log!.replaceChildren();
      say("app connected", true);
      say("reply: started");
      show();
      clearInterval(timer);
      timer = window.setInterval(step, 170);
    };

    toggle!.addEventListener("click", () => {
      if (isOpen && words >= REPLY.length) return begin();
      isOpen = !isOpen;
      if (isOpen) {
        say(`app connected, sent ${missed} missed words`, true);
        missed = 0;
      } else say("app disconnected", true);
      show();
    });
    const seen = new IntersectionObserver((all) => {
      if (!all.some((x) => x.isIntersecting)) return;
      seen.disconnect();
      begin();
    }, { threshold: 0.4 });
    seen.observe(el);
  });
}
