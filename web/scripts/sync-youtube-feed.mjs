#!/usr/bin/env node
/**
 * Zero-API-key YouTube channel RSS + oEmbed verifier.
 * Usage:
 *   node scripts/sync-youtube-feed.mjs [channelId] [--limit 10] [--out path.json]
 */
import fs from 'node:fs/promises';

const DEFAULT_CHANNEL_ID = 'UCsXVk37bltHxD1rDPwtNM8Q'; // Kurzgesagt – In a Nutshell

function parseArgs(argv) {
  let channelId = DEFAULT_CHANNEL_ID;
  let limit = 15;
  let outPath = '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--limit' && argv[i + 1]) {
      limit = Math.max(1, Math.min(30, Number(argv[i + 1]) || 15));
      i += 1;
    } else if (arg === '--out' && argv[i + 1]) {
      outPath = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith('-')) {
      channelId = arg;
    }
  }
  return { channelId, limit, outPath };
}

function extractTag(block, tag) {
  const escaped = tag.replace(':', '\\:');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`));
  return match ? match[1].trim() : '';
}

function decodeXml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function verifyOembed(videoId) {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    return { embeddable: false, status: res.status };
  }
  const data = await res.json();
  return {
    embeddable: true,
    author: data.author_name || '',
    title: data.title || '',
  };
}

async function main() {
  const { channelId, limit, outPath } = parseArgs(process.argv.slice(2));
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetch(feedUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch RSS feed (${res.status}): ${feedUrl}`);
  }

  const xml = await res.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, limit);
  const results = [];

  for (const [, block] of entries) {
    const videoId = extractTag(block, 'yt:videoId');
    const title = decodeXml(extractTag(block, 'title'));
    const published = extractTag(block, 'published').slice(0, 10);
    const linkMatch = block.match(/<link[^>]*href="([^"]+)"/);
    const link = linkMatch ? linkMatch[1] : `https://www.youtube.com/watch?v=${videoId}`;
    const isShort = link.includes('/shorts/');
    if (!videoId) continue;

    let oembed;
    try {
      oembed = await verifyOembed(videoId);
    } catch (err) {
      oembed = { embeddable: false, error: String(err) };
    }

    results.push({
      videoId,
      title,
      published,
      isShort,
      url: isShort
        ? `https://www.youtube.com/shorts/${videoId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      ...oembed,
    });
  }

  const payload = {
    channelId,
    fetchedAt: new Date().toISOString(),
    total: results.length,
    embeddableCount: results.filter((r) => r.embeddable).length,
    items: results,
  };

  const jsonText = JSON.stringify(payload, null, 2);
  if (outPath) {
    await fs.writeFile(outPath, `${jsonText}\n`, 'utf8');
    console.log(`Saved ${results.length} entries to ${outPath}`);
  } else {
    console.log(jsonText);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
