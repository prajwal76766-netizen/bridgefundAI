/**
 * Page 4: Future Financial Simulator (Digital Twin) Component
 */
(function(root) {
  'use strict';

  let horizonDays = 30;
  let simBorrowingAmount = 0;
  let simRepaymentDay = 25;
  let simInterestRate = 20;
  let simUpfrontFeePercent = 2;
  let simStressIncome = false;
  let simIncomeDelayDays = 15;
  let simBillExtensionActive = false;
  let simProtectedReserve = null;
  let simDeficitThreshold = 0;
  let simMaxBorrowing = 50000;
  let baselineSimulation = null;
  let selectedOptionId = null;

  function setHorizon(days) {
    horizonDays = days;
    recalculateSimulator();
    SaathiApp.renderView();
  }

  function loadOptionToSimulator(optionId) {
    selectedOptionId = optionId;
    const appState = SaathiApp.getState();
    const evaluation = appState.currentEvaluation;
    if (evaluation) {
      const opt = evaluation.rankedOptions.find(o => o.id === optionId);
      if (opt && opt.borrowingPrincipal) {
        simBorrowingAmount = opt.borrowingPrincipal;
        simRepaymentDay = opt.repaymentDueDay || 25;
      } else if (opt && opt.category === 'SAVINGS') {
        simBorrowingAmount = 0;
      }
    }
    SaathiApp.navigate('simulator');
  }

  function resetToOriginal() {
    const appState = SaathiApp.getState();
    const scenario = appState.currentScenario;
    if (scenario) {
      const gap = SaathiEngine.calculateFundingGap(scenario.emergencyAmount, scenario.availableSavings, scenario.protectedReserve);
      simBorrowingAmount = gap.fundingGap;
      simRepaymentDay = Math.min(scenario.incomeDay + 5, 28);
      simStressIncome = false;
      simBillExtensionActive = false;
      simIncomeDelayDays = 15;
      simProtectedReserve = scenario.protectedReserve;
      simDeficitThreshold = 0;
    }
    recalculateSimulator();
    SaathiApp.showToast('Simulator reset to baseline scenario parameters.', 'info');
    SaathiApp.renderView();
  }

  function recalculateSimulator() {
    const appState = SaathiApp.getState();
    const scenario = appState.currentScenario;
    if (!scenario) return;

    const effectiveReserve = simProtectedReserve !== null ? simProtectedReserve : (scenario.protectedReserve || 0);

    // Build timeline events
    const events = [];

    // Income
    if (scenario.expectedIncome > 0) {
      events.push(SaathiEngine.createCashEvent(scenario.incomeDay, 'INCOME', 'Expected Income', scenario.expectedIncome, {
        isUncertain: scenario.isIncomeUncertain
      }));
    }

    // Essential Expenses
    (scenario.essentialExpenses || []).forEach(exp => {
      let dueDay = exp.dueDay;
      if (simBillExtensionActive && (exp.category === 'Education' || exp.category === 'Rent')) {
        dueDay += 14; // simulated 14-day extension!
      }
      events.push(SaathiEngine.createCashEvent(dueDay, 'ESSENTIAL_EXPENSE', exp.label, exp.amount, {
        category: exp.category
      }));
    });

    // Existing Debts
    (scenario.existingDebts || []).forEach(deb => {
      events.push(SaathiEngine.createCashEvent(deb.dueDay, 'DEBT_PAYMENT', deb.label, deb.amount, {
        category: 'Debt EMI'
      }));
    });

    // Emergency Expense payment (funded via savings + borrowing)
    events.push(SaathiEngine.createCashEvent(scenario.deadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Payment', scenario.emergencyAmount));

    // Borrowing (if any)
    let loanCalc = null;
    if (simBorrowingAmount > 0) {
      loanCalc = SaathiEngine.calculateBorrowingCost({
        principal: simBorrowingAmount,
        annualInterestRate: simInterestRate,
        tenureDays: simRepaymentDay,
        upfrontFeePercent: simUpfrontFeePercent,
        upfrontFeeFixed: 100,
        repaymentDueDay: simRepaymentDay
      });

      events.push(SaathiEngine.createCashEvent(0, 'BORROWING_DISBURSEMENT', 'Loan Disbursal', loanCalc.netDisbursed));
      events.push(SaathiEngine.createCashEvent(simRepaymentDay, 'LOAN_REPAYMENT', 'Loan Repayment Due', loanCalc.totalRepayment));
    }

    // Run active simulation with effective user-defined reserve
    const activeSim = SaathiEngine.simulateCashFlow({
      initialSavings: scenario.availableSavings,
      protectedReserve: effectiveReserve,
      horizonDays,
      events,
      stressTestUncertainIncome: simStressIncome,
      incomeDelayDays: simIncomeDelayDays
    });

    // Run baseline simulation (zero borrowing, standard income) for before/after comparison
    const baselineEvents = [];
    if (scenario.expectedIncome > 0) {
      baselineEvents.push(SaathiEngine.createCashEvent(scenario.incomeDay, 'INCOME', 'Expected Income', scenario.expectedIncome));
    }
    (scenario.essentialExpenses || []).forEach(exp => {
      baselineEvents.push(SaathiEngine.createCashEvent(exp.dueDay, 'ESSENTIAL_EXPENSE', exp.label, exp.amount));
    });
    (scenario.existingDebts || []).forEach(deb => {
      baselineEvents.push(SaathiEngine.createCashEvent(deb.dueDay, 'DEBT_PAYMENT', deb.label, deb.amount));
    });
    baselineEvents.push(SaathiEngine.createCashEvent(scenario.deadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Expense', scenario.emergencyAmount));

    baselineSimulation = SaathiEngine.simulateCashFlow({
      initialSavings: scenario.availableSavings,
      protectedReserve: effectiveReserve,
      horizonDays,
      events: baselineEvents
    });

    return {
      activeSim,
      baselineSim: baselineSimulation,
      loanCalc,
      effectiveReserve
    };
  }

  function renderSimulator(appState) {
    if (!appState && typeof SaathiApp !== 'undefined' && SaathiApp.getState) {
      appState = SaathiApp.getState();
    }
    appState = appState || {};
    const scenario = appState.currentScenario;
    if (!scenario) {
      return `
        <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
          <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">📈</div>
          <h2 style="font-size: 1.35rem; font-weight: 700; margin-bottom: 0.5rem;">Digital Twin Inactive</h2>
          <p style="font-size: 0.9rem; color: var(--text-muted); max-width: 480px; margin: 0 auto 1.5rem;">
            Please load a scenario or complete the intake assessment to view cash-flow simulations over 7, 30, and 90 days.
          </p>
          <button class="btn btn-primary" onclick="SaathiApp.loadDemoScenario('demo-a')">Load Demo Scenario A</button>
        </div>
      `;
    }

    // Initialize state if not set
    if (simBorrowingAmount === 0 && scenario.emergencyAmount > 0) {
      const gap = SaathiEngine.calculateFundingGap(scenario.emergencyAmount, scenario.availableSavings, scenario.protectedReserve);
      simBorrowingAmount = gap.fundingGap;
      simRepaymentDay = Math.min(scenario.incomeDay + 5, 28);
    }

    if (simProtectedReserve === null) {
      simProtectedReserve = scenario.protectedReserve || 0;
    }

    const { activeSim, baselineSim, loanCalc, effectiveReserve } = recalculateSimulator();

    // Trajectory Risk Factor calculation (Scale 1.0 to 10.0)
    let trajRiskFactor = 1.2;
    let trajRiskLabel = 'Solvent Trajectory';
    let trajBadgeClass = 'badge-verified';
    if (activeSim.hasNegativeBalance) {
      const peakDef = Math.abs(activeSim.minBalance);
      trajRiskFactor = Math.min(10.0, Math.max(7.5, 7.5 + ((peakDef / (scenario.expectedIncome || 20000)) * 2.5))).toFixed(1);
      trajRiskLabel = 'Critical Deficit Risk';
      trajBadgeClass = 'badge-risk';
    } else if (!activeSim.isReservePreserved) {
      trajRiskFactor = (5.0 + Math.min(2.4, (activeSim.daysBelowReserve / horizonDays) * 2.5)).toFixed(1);
      trajRiskLabel = 'Elevated Buffer Strain';
      trajBadgeClass = 'badge-warning';
    }

    return `
      <div>
        <!-- Simulator Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <span class="badge badge-verified">Financial Digital Twin</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Deterministic Projection Engine</span>
            </div>
            <h1 style="font-size: 1.75rem; font-weight: 800; letter-spacing: -0.02em;">
              Future Cash-Flow Digital Twin
            </h1>
            <p style="font-size: 0.85rem; color: var(--text-muted);">
              Forecast your cash trajectory, stress-test user-defined limits, and uncover invisible deficit traps before signing loan contracts.
            </p>
          </div>

          <!-- Time Horizon Switcher -->
          <div style="display: flex; align-items: center; gap: 0.5rem; background: var(--bg-card); border: 1px solid var(--border-subtle); padding: 0.35rem; border-radius: var(--radius-md); box-shadow: var(--shadow-sm);">
            <button class="btn btn-sm ${horizonDays === 7 ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiSimulator.setHorizon(7)">
              7-Day View
            </button>
            <button class="btn btn-sm ${horizonDays === 30 ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiSimulator.setHorizon(30)">
              30-Day View
            </button>
            <button class="btn btn-sm ${horizonDays === 90 ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiSimulator.setHorizon(90)">
              90-Day View
            </button>
          </div>
        </div>

        <!-- Comprehensive Financial Risk Diagnostic Summary Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
          
          <!-- Solvency Status & Trajectory Risk Factor -->
          <div class="card" style="padding: 1.1rem; border-left: 4px solid ${activeSim.hasNegativeBalance ? '#ef4444' : '#10b981'};">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 0.72rem; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Trajectory Solvency</span>
              <span class="badge ${trajBadgeClass}" style="font-size: 0.68rem; font-weight: 800;">
                RF ${trajRiskFactor} / 10
              </span>
            </div>
            <div style="font-size: 1.25rem; font-weight: 800; color: ${activeSim.hasNegativeBalance ? '#dc2626' : 'var(--primary-700)'}; margin-top: 0.35rem;">
              ${trajRiskLabel}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${activeSim.hasNegativeBalance 
                ? `Turns negative Day ${activeSim.firstNegativeDay} (${activeSim.daysInNegative} days insolvent)` 
                : 'Zero deficit days across horizon'}
            </div>
          </div>

          <!-- Peak Deficit Depth -->
          <div class="card" style="padding: 1.1rem; border-left: 4px solid ${activeSim.minBalance < 0 ? '#ef4444' : '#3b82f6'};">
            <div style="font-size: 0.72rem; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Peak Cash Balance Point</div>
            <div style="font-size: 1.25rem; font-weight: 800; color: ${activeSim.minBalance < 0 ? '#dc2626' : 'var(--text-main)'}; margin-top: 0.35rem;">
              ₹${activeSim.minBalance.toLocaleString('en-IN')}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${activeSim.minBalance < 0 
                ? `Peak critical deficit on Day ${activeSim.minBalanceDay}` 
                : `Lowest liquidity cushion on Day ${activeSim.minBalanceDay}`}
            </div>
          </div>

          <!-- User-Defined Buffer Target -->
          <div class="card" style="padding: 1.1rem; border-left: 4px solid ${activeSim.isReservePreserved ? '#10b981' : '#f59e0b'};">
            <div style="font-size: 0.72rem; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Protected Reserve Target</div>
            <div style="font-size: 1.25rem; font-weight: 800; color: ${activeSim.isReservePreserved ? 'var(--primary-700)' : '#d97706'}; margin-top: 0.35rem;">
              ₹${effectiveReserve.toLocaleString('en-IN')}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${activeSim.isReservePreserved 
                ? '✓ 100% preserved above target buffer' 
                : `⚠️ Breached for ${activeSim.daysBelowReserve} day(s)`}
            </div>
          </div>

          <!-- Debt Service Burden / DSR -->
          <div class="card" style="padding: 1.1rem; border-left: 4px solid #6366f1;">
            <div style="font-size: 0.72rem; text-transform: uppercase; font-weight: 700; color: var(--text-muted);">Debt Service Stress</div>
            <div style="font-size: 1.25rem; font-weight: 800; color: var(--text-main); margin-top: 0.35rem;">
              ${loanCalc ? `₹${loanCalc.totalRepayment.toLocaleString('en-IN')}` : '₹0 (Zero Debt)'}
            </div>
            <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${loanCalc 
                ? `${Math.round((loanCalc.totalRepayment / (scenario.expectedIncome || 1)) * 100)}% of monthly expected income` 
                : 'Zero borrowing obligation'}
            </div>
          </div>
        </div>

        <!-- Warning Banners Section -->
        ${activeSim.hasNegativeBalance ? `
          <div class="notice-box danger">
            <div style="font-size: 1.35rem;">🚨</div>
            <div>
              <strong>Critical Deficit Warning: Solvency Failure Detected!</strong>
              <div style="font-size: 0.82rem; margin-top: 0.2rem; line-height: 1.4;">
                Your cash trajectory turns negative on <strong>Day ${activeSim.firstNegativeDay}</strong> and plummets to a critical deficit of 
                <strong style="color: #991b1b;">₹${activeSim.minBalance.toLocaleString('en-IN')}</strong>. 
                Risk Factor: <strong>${trajRiskFactor} / 10</strong>. You will default on obligations unless bridged safely.
              </div>
            </div>
          </div>
        ` : ''}

        ${activeSim.repaymentsBeforeIncome.length > 0 ? `
          <div class="notice-box warning">
            <div style="font-size: 1.35rem;">⚠️</div>
            <div>
              <strong>Repayment Timing Risk: Repayment Due Before Payday!</strong>
              <div style="font-size: 0.82rem; margin-top: 0.2rem; line-height: 1.4;">
                Loan repayment is due on <strong>Day ${activeSim.repaymentsBeforeIncome[0].repaymentDay}</strong>, but your expected income doesn't arrive until <strong>Day ${activeSim.repaymentsBeforeIncome[0].firstIncomeDay}</strong>. This creates an immediate default hazard.
              </div>
            </div>
          </div>
        ` : ''}

        ${!activeSim.isReservePreserved ? `
          <div class="notice-box warning">
            <div style="font-size: 1.35rem;">🛡️</div>
            <div>
              <strong>Reserve Buffer Depletion:</strong>
              <div style="font-size: 0.82rem; margin-top: 0.2rem; line-height: 1.4;">
                Your cash balance drops below your user-defined ₹${effectiveReserve.toLocaleString('en-IN')} protected emergency buffer for ${activeSim.daysBelowReserve} day(s).
              </div>
            </div>
          </div>
        ` : ''}

        ${activeSim.unaffordableCommitments.length > 0 ? `
          <div class="notice-box danger">
            <div style="font-size: 1.35rem;">📉</div>
            <div>
              <strong>Essential Commitments At Risk:</strong>
              <div style="font-size: 0.82rem; margin-top: 0.2rem; line-height: 1.4;">
                The following commitment(s) cannot be paid from cash on hand:
                <ul style="margin-left: 1.25rem; margin-top: 0.25rem;">
                  ${activeSim.unaffordableCommitments.map(c => `
                    <li><strong>${escapeHtml(c.label)}</strong> on Day ${c.day}: Shortfall of ₹${c.shortfall.toLocaleString('en-IN')}</li>
                  `).join('')}
                </ul>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Interactive SVG Chart Card -->
        <div class="card chart-card" style="margin-bottom: 2rem;">
          <div class="card-header">
            <div>
              <h3 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                Projected Cash Trajectory & Critical Deficit Marker (Next ${horizonDays} Days)
              </h3>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Visualizes cash curve, shaded deficit hazard zone, and user-defined buffer limits.</span>
            </div>
            <div style="display: flex; gap: 0.5rem; align-items: center;">
              <span class="badge ${activeSim.hasNegativeBalance ? 'badge-risk' : 'badge-verified'}">
                ${activeSim.hasNegativeBalance ? 'Critical Deficit Detected' : 'Solvent Trajectory'}
              </span>
            </div>
          </div>

          <div id="simulator-chart-container" class="chart-svg-container"></div>

          <div class="chart-legend">
            <div class="legend-item">
              <span class="legend-line" style="background-color: #107a56;"></span>
              <span>Proposed Plan Balance (Solid Green)</span>
            </div>
            <div class="legend-item">
              <span class="legend-line" style="background-color: #94a3b8; border-top: 2px dashed #94a3b8;"></span>
              <span>Self-Funded Baseline (Dashed Grey)</span>
            </div>
            <div class="legend-item">
              <span class="legend-line" style="background-color: #dc2626; border-top: 2px dashed #dc2626;"></span>
              <span>₹0 Deficit Danger Line</span>
            </div>
            <div class="legend-item">
              <span class="legend-line" style="background-color: #d97706; border-top: 2px dashed #d97706;"></span>
              <span>₹${effectiveReserve.toLocaleString('en-IN')} Reserve Buffer</span>
            </div>
            ${simDeficitThreshold !== 0 ? `
              <div class="legend-item">
                <span class="legend-line" style="background-color: #ea580c; border-top: 2px dashed #ea580c;"></span>
                <span>₹${simDeficitThreshold.toLocaleString('en-IN')} Custom Risk Limit</span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Interactive What-If Simulator Controls with User-Defined Limits -->
        <div class="card" style="margin-bottom: 2rem;">
          <div class="card-header">
            <div>
              <h3 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" x2="20" y1="21" y2="21"/><line x1="4" x2="20" y1="14" y2="14"/><line x1="4" x2="20" y1="7" y2="7"/></svg>
                Dynamic "What-If" Stress-Test Controls & Custom Limits
              </h3>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Set your own financial limits, stress-test shock scenarios, and evaluate deficit risk in real time.</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SaathiSimulator.resetToOriginal()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              Reset to Baseline
            </button>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem;">
            
            <!-- Proposed Borrowing Amount Slider + Input -->
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <label class="form-label" style="margin-bottom: 0; font-weight: 700;">Proposed Borrowing Amount</label>
                <div style="display: flex; align-items: center; gap: 0.25rem;">
                  <span style="font-weight: 700; color: var(--primary-700);">₹</span>
                  <input type="number" min="0" max="${Math.max(50000, scenario.emergencyAmount * 2)}" step="500" value="${simBorrowingAmount}" 
                         style="width: 105px; padding: 0.25rem 0.5rem; font-size: 0.9rem; font-weight: 700; border-radius: 6px; border: 1px solid var(--border-subtle); color: var(--primary-700); text-align: right;"
                         oninput="SaathiSimulator.updateParam('simBorrowingAmount', Number(this.value))">
                </div>
              </div>
              <input type="range" class="form-control" style="padding: 0; height: 8px; cursor: pointer;" min="0" max="${Math.max(50000, scenario.emergencyAmount * 2)}" step="500" value="${simBorrowingAmount}" oninput="SaathiSimulator.updateParam('simBorrowingAmount', Number(this.value))">
              <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--text-muted); margin-top: 0.35rem;">
                <span>₹0 (Pure Savings)</span>
                <span>₹${Math.round(scenario.emergencyAmount).toLocaleString('en-IN')} (Full Emergency)</span>
              </div>
            </div>

            <!-- Repayment Day Slider + Input -->
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <label class="form-label" style="margin-bottom: 0; font-weight: 700;">Loan Repayment Due Day</label>
                <div style="display: flex; align-items: center; gap: 0.25rem;">
                  <input type="number" min="5" max="${horizonDays}" step="1" value="${simRepaymentDay}" 
                         style="width: 75px; padding: 0.25rem 0.5rem; font-size: 0.9rem; font-weight: 700; border-radius: 6px; border: 1px solid var(--border-subtle); color: ${simRepaymentDay < scenario.incomeDay ? '#dc2626' : 'var(--primary-700)'}; text-align: right;"
                         oninput="SaathiSimulator.updateParam('simRepaymentDay', Number(this.value))">
                </div>
              </div>
              <input type="range" class="form-control" style="padding: 0; height: 8px; cursor: pointer;" min="5" max="${horizonDays}" step="1" value="${simRepaymentDay}" oninput="SaathiSimulator.updateParam('simRepaymentDay', Number(this.value))">
              <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--text-muted); margin-top: 0.35rem;">
                <span>Day 5</span>
                <span style="color: var(--primary-700); font-weight: 600;">Payday: Day ${scenario.incomeDay}</span>
                <span>Day ${horizonDays}</span>
              </div>
            </div>

            <!-- User-Configured Protected Buffer Limit -->
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <label class="form-label" style="margin-bottom: 0; font-weight: 700;">Protected Buffer Target Limit</label>
                <div style="display: flex; align-items: center; gap: 0.25rem;">
                  <span style="font-weight: 700; color: #d97706;">₹</span>
                  <input type="number" min="0" max="50000" step="500" value="${effectiveReserve}" 
                         style="width: 105px; padding: 0.25rem 0.5rem; font-size: 0.9rem; font-weight: 700; border-radius: 6px; border: 1px solid var(--border-subtle); color: #d97706; text-align: right;"
                         oninput="SaathiSimulator.updateParam('simProtectedReserve', Number(this.value))">
                </div>
              </div>
              <input type="range" class="form-control" style="padding: 0; height: 8px; cursor: pointer; accent-color: #d97706;" min="0" max="50000" step="500" value="${effectiveReserve}" oninput="SaathiSimulator.updateParam('simProtectedReserve', Number(this.value))">
              <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--text-muted); margin-top: 0.35rem;">
                <span>₹0 (No Buffer)</span>
                <span>Original: ₹${(scenario.protectedReserve || 0).toLocaleString('en-IN')}</span>
                <span>₹50,000</span>
              </div>
            </div>

            <!-- User-Configured Critical Deficit Alert Threshold -->
            <div style="background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <label class="form-label" style="margin-bottom: 0; font-weight: 700;">Custom Deficit Alert Line</label>
                <div style="display: flex; align-items: center; gap: 0.25rem;">
                  <span style="font-weight: 700; color: #ea580c;">₹</span>
                  <input type="number" min="-10000" max="15000" step="500" value="${simDeficitThreshold}" 
                         style="width: 95px; padding: 0.25rem 0.5rem; font-size: 0.9rem; font-weight: 700; border-radius: 6px; border: 1px solid var(--border-subtle); color: #ea580c; text-align: right;"
                         oninput="SaathiSimulator.updateParam('simDeficitThreshold', Number(this.value))">
                </div>
              </div>
              <input type="range" class="form-control" style="padding: 0; height: 8px; cursor: pointer; accent-color: #ea580c;" min="-10000" max="15000" step="500" value="${simDeficitThreshold}" oninput="SaathiSimulator.updateParam('simDeficitThreshold', Number(this.value))">
              <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--text-muted); margin-top: 0.35rem;">
                <span>-₹10,000 (Loose)</span>
                <span>₹0 (Standard)</span>
                <span>+₹15,000 (Strict)</span>
              </div>
            </div>

            <!-- Income Delay Stress Test -->
            <div style="display: flex; flex-direction: column; justify-content: center; background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; cursor: pointer; font-weight: 600;">
                <input type="checkbox" ${simStressIncome ? 'checked' : ''} onchange="SaathiSimulator.updateParam('simStressIncome', this.checked)">
                <span>Stress-Test: Delay Expected Income by 15 Days</span>
              </label>
              <span style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.25rem;">
                Shifts salary from Day ${scenario.incomeDay} to Day ${scenario.incomeDay + 15} to test buffer resilience.
              </span>
            </div>

            <!-- Payment Extension Simulation -->
            <div style="display: flex; flex-direction: column; justify-content: center; background: var(--bg-subtle); padding: 1rem; border-radius: var(--radius-md);">
              <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; cursor: pointer; font-weight: 600;">
                <input type="checkbox" ${simBillExtensionActive ? 'checked' : ''} onchange="SaathiSimulator.updateParam('simBillExtensionActive', this.checked)">
                <span>Simulate 14-Day Payment Extension on Essential Bill</span>
              </label>
              <span style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.25rem;">
                Tests impact if your college or landlord grants a 2-week postponement.
              </span>
            </div>
          </div>
        </div>

        <!-- Cash-Flow Event Milestones Timeline -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                Cash-Flow Event Timeline (Chronological Execution)
              </h3>
              <span style="font-size: 0.8rem; color: var(--text-muted);">Every dated inflow and outflow modeled deterministically.</span>
            </div>
          </div>

          <div class="timeline-list">
            ${renderTimelineRows(activeSim, scenario)}
          </div>
        </div>
      </div>
    `;
  }

  function renderTimelineRows(sim, scenario) {
    // Extract events across days
    const events = [];
    sim.dailyProjections.forEach(pt => {
      if (pt.events && pt.events.length > 0) {
        pt.events.forEach(ev => {
          events.push({
            day: pt.day,
            balanceAfter: pt.balance,
            ...ev
          });
        });
      }
    });

    if (events.length === 0) {
      return '<div style="color: var(--text-muted); padding: 1rem;">No events scheduled.</div>';
    }

    return events.map(ev => {
      let markerClass = 'expense';
      let sign = '-';
      let color = '#d97706';

      if (ev.type === 'INCOME' || ev.type === 'BORROWING_DISBURSEMENT') {
        markerClass = 'income';
        sign = '+';
        color = '#107a56';
      } else if (ev.type === 'EMERGENCY_EXPENSE') {
        markerClass = 'emergency';
        sign = '-';
        color = '#dc2626';
      } else if (ev.type === 'LOAN_REPAYMENT') {
        markerClass = 'repay';
        sign = '-';
        color = '#2563eb';
      }

      return `
        <div class="timeline-row">
          <div class="timeline-marker ${markerClass}">
            Day ${ev.day}
          </div>
          <div class="timeline-details">
            <div>
              <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-main);">
                ${escapeHtml(ev.label)}
              </div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">
                Type: ${ev.type} • Resulting Balance: 
                <strong style="color: ${ev.balanceAfter < 0 ? '#dc2626' : 'var(--text-main)'};">
                  ₹${ev.balanceAfter.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
            <div style="font-size: 1.1rem; font-weight: 800; color: ${color};">
              ${sign}₹${ev.amount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function updateParam(param, val) {
    if (param === 'simBorrowingAmount') simBorrowingAmount = Math.max(0, Number(val) || 0);
    if (param === 'simRepaymentDay') simRepaymentDay = Math.max(1, Number(val) || 1);
    if (param === 'simProtectedReserve') simProtectedReserve = Math.max(0, Number(val) || 0);
    if (param === 'simDeficitThreshold') simDeficitThreshold = Number(val) || 0;
    if (param === 'simStressIncome') simStressIncome = Boolean(val);
    if (param === 'simBillExtensionActive') simBillExtensionActive = Boolean(val);

    SaathiApp.renderView();
  }

  function afterRender() {
    // Render the SVG chart after DOM nodes are available
    const appState = SaathiApp.getState();
    const scenario = appState.currentScenario;
    if (!scenario) return;

    const { activeSim, baselineSim, effectiveReserve } = recalculateSimulator();

    SaathiCharts.renderCashFlowChart({
      containerId: 'simulator-chart-container',
      dailyProjections: activeSim.dailyProjections,
      protectedReserve: effectiveReserve,
      customDeficitThreshold: simDeficitThreshold,
      comparisonProjections: baselineSim.dailyProjections,
      horizonDays
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  root.SaathiSimulator = {
    render: renderSimulator,
    setHorizon,
    loadOptionToSimulator,
    resetToOriginal,
    updateParam,
    afterRender
  };
})(typeof window !== 'undefined' ? window : globalThis);
