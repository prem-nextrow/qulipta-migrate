/**
 * The address the author gave, when it is one a page may load (https only).
 * @param {Element} cell The cell with the address, as text or as a link
 * @returns {URL|null}
 */
function videoAddress(cell) {
  try {
    const url = new URL(cell.querySelector('a')?.href || cell.textContent.trim());
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

function createPlayer(url, title, autoplay) {
  if (/\.(mp4|webm)$/i.test(url.pathname)) {
    const video = document.createElement('video');
    video.controls = true;
    video.autoplay = autoplay;
    video.preload = 'metadata';
    video.title = title;
    video.src = url.href;
    return video;
  }
  const iframe = document.createElement('iframe');
  if (autoplay) url.searchParams.set('autoplay', '1');
  iframe.title = title;
  iframe.loading = 'lazy';
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.src = url.href;
  return iframe;
}

/** A link stays a link. A whole transcript folds away under its first line. */
function decorateTranscript(cell) {
  cell.className = 'video-transcript';
  const [first, ...rest] = cell.children;
  if (!rest.length) return cell;
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.append(...first.childNodes);
  first.remove();
  details.append(summary, ...rest);
  cell.replaceChildren(details);
  return cell;
}

/**
 * Video: a player address or an .mp4 file, with an optional poster image and transcript.
 * With a poster nothing is loaded from the video service until the visitor presses play.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const [address, poster, titleCell, transcript] = [...block.children]
    .map((row) => row.firstElementChild);
  const url = address && videoAddress(address);
  const title = titleCell?.textContent.trim() || 'Video';
  const picture = poster?.querySelector('picture');
  const content = [];

  if (url) {
    const frame = document.createElement('div');
    frame.className = 'video-frame';
    if (picture) {
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'video-play';
      play.setAttribute('aria-label', `Play: ${title}`);
      play.append(picture);
      play.addEventListener('click', () => {
        const player = createPlayer(url, title, true);
        frame.replaceChildren(player);
        player.focus();
      });
      frame.append(play);
    } else {
      frame.append(createPlayer(url, title, false));
    }
    content.push(frame);
  } else {
    // eslint-disable-next-line no-console
    console.warn('Video block: no https video address, so no player is shown');
    if (picture) content.push(picture);
  }
  if (transcript?.textContent.trim()) content.push(decorateTranscript(transcript));
  block.replaceChildren(...content);
}
