import React from "react";
import { communitySpaces } from "../../data/community.js";

const filters = [
  { id: "trending", label: "Trending" },
  { id: "new", label: "New" },
  { id: "prompts", label: "Prompts" },
];

function filterPosts(posts, search, activeFilter) {
  const term = search.trim().toLowerCase();

  return posts
    .filter((post) => {
      if (!term) return true;
      return [post.title, post.body, ...(post.tags || [])]
        .some((value) => value.toLowerCase().includes(term));
    })
    .filter((post) => {
      if (activeFilter === "trending") return post.likes >= 7 || post.comments >= 3;
      if (activeFilter === "new") return post.time.includes("now") || post.time.includes("h");
      if (activeFilter === "prompts") return post.category === "Prompts";
      return true;
    });
}

function PostCard({ post, onLike, onSearch }) {
  return (
    <li className="vintage-card" style={{ padding: ".85rem", display: "grid", gap: ".7rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: ".75rem" }}>
        <div>
          <div className="brand-title" style={{ fontSize: "1.1rem" }}>{post.title}</div>
          <div className="form-meta" style={{ marginTop: ".25rem" }}>
            {post.author} • {post.authorRole} • {post.time}
          </div>
        </div>
        <span className="badge" style={{ background: "rgba(184,115,51,0.12)", color: "#b87333" }}>{post.category}</span>
      </div>
      <p className="tagline" style={{ margin: 0 }}>{post.body}</p>
      {post.tags?.length > 0 && (
        <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
          {post.tags.map((tag) => (
            <button key={tag} type="button" className="badge" onClick={() => onSearch(tag)}>{tag}</button>
          ))}
        </div>
      )}
      {post.replies?.length > 0 && (
        <div className="vintage-card" style={{ padding: ".6rem", background: "rgba(15,23,42,0.02)", display: "grid", gap: ".45rem" }}>
          <div className="form-meta" style={{ fontWeight: 600 }}>Community replies</div>
          {post.replies.slice(0, 2).map((reply, index) => (
            <div key={post.id + "-reply-" + index} className="form-meta" style={{ lineHeight: 1.5 }}>
              <strong>{reply.user}:</strong> {reply.text}
            </div>
          ))}
          {post.comments > post.replies.length && (
            <button type="button" className="vintage-button vintage-button--ghost" style={{ alignSelf: "flex-start" }}>
              View {post.comments} replies
            </button>
          )}
        </div>
      )}
      <div style={{ display: "flex", gap: ".65rem", flexWrap: "wrap" }}>
        <button type="button" className="vintage-button vintage-button--ghost" onClick={() => onLike(post.id)}>
          Appreciate ({post.likes})
        </button>
        <button type="button" className="vintage-button vintage-button--ghost">Comment ({post.comments})</button>
        <button type="button" className="vintage-button vintage-button--ghost">Save for later</button>
      </div>
    </li>
  );
}

function CommunitySpaceList() {
  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 className="brand-title" style={{ fontSize: "1.1rem" }}>Join a community space</h3>
        <span className="form-meta">Hand curated clubs, aligned with your bookshelf.</span>
      </div>
      <div style={{ display: "grid", gap: ".65rem" }}>
        {communitySpaces.map((space) => (
          <div key={space.id} className="vintage-card" style={{ padding: ".7rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: ".6rem" }}>
            <div>
              <div className="brand-title" style={{ fontSize: "1.05rem" }}>{space.name}</div>
              <div className="form-meta" style={{ marginTop: ".25rem" }}>{space.members} members • {space.meeting}</div>
            </div>
            <button type="button" className="vintage-button vintage-button--ghost">Request invite</button>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function CommunityFeed({ posts, token, onPublishPost, onLike }) {
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [tags, setTags] = React.useState("");
  const [error, setError] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState("trending");
  const [search, setSearch] = React.useState("");
  const filteredPosts = React.useMemo(
    () => filterPosts(posts, search, activeFilter),
    [posts, search, activeFilter],
  );

  const publishPost = (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim() || !body.trim()) {
      setError("Please provide a title and a story");
      return;
    }

    const author = (localStorage.getItem("name") || "You").split(" ")[0];
    const tagList = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
    onPublishPost({
      id: "p_" + Date.now(),
      title: title.trim(),
      author,
      authorRole: "Community Member",
      time: "now",
      body: body.trim(),
      tags: tagList,
      likes: 0,
      comments: 0,
      replies: [],
      category: tagList[0] || "General",
    });
    setTitle("");
    setBody("");
    setTags("");
  };

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="vintage-card vintage-card--padded" style={{ display: "flex", flexDirection: "column", gap: ".85rem" }}>
        <header style={{ display: "flex", flexWrap: "wrap", gap: ".75rem", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2 className="brand-title" style={{ fontSize: "1.15rem", marginBottom: ".25rem" }}>Share something with the community</h2>
            <p className="form-meta">Tell us what you're reading, planning, or organizing. Your voice sets the tone!</p>
          </div>
          <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
                className={"vintage-button " + (activeFilter === filter.id ? "" : "vintage-button--ghost")}
                style={{ minWidth: 92 }}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </header>

        <div className="vintage-card" style={{ padding: ".75rem", background: "rgba(15,23,42,0.02)" }}>
          {token ? (
            <form className="form" onSubmit={publishPost} style={{ display: "grid", gap: ".75rem" }}>
              <div className="form-row" style={{ gap: ".75rem" }}>
                <input className="input" placeholder="Catchy discussion title" value={title} onChange={(event) => setTitle(event.target.value)} />
                <input className="input" placeholder="Tags (comma-separated)" value={tags} onChange={(event) => setTags(event.target.value)} style={{ maxWidth: 240 }} />
              </div>
              <textarea className="input" placeholder="What story, idea, or update would you like to share?" value={body} onChange={(event) => setBody(event.target.value)} rows={4} />
              {error && <p className="form-meta" style={{ color: "#b91c1c" }}>{error}</p>}
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: ".75rem" }}>
                <div style={{ display: "flex", gap: ".45rem" }}>
                  <button type="button" className="vintage-button vintage-button--ghost">Add poll</button>
                  <button type="button" className="vintage-button vintage-button--ghost">Share reading list</button>
                </div>
                <button type="submit" className="vintage-button">Publish update</button>
              </div>
            </form>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: ".75rem" }}>
              <p className="form-meta" style={{ margin: 0 }}>Sign in to post, react, and join clubs.</p>
              <a className="vintage-button" href="/login">Sign in</a>
            </div>
          )}
        </div>

        <div className="vintage-card" style={{ padding: ".75rem", display: "grid", gap: ".75rem" }}>
          <input
            className="input"
            placeholder="Search discussions, tags, or readers"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search community posts"
          />
          <ul className="grid" style={{ display: "grid", gap: ".85rem" }}>
            {filteredPosts.length === 0 && (
              <li className="vintage-card" style={{ padding: ".75rem" }}>
                <p className="form-meta">No discussions match that search yet. Start a new one?</p>
              </li>
            )}
            {filteredPosts.map((post) => (
              <PostCard key={post.id} post={post} onLike={onLike} onSearch={setSearch} />
            ))}
          </ul>
        </div>

        <CommunitySpaceList />
      </div>
    </section>
  );
}
