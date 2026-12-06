import type { Database } from 'bun:sqlite'
import type { Reading, ReadingRepository } from '@app/meter-reading/meter-reading.ports'

const SELECT = `SELECT r.id, r.capture_id AS captureId, m.code AS meterCode, r.period, r.value
  FROM readings r JOIN meters m ON m.id = r.meter_id`

export class SqliteReadingRepository implements ReadingRepository {
  constructor(private readonly db: Database) {}

  findByCaptureId(captureId: string): Reading | null {
    return this.db.query<Reading, [string]>(`${SELECT} WHERE r.capture_id = ?`).get(captureId)
  }

  latestOfMeter(meterId: number): Reading | null {
    return this.db.query<Reading, [number]>(`${SELECT} WHERE r.meter_id = ? ORDER BY r.period DESC LIMIT 1`).get(meterId)
  }

  insert(reading: Parameters<ReadingRepository['insert']>[0]): number {
    const result = this.db
      .query(
        `INSERT INTO readings (capture_id, meter_id, period, value, recorded_by, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(reading.captureId, reading.meterId, reading.period, reading.value, reading.recordedBy, reading.recordedAt.toISOString())
    return Number(result.lastInsertRowid)
  }
}
