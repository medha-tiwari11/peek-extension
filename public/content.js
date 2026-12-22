
let peekCard = null;
let hideTimeout = null;

function createPeekCard() {
  const card = document.createElement("div");

  card.style.cssText = `
    position: fixed;
    width: 320px;
    padding: 18px;
    background: #f8f6f2;
    color: #292722;
    border: 1px solid #e5dfd5;
    border-radius: 12px;
    box-shadow: 0 8px 30px rgba(0,0,0,0.12);
    z-index: 2147483647;
    font-family: Arial, sans-serif;
    box-sizing: border-box;
  `;

  card.addEventListener("mouseenter", () => {
    clearTimeout(hideTimeout);
  });

  card.addEventListener("mouseleave", hideCard);

  card.addEventListener("click", (event) => {
    event.stopPropagation();
  });

  const label = document.createElement("div");
  label.textContent = "A LITTLE PEEK";
  label.style.cssText = `
    font-size: 9px;
    letter-spacing: 2px;
    color: #9a8c7a;
    margin-bottom: 10px;
  `;

  const image = document.createElement("img");
  image.alt = "";
  image.style.cssText = `
    display: none;
    width: 100%;
    height: 145px;
    object-fit: cover;
    border-radius: 8px;
    margin-bottom: 13px;
    background: #eee9e0;
  `;

  const title = document.createElement("h3");
  title.style.cssText = `
    font-size: 17px;
    font-weight: 600;
    margin: 0 0 8px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  `;

  const description = document.createElement("p");
  description.style.cssText = `
    font-size: 12px;
    line-height: 1.7;
    color: #766e63;
    margin: 0 0 13px;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  `;

  const domain = document.createElement("div");
  domain.style.cssText = `
    font-size: 10px;
    color: #a99b88;
    margin-bottom: 14px;
  `;

  const save = document.createElement("button");
  save.textContent = "Save for later";
  save.style.cssText = `
    border: 1px solid #ded7cb;
    background: transparent;
    color: #51483d;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 11px;
    cursor: pointer;
    margin-right: 7px;
  `;

  const open = document.createElement("a");
  open.textContent = "Open link ↗";
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.style.cssText = `
    display: inline-block;
    background: #292722;
    color: #f8f6f2;
    text-decoration: none;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 11px;
  `;

  card.append(label, image, title, description, domain, save, open);

  return { card, image, title, description, domain, open, save };
}

function hideCard() {
  clearTimeout(hideTimeout);

  hideTimeout = setTimeout(() => {
    if (peekCard) {
      peekCard.card.remove();
      peekCard = null;
    }
  }, 350);
}

async function showCard(link) {
  clearTimeout(hideTimeout);

  if (peekCard) {
    peekCard.card.remove();
  }

  const destination = new URL(link.href);

  peekCard = createPeekCard();

  const {
    card,
    image,
    title,
    description,
    domain,
    open,
    save
  } = peekCard;

  title.textContent = "Loading preview...";
  description.textContent = "Taking a quick look at this page.";
  domain.textContent = destination.hostname;

  open.href = destination.href;

  save.onclick = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (save.disabled) return;

    save.textContent = "Saving...";
    save.disabled = true;

    try {
      const result = await chrome.runtime.sendMessage({
        type: "SAVE_LINK",
        link: {
          title: title.textContent || destination.hostname,
          url: destination.href,
          domain: destination.hostname,
          description: description.textContent,
          image: image.style.display !== "none" ? image.src : null
        }
      });

      if (result?.success) {
        save.textContent = "Saved!";
        save.style.background = "#e8e2d8";
      } else {
        save.textContent = "Try again";
        save.disabled = false;
      }
    } catch (error) {
      console.error("PEEK save error:", error);
      save.textContent = "Try again";
      save.disabled = false;
    }
  };

  document.body.appendChild(card);

  const rect = link.getBoundingClientRect();

  let left = rect.left;
  let top = rect.bottom + 10;

  if (left + 340 > window.innerWidth) {
    left = window.innerWidth - 340;
  }

  if (top + 340 > window.innerHeight) {
    top = rect.top - 350;
  }

  card.style.left = `${Math.max(10, left)}px`;
  card.style.top = `${Math.max(10, top)}px`;

  try {
    const result = await chrome.runtime.sendMessage({
      type: "GET_PAGE_PREVIEW",
      url: destination.href
    });

    if (!peekCard || peekCard.card !== card) return;

    title.textContent = result?.title || destination.hostname;

    description.textContent =
      result?.description || "Open this page to discover more.";

    domain.textContent =
      result?.domain || destination.hostname;

    if (result?.image) {
      image.onload = () => {
        if (peekCard?.card === card) {
          image.style.display = "block";
        }
      };

      image.onerror = () => {
        image.style.display = "none";
      };

      image.src = result.image;
    }

  } catch (error) {
    if (peekCard?.card === card) {
      title.textContent = destination.hostname;
      description.textContent =
        "A closer look awaits. Open this link to explore.";
    }

    console.error("PEEK preview error:", error);
  }
}

document.addEventListener("mouseover", (event) => {
  const link = event.target.closest("a");

  if (!link || !link.href) return;
  if (!/^https?:\/\//i.test(link.href)) return;

  if (peekCard && peekCard.card.contains(event.target)) return;

  showCard(link);
});

document.addEventListener("mouseout", (event) => {
  const link = event.target.closest("a");

  if (link) {
    hideCard();
  }
});
