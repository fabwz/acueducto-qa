export interface Reading {
  id: number
  captureId: string
  meterCode: string
  period: string
  value: number
}

export interface ReadingRepository {
  findByCaptureId(captureId: string): Reading | null
  latestOfMeter(meterId: number): Reading | null
  insert(reading: Omit<Reading, 'id' | 'meterCode'> & { meterId: number; recordedBy: number; recordedAt: Date }): number
}
