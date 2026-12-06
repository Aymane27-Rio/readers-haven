export const initialPosts = [
  {
    id: "p1",
    title: "What Moroccan classic should I read next?",
    author: "Amina",
    authorRole: "Literary Explorer",
    time: "2h",
    body: "I'm in a little reading slump and want to dive into another Moroccan classic that captures our cities' soul. Which book gave you that goosebumps feeling recently?",
    tags: ["Moroccan", "Classics", "Vintage"],
    likes: 12,
    comments: 4,
    replies: [
      { user: "Mehdi", text: 'Try "The Sand Child"! It stays with you for days.' },
      { user: "Salma", text: 'Seconding that! Also check out "Leaving Tangier".' },
    ],
    category: "Recommendations",
  },
  {
    id: "p2",
    title: "Best cafés to read in Rabat?",
    author: "Youssef",
    authorRole: "Community Guide",
    time: "5h",
    body: "I'm planning a Saturday reading marathon. Drop your coziest café spots with great light and calm playlists! Bonus points if they serve msemen.",
    tags: ["Rabat", "Cafés", "Atmosphere"],
    likes: 7,
    comments: 3,
    replies: [{ user: "Nadia", text: "La Maison Bleue has a sunlit upstairs corner that's perfect." }],
    category: "Local Spots",
  },
  {
    id: "p3",
    title: "Weekly prompt: Share a quote that changed your mindset",
    author: "Readers Haven Team",
    authorRole: "Moderator",
    time: "1d",
    body: "What's one line from a book that still echoes in your mind? Drop it below so we can add it to the community quote wall!",
    tags: ["Prompts", "Quotes"],
    likes: 19,
    comments: 11,
    replies: [],
    category: "Prompts",
  },
];

export const pollOptions = [
  { id: "opt1", label: "Graphic novel spotlight" },
  { id: "opt2", label: "North African histories" },
  { id: "opt3", label: "Poetry in translation" },
];

export const communitySpaces = [
  { id: "club1", name: "Casablanca Night Readers", members: 218, meeting: "Wed • 8pm" },
  { id: "club2", name: "Fantasy in Darija", members: 142, meeting: "Sat • 6pm" },
  { id: "club3", name: "Morning Poetry Circle", members: 96, meeting: "Daily • 7am" },
];

export const contributorHighlights = [
  { name: "Nadia", role: "Top Reviewer", contributions: 18 },
  { name: "Hamza", role: "Genre Curator", contributions: 15 },
  { name: "Siham", role: "Challenge Captain", contributions: 12 },
];

export const upcomingSessions = [
  { id: "event1", title: "Tea & Tolstoy", date: "Fri 22 Nov", progress: 68 },
  { id: "event2", title: "Mini Memoir Sprint", date: "Sun 24 Nov", progress: 44 },
];
