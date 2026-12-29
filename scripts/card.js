// Makes public/card.png, the picture for shared links, out of the homepage itself: run this in its console in a
// window of 1200×630 and take a screenshot. The words are classes the page already uses, so nothing else is needed.
(() => {
  const drop = document.querySelector("[data-drop]");
  document.body.replaceChildren(drop);
  drop.className = "";
  drop.style.cssText = "position:absolute;right:20px;top:-6px;height:642px;image-rendering:pixelated";
  document.body.insertAdjacentHTML("beforeend", `
    <div style="position:absolute;left:72px;top:104px;width:620px">
      <div class="font-display uppercase" style="font-size:148px;line-height:1.02"><span class="text-primary">Bloody</span><br>Harness</div>
      <p style="margin-top:36px;font-size:27px;line-height:1.5">One fast, native app for all your AI models and coding agents</p>
    </div>`);
})();
