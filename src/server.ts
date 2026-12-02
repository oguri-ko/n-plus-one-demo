import express from 'express';
import path from 'path';
import { AppDataSource, dbTarget } from './data-source';
import { makeUserIdList, fetchNamesNaive, fetchNamesCached, measure } from './core';

const PORT = Number(process.env.PORT ?? 4000);

async function main() {
  await AppDataSource.initialize();
  console.log(`DB接続先: ${dbTarget}`);

  const app = express();

  // public/ フォルダの中の index.html などを、そのまま配信する
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // A) 都度SELECT版のAPI
  // 例: GET /api/naive?size=100
  app.get('/api/naive', async (req, res) => {
    const size = Math.max(1, Math.min(5000, Number(req.query.size) || 100));
    const idList = makeUserIdList(size);
    const { ms, selects, result } = await measure(() => fetchNamesNaive(idList));
    res.json({ mode: 'naive', size, serverMs: ms, selects, sample: result.slice(0, 5) });
  });

  // B) 1回+キャッシュ版のAPI
  // 例: GET /api/cached?size=100
  app.get('/api/cached', async (req, res) => {
    const size = Math.max(1, Math.min(5000, Number(req.query.size) || 100));
    const idList = makeUserIdList(size);
    const { ms, selects, result } = await measure(() => fetchNamesCached(idList));
    res.json({ mode: 'cached', size, serverMs: ms, selects, sample: result.slice(0, 5) });
  });

  // どちらに繋いでいるか、画面側で表示するための情報
  app.get('/api/info', (_req, res) => {
    res.json({ dbTarget });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`http://localhost:${PORT} で待機中です`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
