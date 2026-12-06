
import { describe, expect, it } from 'vitest'
import { getIncidentStats } from './incidentStats'

describe('getIncidentStats', () => {
  it('returns zero for an empty incident list', () => {
    expect(getIncidentStats([])).toEqual({
      total: 0,
      open: 0,
      underInvestigation: 0,
      resolved: 0
    })
  })

  it('counts incidents by status correctly', () => {
    const incidents = [
      { status: 'Open' },
      { status: 'Open' },
      { status: 'Under Investigation' },
      { status: 'Resolved' }
    ]

    expect(getIncidentStats(incidents)).toEqual({
      total: 4,
      open: 2,
      underInvestigation: 1,
      resolved: 1
    })
  })
})
