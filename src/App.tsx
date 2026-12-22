
import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

type ReadingStatus = "Unread" | "Reading" | "Completed";

type SavedLink = {
  title: string;
  url: string;
  domain: string;
  description?: string;
  image?: string | null;
  folder?: string;
  status?: ReadingStatus;
};

const DEFAULT_FOLDERS = [
  "Read Later",
  "Tech & Coding",
  "Inspiration",
  "Articles",
  "Watch Later",
];

const STATUSES: ReadingStatus[] = [
  "Unread",
  "Reading",
  "Completed",
];

const SMART_CATEGORIES = [
  "Technology",
  "Design",
  "Learning",
  "Entertainment",
  "Other",
];

function getSmartCategory(link: SavedLink): string {
  const content = `${link.title} ${link.domain} ${link.description || ""}`.toLowerCase();

  if (
    /youtube|netflix|spotify|music|movie|film|podcast|stream|anime/.test(content)
  ) return "Entertainment";

  if (
    /design|art|photo|photography|illustration|creative|fashion|inspiration|behance|dribbble/.test(content)
  ) return "Design";

  if (
    /course|tutorial|learn|education|lecture|study|guide|documentation|book|research/.test(content)
  ) return "Learning";

  if (
    /github|stackoverflow|developer|programming|coding|technology|software|javascript|python|react|nextjs|tech/.test(content)
  ) return "Technology";

  return "Other";
}

function App() {
  const [links, setLinks] = useState<SavedLink[]>([]);
  const [folders, setFolders] = useState<string[]>(DEFAULT_FOLDERS);
  const [url, setUrl] = useState("");
  const [search, setSearch] = useState("");
  const [activeFolder, setActiveFolder] = useState("All links");
  const [activeStatus, setActiveStatus] = useState("All");
  const [activeCategory, setActiveCategory] = useState("All topics");
  const [addToFolder, setAddToFolder] = useState("Read Later");
  const [newFolder, setNewFolder] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showFolders, setShowFolders] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const chromeStorage = (globalThis as any).chrome?.storage?.local;

  useEffect(() => {
    if (!chromeStorage) {
      setLoaded(true);
      return;
    }

    chromeStorage.get(
      { peekLinks: [], peekFolders: DEFAULT_FOLDERS },
      (data: any) => {
        const savedFolders: string[] = Array.isArray(data.peekFolders)
          ? data.peekFolders
          : DEFAULT_FOLDERS;

        const availableFolders = savedFolders.includes("Read Later")
          ? savedFolders
          : ["Read Later", ...savedFolders];

        const migratedLinks: SavedLink[] = (
          Array.isArray(data.peekLinks) ? data.peekLinks : []
        ).map((link: SavedLink) => ({
          ...link,
          folder: availableFolders.includes(link.folder || "")
            ? link.folder
            : "Read Later",
          status: STATUSES.includes(link.status as ReadingStatus)
            ? link.status
            : "Unread",
        }));

        setFolders(availableFolders);
        setLinks(migratedLinks);
        setLoaded(true);

        chromeStorage.set({
          peekLinks: migratedLinks,
          peekFolders: availableFolders,
        });
      }
    );
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd + K or / to search, Escape to clear.
  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT";

      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key === "Escape") {
        setSearch("");
        searchRef.current?.blur();
      }
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, []);

  function updateLinks(updatedLinks: SavedLink[]) {
    setLinks(updatedLinks);
    chromeStorage?.set({ peekLinks: updatedLinks });
  }

  function updateFolders(updatedFolders: string[]) {
    setFolders(updatedFolders);
    chromeStorage?.set({ peekFolders: updatedFolders });
  }

  function addLink() {
    if (!url.trim()) return;

    try {
      const parsed = new URL(
        url.startsWith("http") ? url : `https://${url}`
      );

      if (links.some((link) => link.url === parsed.href)) {
        alert("This link is already saved!");
        return;
      }

      updateLinks([
        {
          title: parsed.hostname,
          url: parsed.href,
          domain: parsed.hostname,
          description: "Saved for later.",
          folder: addToFolder,
          status: "Unread",
        },
        ...links,
      ]);

      setUrl("");
      setShowAdd(false);
    } catch {
      alert("Please enter a valid website address.");
    }
  }

  function createFolder() {
    const name = newFolder.trim();

    if (!name) return;

    if (folders.some((folder) => folder.toLowerCase() === name.toLowerCase())) {
      alert("This folder already exists!");
      return;
    }

    updateFolders([...folders, name]);
    setNewFolder("");
    setActiveFolder(name);
    setAddToFolder(name);
  }

  function moveLink(url: string, folder: string) {
    updateLinks(
      links.map((link) =>
        link.url === url ? { ...link, folder } : link
      )
    );
  }

  function updateStatus(url: string, status: ReadingStatus) {
    updateLinks(
      links.map((link) =>
        link.url === url ? { ...link, status } : link
      )
    );
  }

  function deleteFolder(folder: string) {
    if (folder === "Read Later") {
      alert("Read Later is your default folder and cannot be deleted.");
      return;
    }

    if (
      !window.confirm(
        `Delete "${folder}"? Its saved links will move to Read Later.`
      )
    ) return;

    updateFolders(folders.filter((item) => item !== folder));

    updateLinks(
      links.map((link) =>
        link.folder === folder
          ? { ...link, folder: "Read Later" }
          : link
      )
    );

    if (activeFolder === folder) setActiveFolder("All links");
    if (addToFolder === folder) setAddToFolder("Read Later");
  }

  const filteredLinks = useMemo(() => {
    return links.filter((link) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        link.title,
        link.domain,
        link.url,
        link.description || "",
      ].some((value) => value.toLowerCase().includes(query));

      const matchesFolder =
        activeFolder === "All links" || link.folder === activeFolder;

      const matchesStatus =
        activeStatus === "All" || (link.status || "Unread") === activeStatus;

      const matchesCategory =
        activeCategory === "All topics" ||
        getSmartCategory(link) === activeCategory;

      return (
        matchesSearch &&
        matchesFolder &&
        matchesStatus &&
        matchesCategory
      );
    });
  }, [links, search, activeFolder, activeStatus, activeCategory]);

  const statusCounts = useMemo(() => ({
    Unread: links.filter((link) => (link.status || "Unread") === "Unread").length,
    Reading: links.filter((link) => link.status === "Reading").length,
    Completed: links.filter((link) => link.status === "Completed").length,
  }), [links]);

  const categoryCounts = useMemo(() => {
    return SMART_CATEGORIES.map((category) => ({
      name: category,
      count: links.filter(
        (link) => getSmartCategory(link) === category
      ).length,
    }));
  }, [links]);

  if (!loaded) return null;

  return (
    <main className="peek">
      <header className="header">
        <div className="logo">peek<span>.</span></div>
        <div className="status">
          <span className="status-dot" />
          YOUR LITTLE WEB COMPANION
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">A LITTLE SPACE TO EXPLORE</p>
        <h1>The internet,<br />a little more organised.</h1>
        <p className="subtitle">
          Keep interesting things close.
          Explore without losing your place.
        </p>
      </section>

      <section className="saved-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">YOUR COLLECTION</p>
            <h2>Saved peeks <span>({links.length})</span></h2>
          </div>

          <button
            className="add-button"
            onClick={() => setShowAdd(!showAdd)}
          >
            {showAdd ? "Close" : "+ Add"}
          </button>
        </div>

        {showAdd && (
          <div className="add-form">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addLink()}
              placeholder="Paste a website link..."
            />

            <select
              value={addToFolder}
              onChange={(e) => setAddToFolder(e.target.value)}
            >
              {folders.map((folder) => (
                <option key={folder} value={folder}>{folder}</option>
              ))}
            </select>

            <button onClick={addLink}>Save link</button>
          </div>
        )}

        <div className="reading-overview">
          <div className="reading-stat">
            <span className="reading-number">{statusCounts.Unread}</span>
            <span>Unread</span>
          </div>
          <div className="reading-stat">
            <span className="reading-number">{statusCounts.Reading}</span>
            <span>Reading</span>
          </div>
          <div className="reading-stat">
            <span className="reading-number">{statusCounts.Completed}</span>
            <span>Completed</span>
          </div>
        </div>

        <div className="folder-section">
          <div className="folder-heading">
            <p className="eyebrow">YOUR FOLDERS</p>
            <button
              className="folder-manage-button"
              onClick={() => setShowFolders(!showFolders)}
            >
              {showFolders ? "Done" : "+ New folder"}
            </button>
          </div>

          {showFolders && (
            <div className="folder-create">
              <input
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createFolder()}
                placeholder="Name your folder..."
              />
              <button onClick={createFolder}>Create</button>
            </div>
          )}

          <div className="folder-list">
            <button
              className={`folder-chip ${activeFolder === "All links" ? "active" : ""}`}
              onClick={() => setActiveFolder("All links")}
            >
              All links <span>{links.length}</span>
            </button>

            {folders.map((folder) => (
              <div className="folder-chip-wrap" key={folder}>
                <button
                  className={`folder-chip ${activeFolder === folder ? "active" : ""}`}
                  onClick={() => setActiveFolder(folder)}
                >
                  {folder}
                  <span>
                    {links.filter((link) => link.folder === folder).length}
                  </span>
                </button>

                {showFolders && folder !== "Read Later" && (
                  <button
                    className="folder-delete"
                    onClick={() => deleteFolder(folder)}
                    aria-label={`Delete ${folder}`}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="smart-section">
          <p className="eyebrow">SMART COLLECTIONS</p>
          <div className="smart-list">
            <button
              className={`folder-chip ${activeCategory === "All topics" ? "active" : ""}`}
              onClick={() => setActiveCategory("All topics")}
            >
              All topics
            </button>

            {categoryCounts.map((category) => (
              <button
                key={category.name}
                className={`folder-chip ${activeCategory === category.name ? "active" : ""}`}
                onClick={() => setActiveCategory(category.name)}
              >
                {category.name}
                <span>{category.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="collection-tools">
          <input
            ref={searchRef}
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your saved links...  ( / )"
          />

          <div className="filter-row">
            <span className="active-folder-label">
              {activeFolder} · {activeCategory}
            </span>
            <span className="collection-count">
              {filteredLinks.length} shown
            </span>
          </div>

          <div className="status-filters">
            {["All", ...STATUSES].map((status) => (
              <button
                key={status}
                className={`status-filter ${activeStatus === status ? "active" : ""}`}
                onClick={() => setActiveStatus(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="link-list">
          {filteredLinks.length === 0 ? (
            <p className="empty">
              {search
                ? "No matching links found."
                : "Nothing here yet. Save something interesting."}
            </p>
          ) : (
            filteredLinks.map((link) => (
              <article className="link-card" key={link.url}>
                {link.image ? (
                  <img
                    src={link.image}
                    alt=""
                    className="saved-thumbnail"
                  />
                ) : (
                  <div className="link-icon">↗</div>
                )}

                <div className="link-info">
                  <h3>{link.title}</h3>
                  <p>{link.domain}</p>

                  <p className="saved-description">
                    {link.description || "No description available."}
                  </p>

                  <div className="link-controls">
                    <select
                      className="link-folder-select"
                      value={link.folder || "Read Later"}
                      onChange={(e) => moveLink(link.url, e.target.value)}
                      aria-label="Move link to folder"
                    >
                      {folders.map((folder) => (
                        <option key={folder} value={folder}>{folder}</option>
                      ))}
                    </select>

                    <select
                      className="link-status-select"
                      value={link.status || "Unread"}
                      onChange={(e) =>
                        updateStatus(link.url, e.target.value as ReadingStatus)
                      }
                      aria-label="Reading status"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  className="remove-button"
                  onClick={() =>
                    updateLinks(links.filter((item) => item.url !== link.url))
                  }
                  aria-label="Remove saved link"
                >
                  ×
                </button>

                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="open-link"
                  aria-label="Open saved link"
                />
              </article>
            ))
          )}
        </div>
      </section>

      <footer>
        <span>PEEK · 001</span>
        <span>A LITTLE MORE ROOM TO EXPLORE.</span>
      </footer>
    </main>
  );
}

export default App;
