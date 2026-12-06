import React from "react";
import { API_ORIGIN } from "../../services/apiBase.js";
import { fetchJson } from "../../services/unwrap.js";
import { useToast } from "../ToastContext.js";

export default function ProfileQuotes({ token, first }) {
  const { notify } = useToast();
  const [quotes, setQuotes] = React.useState([]);
  const [quoteText, setQuoteText] = React.useState("");
  const [quoteAuthor, setQuoteAuthor] = React.useState("");
  const [error, setError] = React.useState("");
  const quotesEndpoint = API_ORIGIN + "/quotes";

  React.useEffect(() => {
    if (!token) return;

    const loadQuotes = async () => {
      try {
        const data = await fetchJson(quotesEndpoint, {
          headers: { Authorization: "Bearer " + token },
        });
        setQuotes(data);
      } catch {
        // Quotes are optional profile content.
      }
    };

    void loadQuotes();
  }, [token, quotesEndpoint]);

  const addQuote = async (event) => {
    event.preventDefault();
    setError("");

    if (!quoteText.trim()) {
      setError("Quote text is required");
      return;
    }

    try {
      const quote = await fetchJson(quotesEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ text: quoteText, author: quoteAuthor }),
      });
      setQuotes((currentQuotes) => [quote, ...currentQuotes]);
      setQuoteText("");
      setQuoteAuthor("");
      notify("Quote added");
    } catch {
      setError("Network error while adding quote");
      notify("Failed to add quote", "error");
    }
  };

  const deleteQuote = async (quoteId) => {
    setError("");
    try {
      await fetchJson(quotesEndpoint + "/" + quoteId, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      });
      setQuotes((currentQuotes) => currentQuotes.filter((quote) => quote._id !== quoteId));
      notify("Quote deleted");
    } catch {
      setError("Network error while deleting quote");
      notify("Failed to delete quote", "error");
    }
  };

  return (
    <section className="vintage-card" style={{ marginTop: "1rem", padding: ".75rem" }}>
      <h2 className="brand-title" style={{ fontSize: "1.05rem", marginBottom: ".35rem" }}>
        {first}’s Quotes
      </h2>
      {error && <p className="form-meta" style={{ color: "#b91c1c" }}>{error}</p>}
      {quotes.length === 0 ? (
        <p className="form-meta">No quotes yet.</p>
      ) : (
        <ul className="grid grid--cards">
          {quotes.map((quote) => (
            <li key={quote._id} className="vintage-card" style={{ padding: ".75rem" }}>
              <div className="tagline" style={{ marginBottom: ".25rem" }}>&ldquo;{quote.text}&rdquo;</div>
              {quote.author && <div className="form-meta">— {quote.author}</div>}
              <div style={{ marginTop: ".35rem" }}>
                <button
                  type="button"
                  className="vintage-button vintage-button--ghost"
                  onClick={() => deleteQuote(quote._id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="form" onSubmit={addQuote} style={{ marginTop: ".6rem" }}>
        <div className="form-row">
          <input
            className="input"
            type="text"
            placeholder="Quote"
            value={quoteText}
            onChange={(event) => setQuoteText(event.target.value)}
          />
        </div>
        <div className="form-row">
          <input
            className="input"
            type="text"
            placeholder="Author (optional)"
            value={quoteAuthor}
            onChange={(event) => setQuoteAuthor(event.target.value)}
          />
        </div>
        <button type="submit" className="vintage-button">Add Quote</button>
      </form>
    </section>
  );
}
