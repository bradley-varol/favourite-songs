import { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Headphones,
  Clock3,
  Menu,
  MoreHorizontal,
  Music2,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { errorMessage, fetchProfile, pb, safeMediaUrl } from "./api.js";

const exampleTracks = [
  {
    id: "demo-1",
    position: 1,
    name: "Michael Jackson - Bad",
    media_url: "https://www.youtube.com/results?search_query=Michael+Jackson+Bad",
  },
  { id: "demo-2", position: 2, name: "Fleetwood Mac - Dreams", media_url: "" },
  {
    id: "demo-3",
    position: 3,
    name: "Frank Ocean - Pink + White",
    media_url: "",
  },
  {
    id: "demo-4",
    position: 4,
    name: "Daft Punk - Something About Us",
    media_url: "",
  },
  {
    id: "demo-5",
    position: 5,
    name: "Amy Winehouse - Back to Black",
    media_url: "",
  },
  { id: "demo-6", position: 6, name: "The Strokes - Someday", media_url: "" },
  {
    id: "demo-7",
    position: 7,
    name: "Kendrick Lamar - Money Trees",
    media_url: "",
  },
  { id: "demo-8", position: 8, name: "Sade - Smooth Operator", media_url: "" },
];

function IconButton({ label, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}

function SiteHeader({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link
          className="brand"
          to="/"
          onClick={() => setMenuOpen(false)}
          aria-label="Favourite Songs home"
        >
          <span className="brand-mark">
            <Music2 size={20} strokeWidth={2.3} />
          </span>
          <span>
            favourite<span className="brand-accent">songs.</span>
          </span>
        </Link>
        <IconButton
          label="Toggle navigation"
          className="mobile-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu size={21} />
        </IconButton>
        <nav className={`header-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          {user ? (
            <>
              <Link to={`/p/${user.profile_uuid}`} onClick={() => setMenuOpen(false)}>
                My list
              </Link>
              <button
                type="button"
                className="nav-quiet"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                Log in
              </Link>
              {/* Signups paused. Restore this button when registration reopens.
              <Link
                className="button button-small button-accent"
                to="/signup"
                onClick={() => setMenuOpen(false)}
              >
                Make your list <ArrowRight size={15} />
              </Link>
              */}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>
          favourite<span className="brand-accent">songs.</span>
        </span>
        <span>A little corner of the internet for music you love.</span>
      </div>
    </footer>
  );
}

function TrackRows({ tracks, editable = false, onCopy, onEdit, onDelete, onMove }) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!openMenuId) return undefined;
    function onPointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpenMenuId(null);
    }
    function onEscape(event) {
      if (event.key === "Escape") setOpenMenuId(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [openMenuId]);

  if (tracks.length === 0) {
    return (
      <div className="empty-list">
        <Headphones size={30} strokeWidth={1.4} />
        <h3>No songs here yet</h3>
        <p>This list is waiting for its first favourite.</p>
      </div>
    );
  }

  return (
    <ol className="track-list">
      {tracks.map((track, index) => {
        const url = safeMediaUrl(track.media_url);
        const menuOpen = openMenuId === track.id;
        return (
          <li className="track-row" key={track.id}>
            <span className="track-number">{String(index + 1).padStart(2, "0")}</span>
            <div className="track-main">
              <span className="track-name">{track.name}</span>
              {url && (
                <a className="track-link" href={url} target="_blank" rel="noopener noreferrer">
                  Listen <ExternalLink size={13} />
                </a>
              )}
            </div>
            {editable && (
              <div className="track-actions">
                <IconButton
                  label={`Move ${track.name} up`}
                  onClick={() => onMove(track, "up")}
                  disabled={index === 0}
                >
                  <ArrowUp size={16} />
                </IconButton>
                <IconButton
                  label={`Move ${track.name} down`}
                  onClick={() => onMove(track, "down")}
                  disabled={index === tracks.length - 1}
                >
                  <ArrowDown size={16} />
                </IconButton>
                <div className="track-menu-wrap" ref={menuOpen ? menuRef : null}>
                  <IconButton
                    label={`Options for ${track.name}`}
                    aria-expanded={menuOpen}
                    aria-haspopup="true"
                    onClick={() => setOpenMenuId(menuOpen ? null : track.id)}
                  >
                    <MoreHorizontal size={18} />
                  </IconButton>
                  {menuOpen && (
                    <div className="track-menu">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onCopy(track);
                        }}
                      >
                        <Copy size={15} /> Copy to another list
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          onEdit(track);
                        }}
                      >
                        <Pencil size={15} /> Edit
                      </button>
                      <button
                        type="button"
                        className="danger-text"
                        onClick={() => {
                          setOpenMenuId(null);
                          onDelete(track);
                        }}
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function HomePage({ user }) {
  return (
    <>
      <main>
        <section className="hero container">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="pulse-dot" /> Your personal soundtrack
            </span>
            <h1>
              The songs
              <br />
              that <em>stay.</em>
            </h1>
            <p>
              Keep your all-time favourites and your favourite songs by genre in one simple place.
              Make a list. Share the link. Let the music speak for itself.
            </p>
            <div className="hero-actions">
              {/* Signups paused. Restore the /signup target and "Make your list" label to reopen.
              <Link
                className="button button-accent"
                to={user ? `/p/${user.profile_uuid}` : "/signup"}
              >
                {user ? "Open my list" : "Make your list"} <ArrowRight size={17} />
              </Link>
              */}
              <Link
                className="button button-accent"
                to={user ? `/p/${user.profile_uuid}` : "/login"}
              >
                {user ? "Open my list" : "Log in"} <ArrowRight size={17} />
              </Link>
              <a className="text-link" href="#example">
                See an example <ArrowDown size={15} />
              </a>
            </div>
            <div className="hero-note">
              <span className="hero-note-line" /> No ratings. No algorithms. Just your picks.
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="vinyl-record">
              <div className="vinyl-label">
                <Music2 size={32} strokeWidth={1.5} />
              </div>
            </div>
            <span className="floating-note note-one">♪</span>
            <span className="floating-note note-two">♫</span>
          </div>
        </section>

        <section className="example-section" id="example">
          <div className="container">
            <div className="section-intro">
              <div>
                <span className="eyebrow">A little preview</span>
                <h2>Everyone has a list.</h2>
              </div>
              <p>Here’s what one could look like. Yours is entirely up to you.</p>
            </div>
            <div className="example-card">
              <div className="example-card-head">
                <div>
                  <span className="micro-label">A SAMPLE LIST</span>
                  <h3>All Time Favourites</h3>
                </div>
                <span className="example-badge">8 songs</span>
              </div>
              <div className="example-tabs">
                <span className="example-tab active">All Time</span>
                <span className="example-tab">Hip Hop</span>
                <span className="example-tab">Rock</span>
              </div>
              <TrackRows tracks={exampleTracks} />
              <div className="example-card-foot">
                <span>Your list can hold up to 50 songs per tab.</span>
                <span>
                  Made to share <ArrowRight size={14} />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="closing-section container">
          <span className="eyebrow">Keep it personal</span>
          <h2>
            Some songs deserve
            <br />
            <em>their own little place.</em>
          </h2>
          {/* Signups paused. Restore this link when registration reopens.
          <Link className="button button-outline" to={user ? `/p/${user.profile_uuid}` : "/signup"}>
            Start your list <ArrowRight size={17} />
          </Link>
          */}
          <Link className="button button-outline" to={user ? `/p/${user.profile_uuid}` : "/login"}>
            {user ? "Open my list" : "Log in"} <ArrowRight size={17} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

function AuthPage({ mode, user }) {
  const navigate = useNavigate();
  const [values, setValues] = useState({
    username: "",
    email: "",
    password: "",
    passwordConfirm: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";

  if (user) return <Navigate to={`/p/${user.profile_uuid}`} replace />;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isSignup) {
        if (values.password !== values.passwordConfirm) throw new Error("Passwords do not match.");
        await pb.collection("users").create(values);
      }
      const result = await pb.collection("users").authWithPassword(values.email, values.password);
      navigate(`/p/${result.record.profile_uuid}`, { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  return (
    <main className="auth-page container">
      <div className="auth-aside">
        <span className="eyebrow">
          <span className="pulse-dot" /> A space for your favourites
        </span>
        <h1>
          {isSignup ? (
            <>
              Start with
              <br />
              <em>one song.</em>
            </>
          ) : (
            <>
              Welcome
              <br />
              <em>back.</em>
            </>
          )}
        </h1>
        <p>
          {isSignup
            ? "Build the soundtrack that feels like you. Your list is ready whenever you are."
            : "Your favourites are right where you left them."}
        </p>
        <div className="auth-decoration">
          <Music2 size={52} strokeWidth={1} />
        </div>
      </div>
      <div className="auth-card">
        <span className="micro-label">{isSignup ? "CREATE AN ACCOUNT" : "YOUR ACCOUNT"}</span>
        <h2>{isSignup ? "Make your list" : "Log in"}</h2>
        <p className="auth-card-subtitle">
          {isSignup ? "Just the basics, then the fun part." : "Pick up where the music left off."}
        </p>
        <form onSubmit={submit}>
          {isSignup && (
            <label>
              Username
              <input
                autoComplete="username"
                required
                minLength={3}
                maxLength={30}
                pattern="[A-Za-z0-9_]+"
                value={values.username}
                onChange={(event) => update("username", event.target.value)}
                placeholder="yourname"
              />
              <small>Letters, numbers, and underscores.</small>
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              minLength={8}
              value={values.password}
              onChange={(event) => update("password", event.target.value)}
              placeholder="At least 8 characters"
            />
          </label>
          {isSignup && (
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={values.passwordConfirm}
                onChange={(event) => update("passwordConfirm", event.target.value)}
                placeholder="One more time"
              />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-accent button-full" type="submit" disabled={busy}>
            {busy ? "One moment…" : isSignup ? "Create account" : "Log in"}
            <ArrowRight size={17} />
          </button>
        </form>
        {/* Signups paused. Restore this switch when registration reopens.
        <p className="auth-switch">
          {isSignup ? "Already have an account?" : "New around here?"}{" "}
          <Link to={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>
        */}
      </div>
    </main>
  );
}

function GenreDialog({ genre, onSave, onClose }) {
  const [name, setName] = useState(genre?.name || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    function onEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose]);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave(name, genre?.id);
      onClose();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="modal-backdrop genre-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="genre-dialog-title"
      >
        <div className="modal-head">
          <div>
            <span className="micro-label">YOUR LISTS</span>
            <h2 id="genre-dialog-title">{genre ? "Rename genre" : "Add a genre"}</h2>
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <form onSubmit={submit}>
          <label>
            Genre name
            <input
              autoFocus
              required
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Hip Hop"
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-accent" disabled={busy}>
              {busy ? "Saving…" : genre ? "Save name" : "Create genre"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TrackDialog({ track, activeTab, tabs, onSave, onClose }) {
  const [name, setName] = useState(track?.name || "");
  const [mediaUrl, setMediaUrl] = useState(track?.media_url || "");
  const [tab, setTab] = useState(track ? track.tab_id || "" : activeTab || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({ name, media_url: mediaUrl, tab_id: tab }, track?.id);
      onClose();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="track-dialog-title"
      >
        <div className="modal-head">
          <div>
            <span className="micro-label">A FAVOURITE SONG</span>
            <h2 id="track-dialog-title">{track ? "Edit song" : "Add a song"}</h2>
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <form onSubmit={submit}>
          <label>
            Song name
            <input
              autoFocus
              required
              maxLength={200}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Artist - Song"
            />
          </label>
          <label>
            List
            <select value={tab} onChange={(event) => setTab(event.target.value)}>
              <option value="">All Time</option>
              {tabs.map((genre) => (
                <option key={genre.id} value={genre.id}>
                  {genre.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Link to listen <span className="optional">optional</span>
            <input
              type="url"
              value={mediaUrl}
              onChange={(event) => setMediaUrl(event.target.value)}
              placeholder="https://open.spotify.com/..."
            />
            <small>Spotify, YouTube, SoundCloud, or any web link.</small>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-accent" disabled={busy}>
              {busy ? "Saving…" : track ? "Save changes" : "Add song"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CopyDialog({ track, tabs, onCopy, onClose }) {
  const [copyTo, setCopyTo] = useState("__choose__");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sourceTab = track.tab_id || "";

  useEffect(() => {
    function onEscape(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [onClose]);

  async function submit(event) {
    event.preventDefault();
    if (copyTo === "__choose__") {
      setError("Choose a list to copy to.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onCopy(track, copyTo);
      onClose();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="copy-dialog-title"
      >
        <div className="modal-head">
          <div>
            <span className="micro-label">A FAVOURITE SONG</span>
            <h2 id="copy-dialog-title">Copy to another list</h2>
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
        <p className="copy-song-name">{track.name}</p>
        <form onSubmit={submit}>
          <label>
            Copy to
            <select autoFocus value={copyTo} onChange={(event) => setCopyTo(event.target.value)}>
              <option value="__choose__" disabled>
                Choose another list
              </option>
              {sourceTab !== "" && <option value="">All Time</option>}
              {tabs
                .filter((genre) => genre.id !== sourceTab)
                .map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
            </select>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-accent" disabled={busy}>
              {busy ? "Copying…" : "Copy song"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProfilePage({ user }) {
  const { uuid } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loadedUuid, setLoadedUuid] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [genreEditor, setGenreEditor] = useState(undefined);
  const [trackEditor, setTrackEditor] = useState(undefined);
  const [copyEditor, setCopyEditor] = useState(undefined);
  const [genreMenuOpen, setGenreMenuOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState("edit");
  const selectedId = searchParams.get("tab") || "";

  const refresh = useCallback(async () => {
    try {
      const profile = await fetchProfile(uuid);
      setData(profile);
      setLoadError("");
    } catch (caught) {
      setLoadError(caught?.status === 404 ? "This list doesn't exist." : errorMessage(caught));
    } finally {
      setLoadedUuid(uuid);
    }
  }, [uuid]);

  useEffect(() => {
    let active = true;
    fetchProfile(uuid)
      .then((profile) => {
        if (!active) return;
        setData(profile);
        setLoadError("");
      })
      .catch((caught) => {
        if (!active) return;
        setLoadError(caught?.status === 404 ? "This list doesn't exist." : errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoadedUuid(uuid);
      });
    return () => {
      active = false;
    };
  }, [uuid]);

  const isOwner = Boolean(user && user.profile_uuid === uuid);
  const canEdit = isOwner && displayMode === "edit";
  const tabs = data?.tabs || [];
  const activeTab = tabs.find((tab) => tab.id === selectedId);
  const activeId = activeTab?.id || "";
  const tracks = (data?.tracks || [])
    .filter((track) => (track.tab_id || "") === activeId)
    .sort((a, b) => a.position - b.position);
  const latestUpdate = [
    data?.profile.created,
    activeTab ? activeTab.updated : data?.profile.updated,
    ...tracks.map((track) => track.updated),
  ]
    .filter(Boolean)
    .sort()
    .at(-1);

  function chooseTab(id) {
    setNotice("");
    setSearchParams(id ? { tab: id } : {});
    setGenreMenuOpen(false);
  }
  async function saveGenre(name, id) {
    const result = id
      ? await pb.collection("tabs").update(id, { name })
      : await pb.collection("tabs").create({ name });
    await refresh();
    if (!id) chooseTab(result.id);
  }
  async function deleteGenre() {
    if (!activeTab || !window.confirm(`Delete ${activeTab.name} and all its songs?`)) return;
    try {
      await pb.collection("tabs").delete(activeTab.id);
      chooseTab("");
      await refresh();
    } catch (caught) {
      setNotice(errorMessage(caught));
    }
  }
  async function saveTrack(values, id) {
    if (id) await pb.collection("tracks").update(id, values);
    else await pb.collection("tracks").create(values);
    await refresh();
  }
  async function copyTrack(track, copyTo) {
    await pb.send(`/api/faves/tracks/${encodeURIComponent(track.id)}/copy`, {
      method: "POST",
      body: { copy_to: copyTo },
    });
    await refresh();
    setNotice("Song copied to another list.");
  }
  async function deleteTrack(track) {
    if (!window.confirm(`Remove “${track.name}” from this list?`)) return;
    try {
      await pb.collection("tracks").delete(track.id);
      await refresh();
    } catch (caught) {
      setNotice(errorMessage(caught));
    }
  }
  async function moveTrack(track, direction) {
    try {
      await pb.send(`/api/faves/tracks/${encodeURIComponent(track.id)}/move`, {
        method: "POST",
        body: { direction },
      });
      await refresh();
    } catch (caught) {
      setNotice(errorMessage(caught));
    }
  }
  if (loadedUuid !== uuid)
    return (
      <main className="container state-page">
        <div className="loading-disc" />
        <p>Finding this list…</p>
      </main>
    );
  if (loadError)
    return (
      <main className="container state-page">
        <Music2 size={36} />
        <h1>Nothing playing here.</h1>
        <p>{loadError}</p>
        <Link className="button button-accent" to="/">
          Back home <ArrowRight size={16} />
        </Link>
      </main>
    );

  return (
    <>
      <main className="profile-page container">
        <div className="profile-heading">
          <div className="profile-identity">
            <div>
              <span className="micro-label">CURATED BY</span>
              <h1>
                {data.profile.username}
                <span className="heading-period">.</span>
              </h1>
            </div>
          </div>
          <div className="profile-heading-actions">
            {isOwner && (
              <div className="profile-mode-toggle" role="group" aria-label="Profile mode">
                <button
                  type="button"
                  className={displayMode === "edit" ? "active" : ""}
                  aria-pressed={displayMode === "edit"}
                  onClick={() => setDisplayMode("edit")}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={displayMode === "view" ? "active" : ""}
                  aria-pressed={displayMode === "view"}
                  onClick={() => {
                    setDisplayMode("view");
                    setGenreMenuOpen(false);
                    setGenreEditor(undefined);
                    setTrackEditor(undefined);
                    setCopyEditor(undefined);
                  }}
                >
                  View
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="profile-content">
          <div className="tabs-strip">
            <div className="tabs-strip-content" role="group" aria-label="Song lists">
              <button
                type="button"
                aria-current={!activeId ? "page" : undefined}
                className={`tab-button ${!activeId ? "active" : ""}`}
                onClick={() => chooseTab("")}
              >
                All Time <span>{data.tracks.filter((track) => !track.tab_id).length}</span>
              </button>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={activeId === tab.id ? "page" : undefined}
                  className={`tab-button ${activeId === tab.id ? "active" : ""}`}
                  onClick={() => chooseTab(tab.id)}
                >
                  {tab.name}{" "}
                  <span>{data.tracks.filter((track) => track.tab_id === tab.id).length}</span>
                </button>
              ))}
              {canEdit && (
                <button
                  className="button button-outline button-small tab-add"
                  type="button"
                  onClick={() => setGenreEditor(null)}
                >
                  <Plus size={16} /> Add genre
                </button>
              )}
            </div>
          </div>
          <div className="list-panel">
            <div className="list-panel-heading">
              <div>
                <span className="micro-label">{activeTab ? "GENRE LIST" : "THE ESSENTIALS"}</span>
                <h3>
                  {activeTab?.name || "All Time"}
                  <span className="heading-period">.</span>
                </h3>
              </div>
              <div className="list-panel-tools">
                {canEdit && activeTab && (
                  <div className="genre-menu-wrap">
                    <IconButton
                      label="Genre options"
                      onClick={() => setGenreMenuOpen(!genreMenuOpen)}
                    >
                      <MoreHorizontal size={20} />
                    </IconButton>
                    {genreMenuOpen && (
                      <div className="genre-menu">
                        <button
                          type="button"
                          onClick={() => {
                            setGenreEditor(activeTab);
                            setGenreMenuOpen(false);
                          }}
                        >
                          Rename genre
                        </button>
                        <button
                          type="button"
                          className="danger-text"
                          onClick={() => {
                            setGenreMenuOpen(false);
                            deleteGenre();
                          }}
                        >
                          Delete genre
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {canEdit && (
                  <button
                    className="button button-accent button-small"
                    type="button"
                    onClick={() => setTrackEditor(null)}
                    disabled={tracks.length >= 50}
                  >
                    <Plus size={16} /> Add song
                  </button>
                )}
              </div>
            </div>
            {notice && (
              <div className="notice" role="status">
                <Check size={15} /> {notice}
                <IconButton label="Dismiss message" onClick={() => setNotice("")}>
                  <X size={14} />
                </IconButton>
              </div>
            )}
            <TrackRows
              key={`${activeId}:${canEdit}`}
              tracks={tracks}
              editable={canEdit}
              onCopy={(track) => setCopyEditor(track)}
              onEdit={(track) => setTrackEditor(track)}
              onDelete={deleteTrack}
              onMove={moveTrack}
            />
            <div className="list-panel-foot">
              <span>
                {canEdit
                  ? "Move songs with the arrows. Add up to 50 per list."
                  : "A list of songs worth sharing."}
              </span>
              {latestUpdate && (
                <span>
                  <Clock3 size={15} /> Last updated at{" "}
                  <time dateTime={latestUpdate}>
                    {new Date(latestUpdate).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                </span>
              )}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
      {genreEditor !== undefined && (
        <GenreDialog
          genre={genreEditor}
          onSave={saveGenre}
          onClose={() => setGenreEditor(undefined)}
        />
      )}
      {trackEditor !== undefined && (
        <TrackDialog
          track={trackEditor}
          activeTab={activeId}
          tabs={tabs}
          onSave={saveTrack}
          onClose={() => setTrackEditor(undefined)}
        />
      )}
      {copyEditor !== undefined && (
        <CopyDialog
          track={copyEditor}
          tabs={tabs}
          onCopy={copyTrack}
          onClose={() => setCopyEditor(undefined)}
        />
      )}
    </>
  );
}

function NotFoundPage() {
  return (
    <main className="container state-page">
      <Music2 size={36} />
      <h1>Wrong track.</h1>
      <p>That page isn't on this list.</p>
      <Link className="button button-accent" to="/">
        Back home <ArrowRight size={16} />
      </Link>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(pb.authStore.record);
  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((_token, record) => setUser(record), true);
    if (pb.authStore.isValid)
      pb.collection("users")
        .authRefresh()
        .catch(() => pb.authStore.clear());
    return unsubscribe;
  }, []);
  return (
    <div className="app-shell">
      <SiteHeader user={user} onLogout={() => pb.authStore.clear()} />
      <Routes>
        <Route path="/" element={<HomePage user={user} />} />
        {/* Signups paused. Restore this route when registration reopens.
        <Route path="/signup" element={<AuthPage mode="signup" user={user} />} />
        */}
        <Route path="/signup" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<AuthPage mode="login" user={user} />} />
        <Route path="/p/:uuid" element={<ProfilePage user={user} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}
