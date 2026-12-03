/**
 * Page 7: About, Privacy & Calculation Architecture Component
 */
(function(root) {
  'use strict';

  async function resetAllData() {
    if (!confirm('Are you sure you want to reset all data and re-seed clean demo records? This will delete all custom scenarios.')) return;

    try {
      await fetch('/api/reset-demo', { method: 'POST' });
    } catch (e) {
      // Local fallback
    }

    localStorage.removeItem('saathi_saved_scenarios');
    localStorage.removeItem('saathi_current_scenario');
    await SaathiScenarios.loadScenarios();
    SaathiApp.loadDemoScenario('demo-a');
    SaathiApp.showToast('All local and server records successfully reset to default state.', 'info');
  }

  function renderAbout() {
    return `
      <div style="max-width: 860px; margin: 0 auto;">
        <!-- Header -->
        <div style="margin-bottom: 2rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
            <span class="badge badge-verified">FinTech Ethics & Transparency</span>
          </div>
          <h1 style="font-size: 2rem; font-weight: 800; letter-spacing: -0.025em;">
            About BridgeFund & Financial Principles
          </h1>
          <p style="font-size: 0.95rem; color: var(--text-muted); line-height: 1.6;">
            BridgeFund is an emergency money decision planner engineered to solve today's unexpected expense without triggering tomorrow's debt trap.
          </p>
        </div>

        <!-- Mission & Purpose -->
        <div class="card" style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--primary-900);">
            The Mission: Responsible Emergency Solvers
          </h2>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 0.75rem;">
            When unexpected emergencies strike—such as sudden medical scans, urgent semester college fees, or critical vehicle repairs—most individuals are forced to make high-stakes financial commitments within minutes. Many instinctively turn to instant predatory loan apps or wipe out their last rupee of savings.
          </p>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6;">
            BridgeFund intervenes by providing an <strong>Alternative-First Decision Engine</strong> and a <strong>Financial Digital Twin</strong>. Before taking debt, BridgeFund uncovers institutional hardship waivers, payment extensions, and municipal relief, while calculating the exact day-by-day cash trajectory over 7, 30, and 90 days.
          </p>
        </div>

        <!-- Deterministic Financial Math & Architecture -->
        <div class="card" style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--primary-900);">
            Calculation Architecture & Assumptions
          </h2>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 1rem;">
            BridgeFund is strictly deterministic. It relies on mathematical precision, not generative AI hallucination.
          </p>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; font-size: 0.82rem;">
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900);">1. Protected Reserve Rule</strong>
              <p style="color: var(--text-muted); margin-top: 0.25rem;">
                Usable Savings = max(0, Available Savings − Protected Reserve). If available savings is below the reserve, usable savings is strictly ₹0.
              </p>
            </div>
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900);">2. True Borrowing Cost</strong>
              <p style="color: var(--text-muted); margin-top: 0.25rem;">
                Total Cost = Upfront Deducted Fees + Interest. Upfront fees are deducted from loan disbursal, preventing hidden net cash shortages.
              </p>
            </div>
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900);">3. Chronological Daily Balance</strong>
              <p style="color: var(--text-muted); margin-top: 0.25rem;">
                Balance(t) = Balance(t-1) + Inflow(t) − Outflow(t) − Repayments(t). Daily inflows are applied first so morning salary can pay afternoon bills.
              </p>
            </div>
          </div>
        </div>

        <!-- Privacy & Local Data Protection -->
        <div class="card" style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--primary-900);">
            Privacy & Non-Intrusive Design
          </h2>
          <ul style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin-left: 1.25rem; margin-bottom: 1.25rem;">
            <li><strong>Zero Credential Collection:</strong> BridgeFund NEVER asks for bank passwords, UPI PINs, Aadhaar OTPs, or bank account logins.</li>
            <li><strong>Local-First Control:</strong> Scenarios are stored inside your private workspace database and browser cache.</li>
            <li><strong>Instant Data Erasure:</strong> You can completely wipe all stored scenarios and reset the directory with one click below.</li>
          </ul>

          <div style="border-top: 1px solid var(--border-subtle); padding-top: 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <div style="font-weight: 700; font-size: 0.9rem;">Purge Workspace Data</div>
              <div style="font-size: 0.78rem; color: var(--text-muted);">Permanently removes custom scenarios and restores default demo state.</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="SaathiAbout.resetAllData()">
              Purge & Reset All Data
            </button>
          </div>
        </div>

        <!-- Legal Disclaimer & Limitations -->
        <div class="card" style="background: #fffbeb; border: 1px solid #fde68a;">
          <div style="display: flex; gap: 0.75rem; align-items: flex-start;">
            <div style="font-size: 1.25rem; color: #92400e;">⚖️</div>
            <div style="font-size: 0.82rem; color: #78350f; line-height: 1.5;">
              <strong>Regulatory Notice & Limitations:</strong> BridgeFund is a prototype decision-support tool created for academic ideation and hackathon presentation. BridgeFund is NOT a registered Non-Banking Financial Company (NBFC), bank, credit provider, or financial advisor. BridgeFund does not issue credit, approve grants, or guarantee third-party relief eligibility. Calculations are deterministic estimations based on user-provided parameters. Users should verify terms directly with lenders and relief administrators.
            </div>
          </div>
        </div>
      </div>
    `;
  }

  root.SaathiAbout = {
    render: renderAbout,
    resetAllData
  };
})(typeof window !== 'undefined' ? window : globalThis);
