import type { getDb } from './client'

export type Db = Awaited<ReturnType<typeof getDb>>
export type DbTx = Parameters<Parameters<Db['transaction']>[0]>[0]
export type DbExecutor = Db | DbTx
