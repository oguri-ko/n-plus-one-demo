import 'reflect-metadata';
import { DataSource, Logger } from 'typeorm';
import { User } from './entity/User';

// クエリをカウントするための簡易ロガー
// (TypeORMが実際に投げたSQL文の数を、目で見える数字にする)
export let queryCount = 0;
export function resetQueryCount() {
  queryCount = 0;
}

function makeCountingLogger(): Logger {
  return {
    logQuery(query) {
      // SELECTだけをカウントする(今回の実験で比べたいのはSELECTの回数なので)
      if (/^\s*select/i.test(query)) {
        queryCount++;
      }
    },
    logQueryError() {},
    logQuerySlow() {},
    logSchemaBuild() {},
    logMigration() {},
    log() {},
  };
}

// DB_TARGET=postgres を付けて実行すると、ローカルのSQLiteではなく
// Docker上のPostgreSQL(ネットワーク越し)に接続する
export const dbTarget: 'sqlite' | 'postgres' = process.env.DB_TARGET === 'postgres' ? 'postgres' : 'sqlite';

export const AppDataSource =
  dbTarget === 'postgres'
    ? new DataSource({
        type: 'postgres',
        host: process.env.PGHOST ?? 'localhost',
        port: Number(process.env.PGPORT ?? 5432),
        username: process.env.PGUSER ?? 'postgres',
        password: process.env.PGPASSWORD ?? 'postgres',
        database: process.env.PGDATABASE ?? 'n1demo',
        synchronize: true,
        entities: [User],
        logging: ['query'],
        logger: makeCountingLogger(),
      })
    : new DataSource({
        type: 'better-sqlite3',
        database: 'demo.sqlite',
        synchronize: true,
        entities: [User],
        logging: ['query'],
        logger: makeCountingLogger(),
      });
