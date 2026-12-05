import { posix } from "node:path";

function markdownBody(text) {
  let fence;
  return text.split(/\r?\n/).filter((line) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker && !fence) {
      fence = marker;
      return false;
    }
    if (!fence) return true;
    if (marker?.startsWith(fence)) fence = undefined;
    return false;
  }).join("\n");
}

function markdownAnchors(body) {
  const anchors = new Set();
  const headings = [
    ...body.matchAll(/^ {0,3}#{1,6}\s+(.+)$/gm),
    ...body.matchAll(/^([^\n]+)\n {0,3}(?:=+|-+)\s*$/gm)
  ].sort((left, right) => left.index - right.index);
  for (const [, heading] of headings) {
    const slug = heading.trim().toLowerCase()
      .replace(/\s+#+$/, "").replace(/<[^>]+>/g, "")
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/\s/g, "-");
    let anchor = slug;
    for (let count = 1; anchors.has(anchor); count += 1) anchor = `${slug}-${count}`;
    anchors.add(anchor);
  }
  for (const [, anchor] of body.matchAll(/<(?:a|h[1-6])\b[^>]*\b(?:id|name)=["']([^"']+)["']/gi)) {
    anchors.add(anchor);
  }
  return anchors;
}

export function validateLinks(paths, read) {
  const declaredPaths = new Set(paths);
  const bodies = new Map(paths.filter((path) => path.endsWith(".md"))
    .map((path) => [path, markdownBody(read(path))]));
  const acceptedAnchors = new Map();
  const errors = [];
  for (const [file, body] of bodies) {
    const targets = [
      ...body.matchAll(/(?<!\\)\]\(\s*(?:<([^>]+)>|([^\s()]+(?:\([^()]*\)[^\s()]*)?))/g),
      ...body.matchAll(/^ {0,3}\[[^\]]+\]:\s*(?:<([^>]+)>|(\S+))/gm)
    ];
    for (const [, angleTarget, plainTarget] of targets) {
      const target = angleTarget ?? plainTarget;
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) continue;
      const [pathname, rawAnchor] = target.split("#");
      try {
        const link = decodeURIComponent(pathname.split("?")[0]);
        const anchor = rawAnchor && decodeURIComponent(rawAnchor);
        const resolved = link
          ? posix.normalize(link.startsWith("/") ? link.slice(1) : posix.join(posix.dirname(file), link))
            .replace(/\/$/, "")
          : file;
        const isDirectory = paths.some((path) => path.startsWith(`${resolved}/`));
        if (resolved !== "." && !declaredPaths.has(resolved) && !isDirectory) {
          errors.push(`${file}: destino ausente ${target}`);
        } else if (anchor && bodies.has(resolved)) {
          if (!acceptedAnchors.has(resolved)) acceptedAnchors.set(resolved, markdownAnchors(bodies.get(resolved)));
          if (!acceptedAnchors.get(resolved).has(anchor)) errors.push(`${file}: âncora ausente ${target}`);
        }
      } catch {
        errors.push(`${file}: link local inválido ${target}`);
      }
    }
  }
  return errors;
}
