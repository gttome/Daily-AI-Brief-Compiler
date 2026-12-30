// Publishers sometimes provide only a civil date. Preserve that precision.
function publicationDay(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Expected original video publication date: ' + date);
  }
  const millis = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(millis) || new Date(millis).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid video publication date: ' + date);
  }
  return millis / 86400000;
}

export function requireCurrentVideos(editionDate, videos) {
  if (editionDate < '2026-12-10') return;
  const editionDay = publicationDay(editionDate);
  for (const video of videos) {
    const age = editionDay - publicationDay(video.original_date);
    // Both the three protected probes and final selections use this rule.
    // Archive uniqueness and signed playback are checked separately.
    const evidence = video.educational_fallback;
    if (editionDate >= '2026-12-30' && age > 7 && age <= 30 &&
        evidence?.fresh_pool_exhausted === true &&
        evidence.non_news === true && evidence.educational === true &&
        evidence.unpublished_in_brief === true &&
        typeof evidence.reason === 'string' && evidence.reason.trim().length > 0 &&
        video.quality_review?.content_evidence?.kind !== 'news_analysis' &&
        Number.isFinite(video.duration_minutes) &&
        video.duration_minutes >= 3 && video.duration_minutes <= 10) continue;
    if (age < 0 || age > 7) {
      throw new Error('Video outside the seven-day original publication window without eligible fallback: ' +
        video.title + ' (' + video.original_date + ')');
    }
  }
}
