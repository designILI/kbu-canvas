import assert from "node:assert/strict";
import { videoEmbed } from "../lib/video";
const t = (link: string, src: string | null) => {
  assert.equal(videoEmbed(link)?.src ?? null, src, link);
};
t("https://harvard.hosted.panopto.com/Panopto/Pages/Viewer.aspx?id=0a1b2c3d-1111-2222-3333-444455556666", "https://harvard.hosted.panopto.com/Panopto/Pages/Embed.aspx?id=0a1b2c3d-1111-2222-3333-444455556666&autoplay=false&offerviewer=true&showtitle=true&interactivity=all");
t("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
t("https://youtu.be/dQw4w9WgXcQ", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
t("https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871");
t("https://vimeo.com/76979871/abc123", "https://player.vimeo.com/video/76979871?h=abc123");
t("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing", "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/preview");
t("http://youtu.be/dQw4w9WgXcQ", null);
t("https://example.org/video.mp4", null);
t("javascript:alert(1)", null);
t("not a link", null);
console.log("video links: all checks pass");
