// Treat only complete, trailing stream specifications as metadata. Broadcast
// frequencies and channel numbers often belong to the station's identity.
const codec = String.raw`(?:mp3|aac(?:\+| plus)?|(?:flac|ogg)(?:\+meta)?)`;
const rate = String.raw`\d{2,4}\s*k(?:bps|bit(?:\/s)?|b\/s|b)?`;
const spec = String.raw`(?:${codec}(?:[ -]+(?:${rate}|\d{2,3}|LQ|HQ))?|${rate}(?:,?\s+${codec})?)(?:\s+stream)?`;
const enclosed = String.raw`(?:${spec}|\d{2,3}\s+${codec})`;
const suffix = new RegExp(String.raw`(?:\s+${spec}|\s*\(${enclosed}\)|\s*\[${enclosed}\])(?: \[HQ\])?$`, 'i');

export function stationLabel({ name, city }) {
  const plain = name.replace(suffix, '');
  if (plain === name) return name;
  const label = plain.replace(/\s+[-–—|]$/, '');
  if (!label) return name;
  // Remove the repeated city and dial only in the directory's "brand - city - dial" form.
  const parts = label.split(' - ');
  if (parts.length >= 3 && city && parts.at(-2) === city && /^\d+(?:[.,]\d+)?\s+[AF]M$/i.test(parts.at(-1))) {
    return parts.slice(0, -2).join(' - ') || label;
  }
  return label;
}
