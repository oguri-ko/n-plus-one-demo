import { AppDataSource, dbTarget } from './data-source';
import { makeUserIdList, fetchNamesNaive, fetchNamesCached, measure, MAX_USER_ID } from './core';

async function main() {
  await AppDataSource.initialize();

  const sizes = [20, 100, 500, 1000]; // 試すリストの長さ
  const REPEAT = 5; // ばらつきを減らすため、何度か実行して平均を取る

  console.log(`接続先: ${dbTarget}${dbTarget === 'postgres' ? ' (ネットワーク越し)' : ' (ローカルファイル)'}`);
  console.log('リストの長さごとに、A(都度SELECT) と B(1回+キャッシュ) を比較します');
  console.log(`(それぞれ ${REPEAT} 回実行した平均値)\n`);

  console.log(
    ['件数', 'A:時間(ms)', 'A:SELECT回数', 'B:時間(ms)', 'B:SELECT回数', '速度差(倍)'].join(' | '),
  );
  console.log('-'.repeat(80));

  for (const size of sizes) {
    let naiveMsTotal = 0;
    let naiveSelectsTotal = 0;
    let cachedMsTotal = 0;
    let cachedSelectsTotal = 0;

    for (let r = 0; r < REPEAT; r++) {
      const idList = makeUserIdList(size, MAX_USER_ID);

      const naive = await measure(() => fetchNamesNaive(idList));
      naiveMsTotal += naive.ms;
      naiveSelectsTotal += naive.selects;

      const cached = await measure(() => fetchNamesCached(idList));
      cachedMsTotal += cached.ms;
      cachedSelectsTotal += cached.selects;
    }

    const naiveMsAvg = naiveMsTotal / REPEAT;
    const naiveSelectsAvg = naiveSelectsTotal / REPEAT;
    const cachedMsAvg = cachedMsTotal / REPEAT;
    const cachedSelectsAvg = cachedSelectsTotal / REPEAT;
    const speedup = naiveMsAvg / cachedMsAvg;

    console.log(
      [
        String(size).padStart(4),
        naiveMsAvg.toFixed(2).padStart(10),
        naiveSelectsAvg.toFixed(0).padStart(12),
        cachedMsAvg.toFixed(2).padStart(10),
        cachedSelectsAvg.toFixed(0).padStart(12),
        `${speedup.toFixed(1)}x`.padStart(8),
      ].join(' | '),
    );
  }

  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
