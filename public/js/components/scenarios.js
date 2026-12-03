/**
 * Page 6: Saved Scenarios & Side-by-Side Comparison Component
 */
(function(root) {
  'use strict';

  let savedScenariosList = [];
  let compareIdA = null;
  let compareIdB = null;
  let isComparing = false;

  async function loadScenarios() {
    try {
      const res = await fetch('/api/scenarios');
      if (res.ok) {
        const json = await res.json();
        if (json.scenarios) {
          savedScenariosList = json.scenarios;
        }
      }
    } catch (e) {
      console.warn('API unavailable, reading from local fallback');
      const local = localStorage.getItem('saathi_saved_scenarios');
      if (local) {
        savedScenariosList = JSON.parse(local);
      }
    }
  }

  function getScenariosList() {
    return savedScenariosList;
  }

  function openScenario(id) {
    const item = savedScenariosList.find(s => s.id === id);
    if (!item) return;

    const data = item.scenarioData || item;
    const evaluation = SaathiEngine.evaluateDecisionOptions(data);
    SaathiApp.setCurrentScenario(data, evaluation);
    SaathiApp.showToast(`Loaded scenario "${item.title}"`, 'success');
    SaathiApp.navigate('results');
  }

  async function duplicateScenario(id) {
    try {
      const res = await fetch(`/api/scenarios/${id}/duplicate`, { method: 'POST' });
      if (res.ok) {
        await loadScenarios();
        SaathiApp.showToast('Scenario duplicated successfully!', 'success');
        SaathiApp.renderView();
        return;
      }
    } catch (e) {
      // Local fallback
    }

    const item = savedScenariosList.find(s => s.id === id);
    if (!item) return;

    const copy = JSON.parse(JSON.stringify(item));
    copy.id = `scen-${Date.now()}`;
    copy.title = `${item.title} (Copy)`;
    copy.updatedAt = new Date().toISOString();
    savedScenariosList.unshift(copy);
    localStorage.setItem('saathi_saved_scenarios', JSON.stringify(savedScenariosList));
    SaathiApp.showToast('Scenario duplicated locally!', 'success');
    SaathiApp.renderView();
  }

  async function deleteScenario(id) {
    if (!confirm('Are you sure you want to permanently delete this scenario?')) return;

    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await loadScenarios();
        SaathiApp.showToast('Scenario deleted successfully.', 'info');
        SaathiApp.renderView();
        return;
      }
    } catch (e) {
      // Local fallback
    }

    savedScenariosList = savedScenariosList.filter(s => s.id !== id);
    localStorage.setItem('saathi_saved_scenarios', JSON.stringify(savedScenariosList));
    SaathiApp.showToast('Scenario deleted locally.', 'info');
    SaathiApp.renderView();
  }

  async function renameScenario(id) {
    const item = savedScenariosList.find(s => s.id === id);
    if (!item) return;

    const newTitle = prompt('Enter a new title for this scenario:', item.title);
    if (!newTitle || newTitle.trim() === item.title) return;

    item.title = newTitle.trim();
    if (item.scenarioData) item.scenarioData.title = newTitle.trim();

    try {
      await fetch(`/api/scenarios/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.scenarioData || item)
      });
      await loadScenarios();
    } catch (e) {
      localStorage.setItem('saathi_saved_scenarios', JSON.stringify(savedScenariosList));
    }

    SaathiApp.showToast('Scenario renamed.', 'success');
    SaathiApp.renderView();
  }

  function startComparison(idA, idB) {
    compareIdA = idA || (savedScenariosList[0] ? savedScenariosList[0].id : null);
    compareIdB = idB || (savedScenariosList[1] ? savedScenariosList[1].id : null);
    isComparing = true;
    SaathiApp.renderView();
  }

  function exitComparison() {
    isComparing = false;
    SaathiApp.renderView();
  }

  function printExportReport(id) {
    const item = savedScenariosList.find(s => s.id === id) || SaathiApp.getState().currentScenario;
    if (!item) return;

    const data = item.scenarioData || item;
    const evaluation = SaathiEngine.evaluateDecisionOptions(data);
    SaathiApp.setCurrentScenario(data, evaluation);
    window.print();
  }

  function renderScenarios() {
    if (isComparing) {
      return renderComparisonView();
    }

    return `
      <div>
        <!-- Scenarios Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.75rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <span class="badge badge-verified">Scenario Persistence & Audit</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Database Synchronized</span>
            </div>
            <h1 style="font-size: 1.75rem; font-weight: 800; letter-spacing: -0.02em;">
              Saved Emergency Scenarios
            </h1>
            <p style="font-size: 0.85rem; color: var(--text-muted);">
              Reopen, duplicate, compare before-and-after options side by side, or export a formal financial decision report.
            </p>
          </div>

          <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
            <button class="btn btn-mint btn-sm" onclick="SaathiVoice.openModal()" style="font-weight: 800; display: inline-flex; align-items: center; gap: 0.4rem; border-radius: var(--radius-full); padding: 0.45rem 1rem;">
              <span>🎙️</span> Create by Voice
            </button>
            ${savedScenariosList.length >= 2 ? `
              <button class="btn btn-primary btn-sm" onclick="SaathiScenarios.startComparison()">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5"/><path d="m21 3-7 7"/><path d="M8 21H3v-5"/><path d="m3 21 7-7"/></svg>
                Compare Two Scenarios Side by Side
              </button>
            ` : ''}
            <button class="btn btn-secondary btn-sm" onclick="SaathiApp.saveCurrentScenario()">
              + Save Active Assessment
            </button>
          </div>
        </div>

        <!-- Scenarios Table / List -->
        ${savedScenariosList.length === 0 ? `
          <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
            <p style="color: var(--text-muted); margin-bottom: 1rem;">No saved scenarios in the system yet.</p>
            <button class="btn btn-primary" onclick="SaathiApp.loadDemoScenario('demo-a')">Load Demo Scenario A</button>
          </div>
        ` : `
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            ${savedScenariosList.map(renderScenarioRow).join('')}
          </div>
        `}
      </div>
    `;
  }

  function renderScenarioRow(scen) {
    const data = scen.scenarioData || scen;
    const gap = SaathiEngine.calculateFundingGap(scen.emergencyAmount, scen.availableSavings, scen.protectedReserve);

    return `
      <div class="card" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; padding: 1.25rem 1.5rem;">
        <div style="flex: 1; min-width: 260px;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
            <span class="badge badge-confirm">${escapeHtml(scen.category)}</span>
            <span style="font-size: 0.75rem; color: var(--text-light);">${new Date(scen.updatedAt || scen.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
          <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--text-main); margin-bottom: 0.35rem;">
            ${escapeHtml(scen.title)}
          </h3>
          <div style="display: flex; flex-wrap: wrap; gap: 1.25rem; font-size: 0.8rem; color: var(--text-muted);">
            <span>Need: <strong style="color: #dc2626;">₹${Number(scen.emergencyAmount).toLocaleString('en-IN')}</strong></span>
            <span>Savings: <strong>₹${Number(scen.availableSavings).toLocaleString('en-IN')}</strong></span>
            <span>Protected Buffer: <strong>₹${Number(scen.protectedReserve).toLocaleString('en-IN')}</strong></span>
            <span>Funding Gap: <strong>₹${gap.fundingGap.toLocaleString('en-IN')}</strong></span>
          </div>
        </div>

        <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
          <button class="btn btn-primary btn-sm" onclick="SaathiScenarios.openScenario('${scen.id}')">
            Open Plan →
          </button>
          <button class="btn btn-secondary btn-sm" onclick="SaathiScenarios.renameScenario('${scen.id}')" title="Rename Scenario">
            Rename
          </button>
          <button class="btn btn-secondary btn-sm" onclick="SaathiScenarios.duplicateScenario('${scen.id}')" title="Duplicate Scenario">
            Duplicate
          </button>
          <button class="btn btn-secondary btn-sm" onclick="SaathiScenarios.printExportReport('${scen.id}')" title="Export Printable PDF Report">
            Export / Print
          </button>
          <button class="btn btn-danger btn-sm" onclick="SaathiScenarios.deleteScenario('${scen.id}')" title="Delete Scenario">
            Delete
          </button>
        </div>
      </div>
    `;
  }

  function renderComparisonView() {
    const scenA = savedScenariosList.find(s => s.id === compareIdA) || savedScenariosList[0];
    const scenB = savedScenariosList.find(s => s.id === compareIdB) || savedScenariosList[1];

    if (!scenA || !scenB) {
      return `<div>Not enough scenarios to compare. <button class="btn btn-primary" onclick="SaathiScenarios.exitComparison()">Back</button></div>`;
    }

    const dataA = scenA.scenarioData || scenA;
    const dataB = scenB.scenarioData || scenB;

    const evalA = SaathiEngine.evaluateDecisionOptions(dataA);
    const evalB = SaathiEngine.evaluateDecisionOptions(dataB);

    return `
      <div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
          <div>
            <h1 style="font-size: 1.65rem; font-weight: 800;">Side-by-Side Scenario Comparison</h1>
            <p style="font-size: 0.85rem; color: var(--text-muted);">Compare two financial plans across true borrowing costs, safety buffers, and default risk.</p>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="SaathiScenarios.exitComparison()">
            ← Back to Saved Scenarios
          </button>
        </div>

        <!-- Scenario Pickers -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
          <div class="card" style="padding: 1rem;">
            <label class="form-label">Scenario A</label>
            <select class="form-control" onchange="SaathiScenarios.startComparison(this.value, '${scenB.id}')">
              ${savedScenariosList.map(s => `<option value="${s.id}" ${s.id === scenA.id ? 'selected' : ''}>${escapeHtml(s.title)}</option>`).join('')}
            </select>
          </div>

          <div class="card" style="padding: 1rem;">
            <label class="form-label">Scenario B</label>
            <select class="form-control" onchange="SaathiScenarios.startComparison('${scenA.id}', this.value)">
              ${savedScenariosList.map(s => `<option value="${s.id}" ${s.id === scenB.id ? 'selected' : ''}>${escapeHtml(s.title)}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Comparison Matrix Table -->
        <div class="card" style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; font-size: 0.875rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--border-subtle); background: var(--bg-subtle);">
                <th style="padding: 0.85rem 1rem; text-align: left;">Financial Dimension</th>
                <th style="padding: 0.85rem 1rem; text-align: left; width: 40%; font-weight: 700; color: var(--primary-900);">${escapeHtml(scenA.title)}</th>
                <th style="padding: 0.85rem 1rem; text-align: left; width: 40%; font-weight: 700; color: #2563eb;">${escapeHtml(scenB.title)}</th>
              </tr>
            </thead>
            <tbody>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Emergency Demand</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700; color: #dc2626;">₹${evalA.emergencyAmount.toLocaleString('en-IN')}</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700; color: #dc2626;">₹${evalB.emergencyAmount.toLocaleString('en-IN')}</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Protected Reserve Cushion</td>
                <td style="padding: 0.85rem 1rem;">₹${evalA.protectedReserve.toLocaleString('en-IN')}</td>
                <td style="padding: 0.85rem 1rem;">₹${evalB.protectedReserve.toLocaleString('en-IN')}</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Safe Usable Savings</td>
                <td style="padding: 0.85rem 1rem; color: var(--primary-700); font-weight: 700;">₹${evalA.gapAnalysis.usableSavings.toLocaleString('en-IN')}</td>
                <td style="padding: 0.85rem 1rem; color: var(--primary-700); font-weight: 700;">₹${evalB.gapAnalysis.usableSavings.toLocaleString('en-IN')}</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Remaining Funding Gap</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700;">₹${evalA.gapAnalysis.fundingGap.toLocaleString('en-IN')}</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700;">₹${evalB.gapAnalysis.fundingGap.toLocaleString('en-IN')}</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Primary Recommended Strategy</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700;">${evalA.recommendedOption ? evalA.recommendedOption.title : 'None'}</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700;">${evalB.recommendedOption ? evalB.recommendedOption.title : 'None'}</td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Total Known Borrowing Cost</td>
                <td style="padding: 0.85rem 1rem; font-weight: 700; color: ${evalA.recommendedOption && evalA.recommendedOption.totalKnownCost > 0 ? '#dc2626' : 'var(--primary-700)'};">
                  ₹${evalA.recommendedOption ? evalA.recommendedOption.totalKnownCost.toLocaleString('en-IN') : '0'}
                </td>
                <td style="padding: 0.85rem 1rem; font-weight: 700; color: ${evalB.recommendedOption && evalB.recommendedOption.totalKnownCost > 0 ? '#dc2626' : 'var(--primary-700)'};">
                  ₹${evalB.recommendedOption ? evalB.recommendedOption.totalKnownCost.toLocaleString('en-IN') : '0'}
                </td>
              </tr>
              <tr style="border-bottom: 1px solid var(--border-subtle);">
                <td style="padding: 0.85rem 1rem; font-weight: 600;">Deficit Risk / Negative Balance</td>
                <td style="padding: 0.85rem 1rem;">
                  <span class="badge ${evalA.recommendedOption && evalA.recommendedOption.hasNegativeBalance ? 'badge-risk' : 'badge-verified'}">
                    ${evalA.recommendedOption && evalA.recommendedOption.hasNegativeBalance ? 'Deficit Detected' : 'Zero Deficit'}
                  </span>
                </td>
                <td style="padding: 0.85rem 1rem;">
                  <span class="badge ${evalB.recommendedOption && evalB.recommendedOption.hasNegativeBalance ? 'badge-risk' : 'badge-verified'}">
                    ${evalB.recommendedOption && evalB.recommendedOption.hasNegativeBalance ? 'Deficit Detected' : 'Zero Deficit'}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  root.SaathiScenarios = {
    render: renderScenarios,
    loadScenarios,
    getScenariosList,
    openScenario,
    duplicateScenario,
    deleteScenario,
    renameScenario,
    startComparison,
    exitComparison,
    printExportReport
  };
})(typeof window !== 'undefined' ? window : globalThis);
