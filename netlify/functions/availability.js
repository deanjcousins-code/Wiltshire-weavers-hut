// Reads Naomi's Airbnb calendar (iCal link) and returns the booked nights as YYYY-MM-DD dates.
// Set the link in Netlify: Site configuration > Environment variables > AIRBNB_ICAL_URL
// (Airbnb: Calendar > Availability > Connect calendars > Export calendar). Add BOOKING_ICAL_URL too if wanted.
exports.handler = async () => {
  const urls = [process.env.AIRBNB_ICAL_URL, process.env.BOOKING_ICAL_URL].filter(Boolean);
  if (!urls.length) return { statusCode: 503, body: JSON.stringify({ error: 'No calendar link set' }) };
  const booked = new Set();
  const day = s => { const m = s.match(/(\d{4})(\d{2})(\d{2})/); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
  for (const url of urls) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      const txt = (await r.text()).replace(/\r?\n[ \t]/g, '');
      for (const ev of txt.split('BEGIN:VEVENT').slice(1)) {
        const a = day((ev.match(/DTSTART[^:]*:(\S+)/) || [])[1] || '');
        const b = day((ev.match(/DTEND[^:]*:(\S+)/) || [])[1] || '');
        if (!a || !b) continue;
        for (let d = new Date(a); d < b; d.setUTCDate(d.getUTCDate() + 1)) booked.add(d.toISOString().slice(0, 10));
      }
    } catch (e) { /* skip a calendar that fails; the others still count */ }
  }
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=900' },
    body: JSON.stringify({ booked: [...booked].sort() })
  };
};
