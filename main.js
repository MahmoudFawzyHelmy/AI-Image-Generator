const examplePrompts = [
  "A magic forest with glowing plants and fairy homes among giant mushrooms",
  "An old steampunk airship floating through golden clouds at sunset",
  "A future Mars colony with glass domes and gardens against red mountains",
  "A dragon sleeping on gold coins in a crystal cave",
  "An underwater kingdom with merpeople and glowing coral buildings",
  "A floating island with waterfalls pouring into clouds below",
  "A witch's cottage in fall with magic herbs in the garden",
  "A robot painting in a sunny studio with art supplies around it",
  "A magical library with floating glowing books and spiral staircases",
  "A Japanese shrine during cherry blossom season with lanterns and misty mountains",
  "A cosmic beach with glowing sand and an aurora in the night sky",
  "A medieval marketplace with colorful tents and street performers",
  "A cyberpunk city with neon signs and flying cars at night",
  "A peaceful bamboo forest with a hidden ancient temple",
  "A giant turtle carrying a village on its back in the ocean",
];

const form = document.querySelector(".prompt-form");
const promptInput = document.querySelector("#prompt-input");
const promptButton = document.querySelector(".prompt-btn");
const characterCount = document.querySelector(".character-count");
const modelSelect = document.querySelector("#model-select");
const countSelect = document.querySelector("#count-select");
const ratioSelect = document.querySelector("#ratio-select");
const generateButton = document.querySelector(".generate-btn");
const themeButton = document.querySelector(".theme-toggle");
const resultsSection = document.querySelector(".results");
const gallery = document.querySelector(".gallery");
const clearButton = document.querySelector(".clear-btn");
const statusMessage = document.querySelector(".status-message");

const dimensions = {
  "1/1": [1024, 1024],
  "16/9": [1280, 720],
  "9/16": [720, 1280],
};

const modelNames = {
  "black-forest-labs/FLUX.1-dev": "FLUX",
  "stabilityai/stable-diffusion-xl-base-1.0": "SDXL",
  "runwayml/stable-diffusion-v1-5": "SD 1.5",
  "prompthero/openjourney": "Openjourney",
};

function setTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  themeButton.innerHTML = `<i class="fa-solid fa-${isDark ? "sun" : "moon"}" aria-hidden="true"></i>`;
  themeButton.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  themeButton.setAttribute("title", `Switch to ${isDark ? "light" : "dark"} theme`);
  localStorage.setItem("ai-image-theme", theme);
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
  statusMessage.hidden = !message;
}

function updateCharacterCount() {
  characterCount.textContent = `${promptInput.value.length} / ${promptInput.maxLength}`;
}

function getRandomPrompt() {
  const available = examplePrompts.filter((prompt) => prompt !== promptInput.value);
  promptInput.value = available[Math.floor(Math.random() * available.length)];
  updateCharacterCount();
  promptInput.focus();
}

function buildImageUrl(prompt, ratio, index) {
  const [width, height] = dimensions[ratio];
  const seed = Math.floor(Math.random() * 1000000) + index;
  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    seed: String(seed),
    nologo: "true",
    enhance: "true",
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params}`;
}

function createPreviewCard(prompt, model, ratio, index) {
  const card = document.createElement("article");
  card.className = "preview-card";
  card.style.setProperty("--card-index", index);

  const visual = document.createElement("div");
  visual.className = "preview-visual loading";
  visual.innerHTML = `
    <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
    <span>Creating image ${index + 1}</span>
  `;

  const caption = document.createElement("p");
  caption.textContent = prompt;
  caption.title = `${modelNames[model] || "AI"} - ${prompt}`;
  card.append(visual, caption);
  return { card, visual };
}

async function generateImages(event) {
  event.preventDefault();

  if (!form.reportValidity()) return;

  const prompt = promptInput.value.trim();
  const model = modelSelect.value;
  const count = Number(countSelect.value);
  const ratio = ratioSelect.value;
  const [width, height] = dimensions[ratio];

  generateButton.disabled = true;
  generateButton.classList.add("is-loading");
  generateButton.innerHTML = '<i class="fa-solid fa-spinner" aria-hidden="true"></i><span>Creating...</span>';
  resultsSection.hidden = false;
  gallery.innerHTML = "";
  gallery.dataset.ratio = ratio;
  showStatus(`Generating ${count} ${count === 1 ? "image" : "images"} with ${modelNames[model] || "AI"}...`);

  const cards = [];
  for (let index = 0; index < count; index += 1) {
    const preview = createPreviewCard(prompt, model, ratio, index);
    gallery.append(preview.card);
    cards.push(preview);
  }

  await Promise.all(cards.map(async ({ card, visual }, index) => {
    const url = buildImageUrl(prompt, ratio, index);
    const image = new Image();
    image.alt = `AI generated image: ${prompt}`;
    image.width = width;
    image.height = height;

    await new Promise((resolve) => {
      image.onload = () => {
        visual.classList.remove("loading");
        visual.replaceChildren(image);

        const actions = document.createElement("div");
        actions.className = "preview-actions";
        actions.innerHTML = `
          <a href="${url}" target="_blank" rel="noopener noreferrer" title="Open full size" aria-label="Open full size">
            <i class="fa-solid fa-expand" aria-hidden="true"></i>
          </a>
          <a href="${url}" download="ai-image-${Date.now()}-${index + 1}.jpg" title="Download image" aria-label="Download image">
            <i class="fa-solid fa-download" aria-hidden="true"></i>
          </a>
        `;
        visual.append(actions);
        resolve();
      };

      image.onerror = () => {
        card.classList.add("is-error");
        visual.classList.remove("loading");
        visual.innerHTML = `
          <div class="preview-error">
            <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
            <br />This image could not be generated. Try again.
          </div>
        `;
        resolve();
      };

      image.src = url;
    });
  }));

  const failedCount = gallery.querySelectorAll(".is-error").length;
  if (failedCount === count) {
    showStatus("Image generation is unavailable right now. Please check your connection and try again.", true);
  } else if (failedCount > 0) {
    showStatus(`${count - failedCount} of ${count} images generated successfully.`);
  } else {
    showStatus(`${count} ${count === 1 ? "image" : "images"} generated successfully.`);
  }

  generateButton.disabled = false;
  generateButton.classList.remove("is-loading");
  generateButton.innerHTML = '<i class="fa-solid fa-wand-sparkles" aria-hidden="true"></i><span>Generate</span>';
  resultsSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function clearResults() {
  gallery.innerHTML = "";
  resultsSection.hidden = true;
  showStatus("");
  promptInput.focus();
}

const savedTheme = localStorage.getItem("ai-image-theme");
setTheme(savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

promptInput.addEventListener("input", updateCharacterCount);
promptButton.addEventListener("click", getRandomPrompt);
form.addEventListener("submit", generateImages);
clearButton.addEventListener("click", clearResults);
themeButton.addEventListener("click", () => {
  setTheme(document.body.classList.contains("dark-theme") ? "light" : "dark");
});
updateCharacterCount();