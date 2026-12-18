export function videoEmbed(work) {
  if (work.type !== 'video' || !URL.canParse(work.link)) return;
  const source = new URL(work.link);
  if (!['www.bilibili.com', 'bilibili.com', 'm.bilibili.com'].includes(source.hostname)) return;
  const id = source.pathname.match(/^\/video\/(BV[\da-zA-Z]+)\/?$/)?.[1];
  if (!id) return;
  const params = new URLSearchParams({ bvid: id, autoplay: '0', danmaku: '0' });
  const part = source.searchParams.get('p');
  if (part && /^[1-9]\d*$/.test(part)) params.set('p', part);
  return `https://player.bilibili.com/player.html?${params}`;
}
