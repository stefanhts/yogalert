function when(start) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  }).format(new Date(start)).replace(' at ', ', ');
}

export async function sendPush({ http, topic, cls, registerUrl, token }) {
  const spots = `${cls.spots} spot${cls.spots === 1 ? '' : 's'}`;
  const body = `${cls.title}: ${spots}\n${when(cls.start)}`;
  const register = `${registerUrl}?id=${encodeURIComponent(cls.id)}&token=${encodeURIComponent(token)}`;
  const actions = [];
  if (cls.bookUrl) actions.push(`view, Book, ${cls.bookUrl}`);
  actions.push(`http, I'm registered, ${register}, method=POST, clear=true`);
  await http.post(`https://ntfy.sh/${topic}`, body, {
    headers: {
      ...(cls.bookUrl && { Click: cls.bookUrl }),
      Tags: 'yoga',
      Actions: actions.join('; '),
    },
  });
}
