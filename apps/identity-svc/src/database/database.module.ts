import {
  Global,
  Injectable,
  Module,
  OnApplicationShutdown,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { Pool } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from './schema';

export const IDENTITY_DRIZZLE = Symbol('IDENTITY_DRIZZLE');
export type IdentityDatabase = NodePgDatabase<typeof schema>;

@Injectable()
class DatabaseConnection implements OnApplicationShutdown {
  private readonly pool: Pool;
  readonly db: IdentityDatabase;

  constructor(configService: ConfigService) {
    this.pool = new Pool({
      connectionString: configService.getOrThrow<string>(
        'IDENTITY_DATABASE_URL'
      ),
      max: 10,
    });

    this.db = drizzle(this.pool, {
      schema,
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    DatabaseConnection,
    {
      provide: IDENTITY_DRIZZLE,
      useFactory: (connection: DatabaseConnection) => connection.db,
      inject: [DatabaseConnection],
    },
  ],
  exports: [IDENTITY_DRIZZLE],
})
export class DatabaseModule {}
