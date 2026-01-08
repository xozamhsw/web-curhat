let lastPost = 0;

export function canPost(delay = 10000) {
  const now = Date.now();
  if (now - lastPost < delay) return false;
  lastPost = now;
  return true;
}
