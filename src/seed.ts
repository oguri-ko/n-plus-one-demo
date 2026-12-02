import { AppDataSource, dbTarget } from './data-source';
import { User } from './entity/User';

// 動作確認用のユーザーを1000件作る
// (実務のテーブルに近いボリュームにして、差が見えやすいようにする)
const USER_COUNT = 1000;

async function main() {
  console.log(`接続先: ${dbTarget}`);
  await AppDataSource.initialize();
  const repo = AppDataSource.getRepository(User);

  await repo.clear();

  const users: User[] = [];
  for (let i = 1; i <= USER_COUNT; i++) {
    const u = new User();
    u.name = `user_${i}`;
    users.push(u);
  }
  // seed自体は実験の対象ではないので、まとめて1回で入れる
  await repo.save(users, { chunk: 200 });

  console.log(`${USER_COUNT}件のユーザーを作成しました`);
  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
