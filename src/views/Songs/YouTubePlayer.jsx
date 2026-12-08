export function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|music\.youtube\.com\/watch\?v=)([^&\n?#]+)/);
  return m ? m[1] : null;
}

export default function YouTubePlayer({ url, height, autoplay = false }) {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  const src = `https://www.youtube.com/embed/${videoId}?autoplay=${autoplay ? 1 : 0}&playsinline=1`;
  return (
    <iframe
      src={src}
      width="100%"
      height={height}
      frameBorder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      title="Song player"
      style={{ display: 'block', border: 'none' }}
    />
  );
}
