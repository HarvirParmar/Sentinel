
describe('Sentinel Security Management System', () => {
  it('allows a user to register, sign in, and report an incident', () => {
    const email = `sentinel.test.${Date.now()}@example.com`
    const password = 'SentinelTest2026!'
    const incidentTitle = `Automated Test Incident ${Date.now()}`

    cy.visit('/')

    cy.contains('button', 'Create Account').click()

    cy.get('[data-testid="auth-form"]').within(() => {
      cy.get('input[type="text"]').type('Sentinel Test User')
      cy.get('input[type="email"]').clear().type(email)
      cy.get('input[type="password"]').type(password)
      cy.get('button[type="submit"]').click()
    })

    cy.contains('Account created successfully').should('be.visible')

    cy.get('[data-testid="auth-form"]').within(() => {
      cy.get('input[type="password"]').type(password)
      cy.get('button[type="submit"]').click()
    })

    cy.contains('Security Dashboard').should('be.visible')

    cy.contains('a', 'Report Incident').click()

    cy.get('[data-testid="incident-form"]').within(() => {
      cy.get('input[placeholder="Incident title"]').type(incidentTitle)
      cy.get('select').eq(0).select('Phishing')
      cy.get('select').eq(1).select('High')
      cy.get('textarea').type(
        'This is an automated test incident created by Cypress.'
      )
      cy.get('button[type="submit"]').click()
    })

    cy.contains('Security incident reported successfully').should('be.visible')

    cy.contains('a', 'Incidents').click()

    cy.get('[data-testid="incident-list"]')
      .should('contain', incidentTitle)

    // Capture a screenshot after the successful end-to-end test.
    cy.screenshot('sentinel-e2e-success')
  })
})
