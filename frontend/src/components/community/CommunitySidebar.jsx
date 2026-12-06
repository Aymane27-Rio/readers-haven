import React from "react";
import {
  contributorHighlights,
  pollOptions,
  upcomingSessions,
} from "../../data/community.js";

function WeeklyPoll() {
  const [pollVote, setPollVote] = React.useState(null);

  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".75rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 className="brand-title" style={{ fontSize: "1.05rem" }}>Weekly pulse poll</h3>
        <span className="badge">Vote & learn</span>
      </header>
      <p className="tagline" style={{ margin: 0 }}>Which theme should headline next week's community showcase?</p>
      <div style={{ display: "grid", gap: ".45rem" }}>
        {pollOptions.map((option) => {
          const checked = pollVote === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setPollVote(option.id)}
              className={"vintage-button " + (checked ? "" : "vintage-button--ghost")}
              style={{ justifyContent: "flex-start" }}
            >
              {checked ? "✓ " : ""}{option.label}
            </button>
          );
        })}
      </div>
      {pollVote && <p className="form-meta" style={{ color: "#166534" }}>Thanks for voting! We will share results in Monday's digest.</p>}
    </section>
  );
}

function TrendingQuotes({ quotes }) {
  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".6rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 className="brand-title" style={{ fontSize: "1.05rem" }}>Trending quotes</h3>
        <span className="form-meta">Refreshed hourly</span>
      </header>
      {quotes.length === 0 ? (
        <p className="form-meta">No quotes yet. Drop yours in the prompt!</p>
      ) : (
        <ul className="grid" style={{ display: "grid", gap: ".6rem" }}>
          {quotes.map((quote) => (
            <li key={quote._id} className="vintage-card" style={{ padding: ".6rem", background: "rgba(15,23,42,0.02)" }}>
              <div className="tagline">“{quote.text}”</div>
              {quote.author && <div className="form-meta" style={{ marginTop: ".25rem" }}>— {quote.author}</div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TopGenres({ genres }) {
  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".6rem" }}>
      <h3 className="brand-title" style={{ fontSize: "1.05rem" }}>Top genres this month</h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: ".45rem" }}>
        {genres.map((genre) => (
          <span key={genre.genre} className="badge" title={genre.count + " picks"}>{genre.genre}</span>
        ))}
      </div>
    </section>
  );
}

function UpcomingSessions() {
  const [goingEvents, setGoingEvents] = React.useState(() => new Set());

  const toggleAttendance = (eventId) => {
    setGoingEvents((currentEvents) => {
      const nextEvents = new Set(currentEvents);
      if (nextEvents.has(eventId)) nextEvents.delete(eventId);
      else nextEvents.add(eventId);
      return nextEvents;
    });
  };

  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".65rem" }}>
      <h3 className="brand-title" style={{ fontSize: "1.05rem" }}>Upcoming reading sessions</h3>
      {upcomingSessions.map((session) => {
        const going = goingEvents.has(session.id);
        return (
          <div key={session.id} className="vintage-card" style={{ padding: ".65rem", display: "grid", gap: ".45rem" }}>
            <div className="form-meta" style={{ fontWeight: 600 }}>{session.date}</div>
            <div className="brand-title" style={{ fontSize: "1rem" }}>{session.title}</div>
            <div style={{ height: 6, background: "#e5e7eb", borderRadius: 4 }}>
              <div style={{ height: 6, width: session.progress + "%", background: "#b87333", borderRadius: 4 }} />
            </div>
            <button
              type="button"
              className={"vintage-button " + (going ? "" : "vintage-button--ghost")}
              onClick={() => toggleAttendance(session.id)}
            >
              {going ? "Going ✓" : "Count me in"}
            </button>
          </div>
        );
      })}
    </section>
  );
}

function CommunityLeaders() {
  return (
    <section className="vintage-card vintage-card--padded" style={{ display: "grid", gap: ".6rem" }}>
      <h3 className="brand-title" style={{ fontSize: "1.05rem" }}>Community leaders</h3>
      <div style={{ display: "grid", gap: ".5rem" }}>
        {contributorHighlights.map((leader) => (
          <div key={leader.name} className="vintage-card" style={{ padding: ".6rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div className="brand-title" style={{ fontSize: "1rem" }}>{leader.name}</div>
              <div className="form-meta" style={{ marginTop: ".25rem" }}>{leader.role}</div>
            </div>
            <span className="badge">{leader.contributions} contributions</span>
          </div>
        ))}
      </div>
      <button type="button" className="vintage-button vintage-button--ghost" style={{ justifySelf: "flex-start" }}>
        See full leaderboard
      </button>
    </section>
  );
}

export default function CommunitySidebar({ quotes, genres }) {
  return (
    <aside style={{ display: "grid", gap: "1.1rem" }}>
      <WeeklyPoll />
      <TrendingQuotes quotes={quotes} />
      <TopGenres genres={genres} />
      <UpcomingSessions />
      <CommunityLeaders />
    </aside>
  );
}
