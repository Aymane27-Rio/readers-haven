import React from "react";
import Navbar from "../components/Navbar.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import CommunityFeed from "../components/community/CommunityFeed.jsx";
import CommunitySidebar from "../components/community/CommunitySidebar.jsx";
import { initialPosts } from "../data/community.js";
import { genreData } from "../data/genres.js";
import { API_ORIGIN } from "../services/apiBase.js";

export default function Community() {
  const token = React.useMemo(() => localStorage.getItem("token"), []);
  const [posts, setPosts] = React.useState(initialPosts);
  const [quotes, setQuotes] = React.useState([]);

  React.useEffect(() => {
    if (!token) return;

    const loadQuotes = async () => {
      try {
        const response = await fetch(API_ORIGIN + "/quotes", {
          headers: { Authorization: "Bearer " + token },
        });
        if (!response.ok) return;

        const data = await response.json();
        setQuotes(data.slice(0, 5));
      } catch {
        // Quotes are optional content on the community page.
      }
    };

    void loadQuotes();
  }, [token]);

  const topGenres = React.useMemo(() => {
    const entries = Object.entries(genreData).map(([genre, items]) => ({
      genre,
      count: items.length,
    }));
    return entries.sort((a, b) => b.count - a.count).slice(0, 8);
  }, []);

  const publishPost = (post) => {
    setPosts((currentPosts) => [post, ...currentPosts]);
  };

  const likePost = (postId) => {
    setPosts((currentPosts) => currentPosts.map((post) => (
      post.id === postId ? { ...post, likes: post.likes + 1 } : post
    )));
  };

  return (
    <>
      <Navbar />
      <Breadcrumbs />
      <main
        className="page-container pattern-bg section centered"
        style={{ marginTop: "clamp(1.5rem, 4vh, 3rem)" }}
      >
        <div className="wrap">
          <section
            className="vintage-card vintage-card--padded"
            style={{
              marginBottom: "1.25rem",
              background: "linear-gradient(135deg, rgba(184,115,51,0.12), rgba(30,41,59,0.06))",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: ".85rem" }}>
              <div>
                <p
                  className="form-meta"
                  style={{ fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#b87333" }}
                >
                  Community Hub
                </p>
                <h1 className="brand-title brand-title--lg" style={{ marginBottom: ".25rem" }}>
                  Readers Haven Community
                </h1>
                <p className="tagline" style={{ maxWidth: 640 }}>
                  Swap recommendations, join pop-up reading sprints, and celebrate stories with book lovers across Morocco and beyond.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: ".75rem" }}>
                <div className="vintage-card" style={{ padding: ".6rem .9rem", minWidth: 140 }}>
                  <p className="form-meta" style={{ marginBottom: ".25rem" }}>Active this week</p>
                  <p className="brand-title" style={{ fontSize: "1.4rem" }}>326 readers</p>
                </div>
                <div className="vintage-card" style={{ padding: ".6rem .9rem", minWidth: 140 }}>
                  <p className="form-meta" style={{ marginBottom: ".25rem" }}>Clubs running</p>
                  <p className="brand-title" style={{ fontSize: "1.4rem" }}>12 sessions</p>
                </div>
                <div className="vintage-card" style={{ padding: ".6rem .9rem", minWidth: 140 }}>
                  <p className="form-meta" style={{ marginBottom: ".25rem" }}>Daily prompts</p>
                  <p className="brand-title" style={{ fontSize: "1.4rem" }}>3 fresh ideas</p>
                </div>
              </div>
            </div>
          </section>

          <style>{"@media(min-width: 960px){ .community-grid{ display:grid; grid-template-columns: 2fr 1fr; gap:1.25rem; } }"}</style>
          <div className="community-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.25rem" }}>
            <CommunityFeed
              posts={posts}
              token={token}
              onPublishPost={publishPost}
              onLike={likePost}
            />
            <CommunitySidebar quotes={quotes} genres={topGenres} />
          </div>
        </div>
      </main>
    </>
  );
}
