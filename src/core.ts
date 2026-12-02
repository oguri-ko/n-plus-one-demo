import { AppDataSource, queryCount, resetQueryCount } from './data-source';
import { User } from './entity/User';
import { In } from 'typeorm';

// -----------------------------------------------------------------
// 実験の題材:
//   「ユーザIDのリスト」(重複あり。実務でいう、投稿一覧のauthorIdなどを想定)
//   から、それぞれの名前を取り出す。
//
//   A) 毎回SELECTを投げる版 (いわゆるN+1問題そのもの)
//   B) 1回のSELECTでまとめて取得し、Mapにキャッシュしてから引く版
//
// bench.ts(ターミナルでの計測)と server.ts(ブラウザからの検索)の
// 両方から、このファイルの関数を呼び出す。
// -----------------------------------------------------------------

export const MAX_USER_ID = 1000; // seed.tsで作った件数と合わせる

// 重複ありのユーザIDリストを作る(実務でよくある、同じ投稿者が何度も出てくる状況)
export function makeUserIdList(length: number, maxUserId: number = MAX_USER_ID): number[] {
  const ids: number[] = [];
  for (let i = 0; i < length; i++) {
    ids.push(1 + Math.floor(Math.random() * maxUserId));
  }
  return ids;
}

// A) N+1版: リストのIDひとつひとつに対して、都度SELECTを投げる
export async function fetchNamesNaive(userIds: number[]): Promise<string[]> {
  const repo = AppDataSource.getRepository(User);
  const names: string[] = [];
  for (const id of userIds) {
    // ここが「毎回SELECT文を投げる」部分
    // userIds.length が20件なら、ここだけで20回SQLが発行される
    const user = await repo.findOneBy({ id });
    names.push(user ? user.name : '(not found)');
  }
  return names;
}

// B) キャッシュ版: 必要なIDをまとめて1回のSELECTで取得し、
//    Mapに入れてから、リストの各要素に対してメモリ上で引く
export async function fetchNamesCached(userIds: number[]): Promise<string[]> {
  const repo = AppDataSource.getRepository(User);

  // 重複を取り除く(同じIDを何度もSELECTする必要はないため)
  const uniqueIds = Array.from(new Set(userIds));

  // ここが「1回のSELECTでまとめて取得する」部分
  // WHERE id IN (...) という1本のSQLになる
  const users = await repo.findBy({ id: In(uniqueIds) });

  // id -> name の対応表(キャッシュ)を作る
  const cache = new Map<number, string>();
  for (const u of users) {
    cache.set(u.id, u.name);
  }

  // 以降は、DBに問い合わせず、メモリ上のMapから引くだけ
  return userIds.map((id) => cache.get(id) ?? '(not found)');
}

// 計測用のヘルパー: 関数を実行して、かかった時間(ms)とSELECT回数を返す
export async function measure<T>(
  fn: () => Promise<T>,
): Promise<{ ms: number; selects: number; result: T }> {
  resetQueryCount();
  const start = process.hrtime.bigint();
  const result = await fn();
  const end = process.hrtime.bigint();
  const ms = Number(end - start) / 1_000_000;
  return { ms, selects: queryCount, result };
}
