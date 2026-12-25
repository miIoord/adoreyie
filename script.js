// PHOTOCARDS · Put your three pictures in the assets folder.
// "yie01" loads assets/yie01.jpg. For PNG, WEBP or JPEG, include the extension.
// Keep the quotes. Use 3:4 portrait photos, ideally 1080 x 1440 px.
// You can change the captions and the crop position here, too.
const PHOTO_ASSETS = [
  { id: "01.png", caption: "our little world", position: "50% 50%" },
  { id: "02.png", caption: "even from here", position: "50% 50%" },
  { id: "03.png", caption: "one more game", position: "50% 50%" }
];

// Optional: a tightly cropped transparent Canva PNG in assets, e.g. "dear-yie.png".
// Leave this empty to use the cursive text.
const GREETING_ART = "";

(() => {
  "use strict";
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover:hover) and (pointer:fine)");
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, reduce.matches ? 0 : ms));
  const back = one("#back");
  const cover = one("#cover");
  const flip = one("#flip");
  const stack = one("#photos");
  const photos = all(".photo");
  const choices = all(".choice");
  const order = ["cover", "hello", "notes", "thanks", "letter", "postscript"];
  let current = "cover";
  let changing = false;
  let photoIndex = 0;
  let cycling = false;

  function photoPath(id) {
    const name = String(id ?? "").trim();
    if (!name) return "";
    if (/^https:\/\//i.test(name)) return name;
    const file = name.replace(/^(?:\.\/)?assets\//i, "");
    const ext = /\.(?:jpeg|jpg|png|webp|avif|gif)$/i.test(file) ? "" : ".jpg";
    return "./assets/" + encodeURIComponent(file) + ext;
  }

  if (GREETING_ART.trim()) {
    const greeting = one("#greeting");
    const title = new Image();
    title.alt = greeting.textContent;
    title.onload = () => greeting.replaceChildren(title);
    title.src = photoPath(GREETING_ART);
  }

  photos.forEach((photo, index) => {
    const config = PHOTO_ASSETS[index] || {};
    const fallback = "./assets/0" + (index + 1) + ".jpg";
    const path = photoPath(config.id) || fallback;
    const img = photo.querySelector("img");
    const defaultAlt = img.alt;
    img.onerror = () => {
      img.onerror = null;
      img.alt = defaultAlt;
      img.style.objectPosition = "center";
      if (path !== fallback) img.src = fallback;
    };
    if (path !== fallback) img.alt = config.alt || "Photocard " + (index + 1);
    img.style.objectPosition = config.position || "center";
    img.src = path;
    photo.querySelector(".caption span").textContent = config.caption || "";
  });

  function setTopPhoto(index) {
    photoIndex = index;
    photos.forEach((photo,i) => {
      photo.dataset.position = (i - index + photos.length) % photos.length;
      photo.setAttribute("aria-hidden", String(i !== index));
    });
    all(".dots i").forEach((dot,i) => dot.classList.toggle("current", i === index));
    stack.setAttribute("aria-label", "Photo " + (index + 1) + " of 3. Show next photo");
  }
  function levelStack() {
    stack.style.removeProperty("--pitch");
    stack.style.removeProperty("--yaw");
  }
  stack.addEventListener("pointermove", event => {
    if (!finePointer.matches || reduce.matches || cycling || event.pointerType === "touch") return;
    const rect = stack.getBoundingClientRect();
    stack.style.setProperty("--pitch", ((.5 - (event.clientY - rect.top) / rect.height) * 15) + "deg");
    stack.style.setProperty("--yaw", (((event.clientX - rect.left) / rect.width - .5) * 16) + "deg");
  });
  stack.addEventListener("pointerleave", levelStack);
  stack.addEventListener("pointercancel", levelStack);
  stack.addEventListener("click", async () => {
    if (cycling || changing) return;
    cycling = true;
    levelStack();
    const front = photos[photoIndex];
    front.classList.add("moving");
    stack.classList.add("cycling");
    const next = (photoIndex + 1) % photos.length;
    setTopPhoto(next);
    burst(stack, 10);
    one("#photo-status").textContent = "Photo " + (next + 1) + " of 3. " + photos[next].querySelector(".caption").textContent;
    await delay(790);
    front.classList.remove("moving");
    stack.classList.remove("cycling");
    cycling = false;
  });
  setTopPhoto(0);

  function pickNote(button, sparkle) {
    const note = one(".note");
    choices.forEach(choice => {
      const selected = choice === button;
      choice.setAttribute("aria-pressed", String(selected));
      document.getElementById(choice.getAttribute("aria-controls")).hidden = !selected;
    });
    note.classList.remove("changing");
    if (sparkle) {
      void note.offsetWidth;
      note.classList.add("changing");
      burst(button.querySelector("svg"), 8, 65);
    }
  }
  choices.forEach(choice => choice.addEventListener("click", () => pickNote(choice, true)));

  async function showPage(name, opening = false) {
    if (changing || current === name || !order.includes(name)) return;
    changing = true;
    const before = document.getElementById(current);
    const after = document.getElementById(name);
    if (opening) {
      cover.classList.add("turning");
      await delay(870);
      burst(flip, 22);
      await delay(560);
    }
    before.classList.remove("appear");
    before.classList.add("leave");
    await delay(320);
    before.hidden = true;
    before.classList.remove("leave", "turning");
    if (name === "cover") {
      setTopPhoto(0);
      pickNote(choices[0], false);
      levelStack();
    }
    current = name;
    document.body.dataset.page = name;
    back.hidden = name === "cover";
    after.hidden = false;
    after.classList.add("appear");
    window.scrollTo(0,0);
    (after.querySelector("h1,h2") || flip).focus({preventScroll:true});
    if (name === "postscript") burst(one(".last"), 28);
    changing = false;
  }
  const openCard = () => showPage("hello", true);
  flip.addEventListener("click", openCard);
  one(".prompt").addEventListener("click", openCard);
  all("[data-show]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.show)));
  back.addEventListener("click", () => showPage(order[order.indexOf(current) - 1]));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && current !== "cover") back.click();
  });

  // Small, CSS-animated lights. No continuous JavaScript animation loop.
  const ns = "http://www.w3.org/2000/svg";
  function sparkleIcon() {
    const icon = document.createElementNS(ns, "svg");
    const shape = document.createElementNS(ns,"use");
    shape.setAttribute("href","#spark");
    icon.setAttribute("aria-hidden","true");
    icon.appendChild(shape);
    return icon;
  }
  function burst(element, count, reach) {
    if (reduce.matches) return;
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = reach || Math.max(rect.width, rect.height) * .69;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count + Math.random() * .25;
      const light = sparkleIcon();
      const r = radius * (.74 + Math.random() * .55);
      const size = Math.round(Math.random() * 15) + 6;
      Object.assign(light.style,{
        width:size+"px",height:size*1.4+"px",left:x+"px",top:y+"px",
        color: i % 2 ? "#ffdd88" : "#fff8d8",animationDelay:Math.random()*.12+"s"
      });
      light.style.setProperty("--x", Math.cos(angle)*r+"px");
      light.style.setProperty("--y", Math.sin(angle)*r+"px");
      light.style.setProperty("--r", Math.random()*110+"deg");
      light.classList.add("emission");
      document.body.appendChild(light);
      setTimeout(() => light.remove(),1200);
    }
  }
  const lights = document.createDocumentFragment();
  for (let i=0; i<32; i++) {
    const lower = i>=18;
    const light = lower ? document.createElement("span") : sparkleIcon();
    const w = lower ? 2+Math.random()*2.1 : 4+Math.random()*7;
    Object.assign(light.style,{
      width:w+"px", height:w*(lower?1:1.32)+"px", left:Math.random()*99+"%",
      top:(lower ? 79+Math.random()*20 : 3+Math.random()*55)+"%"
    });
    light.style.setProperty("--speed", 1.8 + Math.random()*3 + "s");
    light.style.setProperty("--offset", -Math.random()*8 + "s");
    light.classList.add(lower ? "mote" : "pin");
    lights.appendChild(light);
  }
  one("#fireflies").appendChild(lights);
})();
