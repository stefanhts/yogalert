const HOST = 'https://app.rockgympro.com';
const WIDGET_GUID = 'd2e233ef271944e98b16c6514f333784';
const MATCH = /flow and glo(w)? with br(e|i)/i;

export function buildFeedUrl(now, days = 60) {
  const start = Math.floor(now.getTime() / 1000);
  const end = start + days * 86400;
  return `${HOST}/b/widget/?a=fcfeed&widget_guid=${WIDGET_GUID}&mode=e&start=${start}&end=${end}`;
}

function bookUrlFrom(popupHTML = '') {
  const m = popupHTML.match(/href="([^"]*)"[^>]*>\s*<span[^>]*>\s*Information and Dates/);
  return m ? HOST + m[1].replace(/&amp;/g, '&') : '';
}

export function parseClasses(events, now) {
  return events
    .map((e) => ({ e, title: String(e.title ?? '').split('<br>')[0].trim() }))
    .filter(({ e, title }) => MATCH.test(title) && new Date(e.start) > now)
    .map(({ e, title }) => {
      const m = String(e.title).match(/(\d+)\s+space/);
      return {
        id: `${e.offeringGUID}|${e.start}`,
        title,
        start: e.start,
        spots: m ? parseInt(m[1], 10) : 0,
        bookUrl: bookUrlFrom(e.popupHTML),
      };
    });
}
