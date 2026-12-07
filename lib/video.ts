// Turns a video's share link into a player that can sit inside a page.
// Works with Panopto (what Harvard uses), YouTube, Vimeo and Google Drive. Anything else opens in a new tab.
export type VideoHost = "Panopto" | "YouTube" | "Vimeo" | "Google Drive";

export function videoEmbed(link: string | undefined): { src: string; host: VideoHost } | null {
  if (!link) return null;
  let u: URL;
  try {
    u = new URL(link.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const h = u.hostname.toLowerCase();

  // Panopto: https://<school>.hosted.panopto.com/Panopto/Pages/Viewer.aspx?id=<id>  (or Embed.aspx)
  if (h.endsWith(".panopto.com") || h.endsWith(".panopto.eu")) {
    const id = u.searchParams.get("id");
    if (id && /^[0-9a-f-]{36}$/i.test(id)) return { src: `https://${h}/Panopto/Pages/Embed.aspx?id=${id}&autoplay=false&offerviewer=true&showtitle=true&interactivity=all`, host: "Panopto" };
    return null;
  }
  // YouTube: watch?v=, youtu.be/, shorts/, embed/
  if (h === "youtu.be" || h.endsWith("youtube.com")) {
    const id = h === "youtu.be" ? u.pathname.slice(1) : (u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1]);
    if (id && /^[\w-]{11}$/.test(id)) return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, host: "YouTube" };
    return null;
  }
  // Vimeo: vimeo.com/<id>[/<hash>]
  if (h === "vimeo.com" || h === "www.vimeo.com" || h === "player.vimeo.com") {
    const m = u.pathname.match(/(?:\/video)?\/(\d+)(?:\/([\da-f]+))?/);
    if (m) return { src: `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ""}`, host: "Vimeo" };
    return null;
  }
  // Google Drive: drive.google.com/file/d/<id>/view
  if (h === "drive.google.com") {
    const id = u.pathname.match(/\/file\/d\/([\w-]{20,})/)?.[1] ?? u.searchParams.get("id");
    if (id && /^[\w-]{20,}$/.test(id)) return { src: `https://drive.google.com/file/d/${id}/preview`, host: "Google Drive" };
  }
  return null;
}
