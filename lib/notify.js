function when(start) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  }).format(new Date(start)).replace(' at ', ', ');
}

export async function sendPush({ http, topic, cls, register }) {
  const spots = `${cls.spots} spot${cls.spots === 1 ? '' : 's'}`;
  const body = `${cls.title}: ${spots}\n${when(cls.start)}`;
  const actions = [];
  if (cls.bookUrl) actions.push(`view, Book, ${cls.bookUrl}`);
  if (register) {
    const payload = JSON.stringify({ ref: register.ref, inputs: { id: cls.id } });
    actions.push(
      `http, I'm registered, https://api.github.com/repos/${register.repo}/actions/workflows/register.yml/dispatches, ` +
      `method=POST, headers.Authorization=Bearer ${register.token}, ` +
      `headers.Accept=application/vnd.github+json, body='${payload}', clear=true`,
    );
  }
  await http.post(`https://ntfy.sh/${topic}`, body, {
    headers: {
      ...(cls.bookUrl && { Click: cls.bookUrl }),
      Tags: 'yoga',
      Actions: actions.join('; '),
    },
  });
}
