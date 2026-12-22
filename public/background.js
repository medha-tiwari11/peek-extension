
const previewCache = new Map();

function getMeta(html, property) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];

  for (const tag of tags) {
    const name = tag.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1];

    if (name?.toLowerCase() === property.toLowerCase()) {
      return tag.match(/\bcontent=["']([^"']*)["']/i)?.[1] || null;
    }
  }

  return null;
}

function cleanText(text) {
  return text
    ?.replace(/<[^>]*>/g, " ")
    ?.replace(/&amp;/g, "&")
    ?.replace(/&quot;/g, '"')
    ?.replace(/&#39;/g, "'")
    ?.replace(/&nbsp;/g, " ")
    ?.replace(/\s+/g, " ")
    ?.trim();
}

function getPageSummary(html) {
  const paragraphs = html.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];

  for (const paragraph of paragraphs) {
    const text = cleanText(paragraph);

    if (text && text.length > 80) {
      return text.length > 220
        ? text.slice(0, 217).trim() + "..."
        : text;
    }
  }

  return null;
}

async function getDirectPreview(url) {
  const response = await fetch(url, {
    credentials: "omit"
  });

  if (!response.ok) throw new Error("Page request failed");

  const html = await response.text();

  const title = cleanText(
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
  );

  const description =
    getMeta(html, "og:description") ||
    getMeta(html, "description") ||
    getMeta(html, "twitter:description") ||
    getPageSummary(html) ||
    "Open this page to discover more.";

  return {
    title: title || new URL(url).hostname,
    description: cleanText(description),
    image:
      getMeta(html, "og:image") ||
      getMeta(html, "twitter:image") ||
      null,
    domain: new URL(url).hostname
  };
}

async function getMicrolinkPreview(url) {
  const apiUrl =
    "https://api.microlink.io/?url=" + encodeURIComponent(url);

  const response = await fetch(apiUrl);

  if (!response.ok) {
    throw new Error("Microlink request failed: " + response.status);
  }

  const result = await response.json();

  if (result.status !== "success" || !result.data) {
    throw new Error("Microlink could not retrieve this page");
  }

  return {
    title: result.data.title || new URL(url).hostname,
    description:
      cleanText(result.data.description) ||
      "Open this page to discover more.",
    image: result.data.image?.url || null,
    domain: new URL(url).hostname
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  if (message.type === "SAVE_LINK") {
    chrome.storage.local.get({ peekLinks: [] }, (data) => {
      const links = data.peekLinks || [];
      const link = message.link;

      if (!links.some(item => item.url === link.url)) {
        links.unshift(link);
      }

      chrome.storage.local.set({ peekLinks: links }, () => {
        sendResponse({ success: true });
      });
    });

    return true;
  }

  if (message.type === "GET_PAGE_PREVIEW") {
    const url = message.url;

    if (!url || !/^https?:\/\//i.test(url)) {
      sendResponse({ error: "Invalid URL" });
      return;
    }

    if (previewCache.has(url)) {
      sendResponse(previewCache.get(url));
      return;
    }

    (async () => {
      try {
        let result;

        try {
          result = await getMicrolinkPreview(url);
        } catch (error) {
          console.warn("PEEK: Microlink failed. Trying direct preview.", error);
          result = await getDirectPreview(url);
        }

        previewCache.set(url, result);
        sendResponse(result);

      } catch (error) {
        console.error("PEEK preview error:", error);

        sendResponse({
          title: new URL(url).hostname,
          description: "A closer look awaits. Open this link to explore.",
          image: null,
          domain: new URL(url).hostname,
          error: true
        });
      }
    })();

    return true;
  }
});
