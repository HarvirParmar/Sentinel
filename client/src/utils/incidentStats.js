
export const getIncidentStats = (incidents = []) => {
  return {
    total: incidents.length,
    open: incidents.filter(incident => incident.status === 'Open').length,
    underInvestigation: incidents.filter(
      incident => incident.status === 'Under Investigation'
    ).length,
    resolved: incidents.filter(incident => incident.status === 'Resolved').length
  }
}
