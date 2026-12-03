/**
 * Page 2: Emergency Assessment Intake Wizard Component
 */
(function(root) {
  'use strict';

  let currentStep = 1;
  const totalSteps = 4;

  // Working assessment draft
  let draft = {
    title: 'New Emergency Plan',
    category: 'Medical expenses',
    emergencyAmount: 8000,
    deadlineDays: 2,
    description: '',
    availableSavings: 3000,
    protectedReserve: 1000,
    expectedIncome: 7000,
    incomeDay: 10,
    isIncomeUncertain: false,
    essentialExpenses: [
      { id: 'exp-1', label: 'Upcoming College Semester Fee', amount: 4000, dueDay: 7, category: 'Education' }
    ],
    existingDebts: [
      { id: 'deb-1', label: 'Two-Wheeler EMI', amount: 1200, dueDay: 12, category: 'EMI' }
    ],
    availableAlternatives: [],
    borrowingOptions: []
  };

  function setDraft(newDraft) {
    draft = JSON.parse(JSON.stringify(newDraft));
    currentStep = 1;
  }

  function getDraft() {
    return draft;
  }

  function goToStep(step) {
    if (step >= 1 && step <= totalSteps) {
      currentStep = step;
      SaathiApp.renderView();
    }
  }

  function nextStep() {
    if (currentStep < totalSteps) {
      currentStep++;
      SaathiApp.renderView();
    } else {
      submitAssessment();
    }
  }

  function prevStep() {
    if (currentStep > 1) {
      currentStep--;
      SaathiApp.renderView();
    }
  }

  function addEssentialExpense() {
    draft.essentialExpenses.push({
      id: `exp-${Date.now()}`,
      label: 'New Essential Bill',
      amount: 1500,
      dueDay: 15,
      category: 'General'
    });
    SaathiApp.renderView();
  }

  function removeEssentialExpense(idx) {
    draft.essentialExpenses.splice(idx, 1);
    SaathiApp.renderView();
  }

  function addExistingDebt() {
    draft.existingDebts.push({
      id: `deb-${Date.now()}`,
      label: 'New Loan EMI / BNPL',
      amount: 1000,
      dueDay: 10,
      category: 'Debt EMI'
    });
    SaathiApp.renderView();
  }

  function removeExistingDebt(idx) {
    draft.existingDebts.splice(idx, 1);
    SaathiApp.renderView();
  }

  function addAlternative() {
    draft.availableAlternatives.push({
      id: `alt-${Date.now()}`,
      title: 'Payment Extension Request',
      type: 'Provider Extension',
      estimatedRelief: Math.round(draft.emergencyAmount * 0.5),
      verificationStatus: 'REQUEST_NOT_YET_APPROVED',
      timingDays: 2
    });
    SaathiApp.renderView();
  }

  function removeAlternative(idx) {
    draft.availableAlternatives.splice(idx, 1);
    SaathiApp.renderView();
  }

  function addBorrowingOption() {
    draft.borrowingOptions.push({
      id: `bor-${Date.now()}`,
      name: 'Proposed Short-Term Loan',
      principal: draft.emergencyAmount,
      annualInterestRate: 24,
      tenureDays: 30,
      upfrontFeePercent: 2,
      upfrontFeeFixed: 150,
      repaymentDueDay: 28,
      disbursalDays: 1,
      hasUnknownCosts: false
    });
    SaathiApp.renderView();
  }

  function removeBorrowingOption(idx) {
    draft.borrowingOptions.splice(idx, 1);
    SaathiApp.renderView();
  }

  function updateDraftField(field, val) {
    draft[field] = val;
  }

  function submitAssessment() {
    // Run evaluation
    const evalResult = SaathiEngine.evaluateDecisionOptions(draft);
    SaathiApp.setCurrentScenario(draft, evalResult);
    SaathiApp.showToast('Emergency assessment evaluated successfully!', 'success');
    SaathiApp.navigate('results');
  }

  function renderAssessment() {
    return `
      <div style="max-width: 900px; margin: 0 auto;">
        
        <!-- Voice Command Auto-Fill Banner -->
        <div style="background: linear-gradient(135deg, #064e3b 0%, #047857 100%); color: white; border-radius: 18px; padding: 1.15rem 1.4rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.85rem; box-shadow: 0 10px 25px -5px rgba(6, 78, 59, 0.35); border: 1px solid rgba(255, 255, 255, 0.15);">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <div style="width: 44px; height: 44px; border-radius: 50%; background: rgba(255, 255, 255, 0.2); display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
              🎙️
            </div>
            <div>
              <div style="font-weight: 800; font-size: 1rem; letter-spacing: -0.01em;">Voice Command Scenario Creator</div>
              <div style="font-size: 0.8rem; opacity: 0.9; margin-top: 0.1rem;">Don't want to type manually? Speak naturally and AI will fill all steps & create the scenario automatically.</div>
            </div>
          </div>
          <button type="button" class="btn btn-mint" onclick="SaathiVoice.openModal()" style="font-weight: 800; padding: 0.6rem 1.25rem; font-size: 0.88rem; border-radius: var(--radius-full); box-shadow: 0 4px 14px rgba(0,0,0,0.2); display: inline-flex; align-items: center; gap: 0.4rem;">
            <span>🎙️</span> Speak Scenario Now
          </button>
        </div>

        <!-- Step Wizard Progress Bar -->
        <div class="step-wizard">
          <div class="wizard-step ${currentStep === 1 ? 'active' : currentStep > 1 ? 'completed' : ''}" onclick="SaathiAssessment.goToStep(1)">
            <div class="step-number">1</div>
            <div class="step-label">1. Emergency Details</div>
          </div>
          <div class="wizard-step ${currentStep === 2 ? 'active' : currentStep > 2 ? 'completed' : ''}" onclick="SaathiAssessment.goToStep(2)">
            <div class="step-number">2</div>
            <div class="step-label">2. Savings & Income</div>
          </div>
          <div class="wizard-step ${currentStep === 3 ? 'active' : currentStep > 3 ? 'completed' : ''}" onclick="SaathiAssessment.goToStep(3)">
            <div class="step-number">3</div>
            <div class="step-label">3. Bills & Debts</div>
          </div>
          <div class="wizard-step ${currentStep === 4 ? 'active' : ''}" onclick="SaathiAssessment.goToStep(4)">
            <div class="step-number">4</div>
            <div class="step-label">4. Review & Simulate</div>
          </div>
        </div>

        <!-- Wizard Step Containers -->
        <div class="card" style="padding: 2rem;">
          ${currentStep === 1 ? renderStep1() : ''}
          ${currentStep === 2 ? renderStep2() : ''}
          ${currentStep === 3 ? renderStep3() : ''}
          ${currentStep === 4 ? renderStep4() : ''}

          <!-- Wizard Actions Navigation -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 2rem; padding-top: 1.25rem; border-top: 1px solid var(--border-subtle);">
            <div>
              ${currentStep > 1 ? `
                <button class="btn btn-secondary" onclick="SaathiAssessment.prevStep()">
                  ← Back
                </button>
              ` : `
                <button class="btn btn-secondary" onclick="SaathiApp.navigate('dashboard')">
                  Cancel
                </button>
              `}
            </div>
            <div style="display: flex; gap: 0.75rem;">
              ${currentStep < totalSteps ? `
                <button class="btn btn-primary" onclick="SaathiAssessment.nextStep()">
                  Continue to Next Step →
                </button>
              ` : `
                <button class="btn btn-primary btn-lg" onclick="SaathiAssessment.submitAssessment()" style="background-color: var(--primary-700);">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Generate Decision Plan & Simulation
                </button>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // --- Step 1: Emergency Intake ---
  function renderStep1() {
    return `
      <div>
        <div style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h2 style="font-size: 1.35rem; font-weight: 700;">Step 1: Emergency Event Details</h2>
            <p style="font-size: 0.85rem; color: var(--text-muted);">
              Define the nature of the sudden financial demand and the exact time window before payment is due.
            </p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="SaathiVoice.openModal()" style="font-weight: 700; display: inline-flex; align-items: center; gap: 0.35rem; border-color: #059669; color: #059669; border-radius: var(--radius-full); padding: 0.35rem 0.85rem;">
            <span>🎙️</span> Voice Auto-Fill
          </button>
        </div>

        <div class="form-group">
          <label class="form-label">Scenario Plan Title</label>
          <input type="text" class="form-control" value="${escapeHtml(draft.title)}" oninput="SaathiAssessment.updateDraftField('title', this.value)" placeholder="e.g., Hospital Emergency / Semester Fee">
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Emergency Category</label>
            <select class="form-control" onchange="SaathiAssessment.updateDraftField('category', this.value)">
              <option value="Medical expenses" ${draft.category === 'Medical expenses' ? 'selected' : ''}>Medical expenses</option>
              <option value="Education and college fees" ${draft.category === 'Education and college fees' ? 'selected' : ''}>Education and college fees</option>
              <option value="Essential repairs" ${draft.category === 'Essential repairs' ? 'selected' : ''}>Essential repairs</option>
              <option value="Urgent travel" ${draft.category === 'Urgent travel' ? 'selected' : ''}>Urgent travel</option>
              <option value="Family emergencies" ${draft.category === 'Family emergencies' ? 'selected' : ''}>Family emergencies</option>
              <option value="Other unexpected expenses" ${draft.category === 'Other unexpected expenses' ? 'selected' : ''}>Other unexpected expenses</option>
            </select>
            <div class="form-helper">Category determines targeted non-loan assistance resources.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Emergency Amount Required (₹)</label>
            <div class="input-with-symbol">
              <span class="symbol">₹</span>
              <input type="number" class="form-control" min="100" step="100" value="${draft.emergencyAmount}" oninput="SaathiAssessment.updateDraftField('emergencyAmount', Number(this.value))">
            </div>
            <div class="form-helper">Total urgent cash needed.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Payment Deadline (Days from Today)</label>
            <input type="number" class="form-control" min="0" max="60" value="${draft.deadlineDays}" oninput="SaathiAssessment.updateDraftField('deadlineDays', Number(this.value))">
            <div class="form-helper">e.g., 1 for tomorrow, 2 for 48 hours.</div>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Brief Context / Notes (Optional)</label>
          <textarea class="form-control" rows="2" placeholder="e.g. Hospital admission desk requesting clearance before procedure..." oninput="SaathiAssessment.updateDraftField('description', this.value)">${escapeHtml(draft.description || '')}</textarea>
        </div>
      </div>
    `;
  }

  // --- Step 2: Baseline Savings & Protected Reserve ---
  function renderStep2() {
    const usable = Math.max(0, draft.availableSavings - draft.protectedReserve);
    const isDeficit = draft.availableSavings < draft.protectedReserve;

    return `
      <div>
        <div style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.35rem; font-weight: 700;">Step 2: Financial Foundation & Buffer</h2>
          <p style="font-size: 0.85rem; color: var(--text-muted);">
            Saathi protects your minimum emergency reserve so you don't exhaust 100% of your liquidity.
          </p>
        </div>

        <div class="form-row" style="margin-bottom: 1.25rem;">
          <div class="form-group">
            <label class="form-label">Total Liquid Savings On Hand (₹)</label>
            <div class="input-with-symbol">
              <span class="symbol">₹</span>
              <input type="number" class="form-control" min="0" step="500" value="${draft.availableSavings}" oninput="SaathiAssessment.updateDraftField('availableSavings', Number(this.value)); SaathiApp.renderView();">
            </div>
            <div class="form-helper">Bank account balance + physical cash.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Protected Reserve Cushion (₹)</label>
            <div class="input-with-symbol">
              <span class="symbol">₹</span>
              <input type="number" class="form-control" min="0" step="500" value="${draft.protectedReserve}" oninput="SaathiAssessment.updateDraftField('protectedReserve', Number(this.value)); SaathiApp.renderView();">
            </div>
            <div class="form-helper">Untouchable safety buffer to prevent zero-balance crises.</div>
          </div>
        </div>

        <!-- Buffer Analysis Card -->
        <div class="notice-box ${isDeficit ? 'danger' : 'info'}" style="margin-bottom: 1.5rem;">
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 0.9rem; margin-bottom: 0.25rem;">
              ${isDeficit ? '⚠️ Current Savings Already Below Protected Reserve' : '🛡️ Reserve Protection Activated'}
            </div>
            <div style="font-size: 0.82rem; line-height: 1.5;">
              ${isDeficit 
                ? `You have ₹${draft.availableSavings.toLocaleString('en-IN')}, which is ₹${(draft.protectedReserve - draft.availableSavings).toLocaleString('en-IN')} below your desired ₹${draft.protectedReserve.toLocaleString('en-IN')} reserve. <strong>Usable safe savings is ₹0.</strong> Saathi will not recommend draining this residual cash.`
                : `Out of ₹${draft.availableSavings.toLocaleString('en-IN')} savings, <strong>₹${usable.toLocaleString('en-IN')}</strong> can safely be applied to this emergency while keeping your ₹${draft.protectedReserve.toLocaleString('en-IN')} reserve intact.`
              }
            </div>
          </div>
        </div>

        <div style="margin-top: 1.5rem; padding-top: 1.25rem; border-top: 1px solid var(--border-subtle);">
          <h3 style="font-size: 1.1rem; font-weight: 700; margin-bottom: 0.35rem;">Expected Future Income</h3>
          <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 1rem;">
            Do not assume future income is guaranteed. Mark irregular or delayed payments as uncertain.
          </p>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Expected Inflow Amount (₹)</label>
              <div class="input-with-symbol">
                <span class="symbol">₹</span>
                <input type="number" class="form-control" min="0" step="1000" value="${draft.expectedIncome}" oninput="SaathiAssessment.updateDraftField('expectedIncome', Number(this.value))">
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Expected Arrival Date (Days from Today)</label>
              <input type="number" class="form-control" min="1" max="90" value="${draft.incomeDay}" oninput="SaathiAssessment.updateDraftField('incomeDay', Number(this.value))">
              <div class="form-helper">e.g., 10 for salary arriving on Day 10.</div>
            </div>

            <div class="form-group" style="display: flex; flex-direction: column; justify-content: center;">
              <label class="form-label">Income Certainty Status</label>
              <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; cursor: pointer;">
                <input type="checkbox" ${draft.isIncomeUncertain ? 'checked' : ''} onchange="SaathiAssessment.updateDraftField('isIncomeUncertain', this.checked)">
                <span style="font-weight: 600; color: ${draft.isIncomeUncertain ? '#dc2626' : 'var(--text-main)'}">
                  Mark as Uncertain / Potentially Delayed
                </span>
              </label>
              <div class="form-helper">Enables separate stress-testing in the Digital Twin.</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // --- Step 3: Upcoming Commitments & Existing Debts ---
  function renderStep3() {
    return `
      <div>
        <div style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.35rem; font-weight: 700;">Step 3: Upcoming Commitments & Debt Obligations</h2>
          <p style="font-size: 0.85rem; color: var(--text-muted);">
            Taking a hasty emergency loan often causes default on next week's college fee, house rent, or existing EMI.
          </p>
        </div>

        <!-- Essential Expenses Section -->
        <div style="margin-bottom: 2rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <h3 style="font-size: 1.05rem; font-weight: 700;">Upcoming Essential Expenses (Rent, Fees, Food, Utilities)</h3>
            <button class="btn btn-secondary btn-sm" onclick="SaathiAssessment.addEssentialExpense()">
              + Add Essential Expense
            </button>
          </div>

          ${draft.essentialExpenses.length === 0 ? `
            <div style="padding: 1rem; background: var(--bg-subtle); border-radius: var(--radius-md); font-size: 0.85rem; color: var(--text-muted); text-align: center;">
              No upcoming essential bills recorded. If you have upcoming rent, college fees, or utilities, add them so Saathi can protect them.
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${draft.essentialExpenses.map((exp, idx) => `
                <div style="display: grid; grid-template-columns: 2fr 1.2fr 1fr 1fr 40px; gap: 0.5rem; align-items: center; background: #ffffff; border: 1px solid var(--border-subtle); padding: 0.65rem 0.85rem; border-radius: var(--radius-md);">
                  <input type="text" class="form-control" value="${escapeHtml(exp.label)}" placeholder="Expense Name" oninput="SaathiAssessment.getDraft().essentialExpenses[${idx}].label = this.value;">
                  <div class="input-with-symbol">
                    <span class="symbol">₹</span>
                    <input type="number" class="form-control" value="${exp.amount}" min="0" oninput="SaathiAssessment.getDraft().essentialExpenses[${idx}].amount = Number(this.value);">
                  </div>
                  <select class="form-control" onchange="SaathiAssessment.getDraft().essentialExpenses[${idx}].category = this.value;">
                    <option value="Education" ${exp.category === 'Education' ? 'selected' : ''}>Education</option>
                    <option value="Rent" ${exp.category === 'Rent' ? 'selected' : ''}>Rent</option>
                    <option value="Utilities" ${exp.category === 'Utilities' ? 'selected' : ''}>Utilities</option>
                    <option value="Food & Living" ${exp.category === 'Food & Living' ? 'selected' : ''}>Food</option>
                    <option value="General" ${exp.category === 'General' ? 'selected' : ''}>General</option>
                  </select>
                  <div style="display: flex; align-items: center; gap: 0.25rem;">
                    <span style="font-size: 0.75rem; color: var(--text-muted);">Day</span>
                    <input type="number" class="form-control" style="width: 60px;" min="0" max="90" value="${exp.dueDay}" oninput="SaathiAssessment.getDraft().essentialExpenses[${idx}].dueDay = Number(this.value);">
                  </div>
                  <button class="btn btn-danger btn-sm" style="padding: 0.35rem;" onclick="SaathiAssessment.removeEssentialExpense(${idx})">✕</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Existing Debts & EMIs -->
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <h3 style="font-size: 1.05rem; font-weight: 700;">Existing Debts, EMIs & BNPL Commitments</h3>
            <button class="btn btn-secondary btn-sm" onclick="SaathiAssessment.addExistingDebt()">
              + Add Existing Debt
            </button>
          </div>

          ${draft.existingDebts.length === 0 ? `
            <div style="padding: 1rem; background: var(--bg-subtle); border-radius: var(--radius-md); font-size: 0.85rem; color: var(--text-muted); text-align: center;">
              No existing loans or EMIs. You are debt-free entering this emergency.
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${draft.existingDebts.map((deb, idx) => `
                <div style="display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 40px; gap: 0.5rem; align-items: center; background: #ffffff; border: 1px solid var(--border-subtle); padding: 0.65rem 0.85rem; border-radius: var(--radius-md);">
                  <input type="text" class="form-control" value="${escapeHtml(deb.label)}" placeholder="e.g. Two Wheeler EMI / Credit Card" oninput="SaathiAssessment.getDraft().existingDebts[${idx}].label = this.value;">
                  <div class="input-with-symbol">
                    <span class="symbol">₹</span>
                    <input type="number" class="form-control" value="${deb.amount}" min="0" oninput="SaathiAssessment.getDraft().existingDebts[${idx}].amount = Number(this.value);">
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.25rem;">
                    <span style="font-size: 0.75rem; color: var(--text-muted);">Due Day</span>
                    <input type="number" class="form-control" style="width: 70px;" min="0" max="90" value="${deb.dueDay}" oninput="SaathiAssessment.getDraft().existingDebts[${idx}].dueDay = Number(this.value);">
                  </div>
                  <button class="btn btn-danger btn-sm" style="padding: 0.35rem;" onclick="SaathiAssessment.removeExistingDebt(${idx})">✕</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }

  // --- Step 4: Alternatives, Borrowing Options & Review Screen ---
  function renderStep4() {
    const gapAnalysis = SaathiEngine.calculateFundingGap(draft.emergencyAmount, draft.availableSavings, draft.protectedReserve);
    const validation = SaathiEngine.validateFinancialInputs(draft);

    return `
      <div>
        <div style="margin-bottom: 1.5rem;">
          <h2 style="font-size: 1.35rem; font-weight: 700;">Step 4: Review Assessment & Configure Options</h2>
          <p style="font-size: 0.85rem; color: var(--text-muted);">
            Review the computed funding gap, add specific relief requests or loan proposals, and launch the decision engine.
          </p>
        </div>

        <!-- Calculated Summary Cards -->
        <div class="stat-grid" style="margin-bottom: 1.5rem;">
          <div class="stat-tile">
            <div class="stat-title">Emergency Demand</div>
            <div class="stat-value" style="color: #dc2626;">₹${draft.emergencyAmount.toLocaleString('en-IN')}</div>
            <div class="stat-subtext">Deadline: Day ${draft.deadlineDays}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-title">Safe Usable Savings</div>
            <div class="stat-value" style="color: var(--primary-700);">₹${gapAnalysis.usableSavings.toLocaleString('en-IN')}</div>
            <div class="stat-subtext">Protected reserve: ₹${draft.protectedReserve.toLocaleString('en-IN')}</div>
          </div>
          <div class="stat-tile ${gapAnalysis.fundingGap > 0 ? 'warning' : ''}">
            <div class="stat-title">Unfunded Shortfall</div>
            <div class="stat-value">₹${gapAnalysis.fundingGap.toLocaleString('en-IN')}</div>
            <div class="stat-subtext">${gapAnalysis.fundingGap === 0 ? 'Fully covered by safe savings!' : 'Must bridge without debt trap'}</div>
          </div>
        </div>

        ${!validation.isValid ? `
          <div class="notice-box danger">
            <div>
              <strong>Incomplete Information Detected:</strong>
              <ul style="margin-left: 1.25rem; margin-top: 0.25rem;">
                ${validation.issues.map(iss => `<li>${iss}</li>`).join('')}
              </ul>
            </div>
          </div>
        ` : ''}

        <!-- Non-Loan Alternatives Considered -->
        <div style="margin-bottom: 2rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <div>
              <h3 style="font-size: 1.05rem; font-weight: 700;">Non-Loan Alternatives Considered</h3>
              <span style="font-size: 0.78rem; color: var(--text-muted);">Payment extensions, employer advances, hardship waivers</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SaathiAssessment.addAlternative()">
              + Add Alternative Request
            </button>
          </div>

          ${draft.availableAlternatives.length === 0 ? `
            <div style="padding: 1rem; background: var(--bg-subtle); border-radius: var(--radius-md); font-size: 0.85rem; color: var(--text-muted); display: flex; justify-content: space-between; align-items: center;">
              <span>No manual non-loan alternative added. (Saathi will automatically check the Assistance Directory for you).</span>
              <button class="btn btn-mint btn-sm" onclick="SaathiApp.navigate('directory')">Browse Directory</button>
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${draft.availableAlternatives.map((alt, idx) => `
                <div style="background: #ffffff; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 0.85rem;">
                  <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
                    <input type="text" class="form-control" value="${escapeHtml(alt.title)}" placeholder="Alternative Title" oninput="SaathiAssessment.getDraft().availableAlternatives[${idx}].title = this.value;">
                    <div class="input-with-symbol">
                      <span class="symbol">₹</span>
                      <input type="number" class="form-control" value="${alt.estimatedRelief}" oninput="SaathiAssessment.getDraft().availableAlternatives[${idx}].estimatedRelief = Number(this.value);">
                    </div>
                    <div style="display:flex; align-items:center; gap:0.25rem;">
                      <span style="font-size:0.75rem; color:var(--text-muted);">Days:</span>
                      <input type="number" class="form-control" style="width:60px;" value="${alt.timingDays}" oninput="SaathiAssessment.getDraft().availableAlternatives[${idx}].timingDays = Number(this.value);">
                    </div>
                    <button class="btn btn-danger btn-sm" onclick="SaathiAssessment.removeAlternative(${idx})">✕</button>
                  </div>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <span style="font-size: 0.75rem; font-weight: 600; color: var(--text-muted);">Status:</span>
                    <select class="form-control" style="font-size: 0.8rem; padding: 0.35rem;" onchange="SaathiAssessment.getDraft().availableAlternatives[${idx}].verificationStatus = this.value;">
                      <option value="REQUEST_NOT_YET_APPROVED" ${alt.verificationStatus === 'REQUEST_NOT_YET_APPROVED' ? 'selected' : ''}>Request Not Yet Approved</option>
                      <option value="USER_MUST_CONFIRM_ELIGIBILITY" ${alt.verificationStatus === 'USER_MUST_CONFIRM_ELIGIBILITY' ? 'selected' : ''}>User Must Confirm Eligibility</option>
                      <option value="VERIFIED_RESOURCE" ${alt.verificationStatus === 'VERIFIED_RESOURCE' ? 'selected' : ''}>Verified Resource</option>
                      <option value="ILLUSTRATIVE_DEMO_ENTRY" ${alt.verificationStatus === 'ILLUSTRATIVE_DEMO_ENTRY' ? 'selected' : ''}>Illustrative Demo Entry</option>
                    </select>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Proposed Borrowing / Credit Lines -->
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <div>
              <h3 style="font-size: 1.05rem; font-weight: 700;">Proposed Borrowing / Credit Options (If Any)</h3>
              <span style="font-size: 0.78rem; color: var(--text-muted);">Specify instant apps, BNPL, credit cards to model true cost</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SaathiAssessment.addBorrowingOption()">
              + Add Borrowing Option
            </button>
          </div>

          ${draft.borrowingOptions.length === 0 ? `
            <div style="padding: 1rem; background: var(--bg-subtle); border-radius: var(--radius-md); font-size: 0.85rem; color: var(--text-muted);">
              No external loan added. Saathi will automatically model a standard benchmark micro-loan option to compare against your debt-free alternatives.
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${draft.borrowingOptions.map((bor, idx) => `
                <div style="background: #ffffff; border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 0.85rem;">
                  <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 40px; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
                    <input type="text" class="form-control" value="${escapeHtml(bor.name)}" placeholder="Lender / App Name" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].name = this.value;">
                    <div class="input-with-symbol">
                      <span class="symbol">₹</span>
                      <input type="number" class="form-control" value="${bor.principal}" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].principal = Number(this.value);">
                    </div>
                    <div style="display:flex; align-items:center; gap:0.25rem;">
                      <span style="font-size:0.75rem; color:var(--text-muted);">Rate%:</span>
                      <input type="number" class="form-control" style="width:65px;" value="${bor.annualInterestRate}" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].annualInterestRate = Number(this.value);">
                    </div>
                    <div style="display:flex; align-items:center; gap:0.25rem;">
                      <span style="font-size:0.75rem; color:var(--text-muted);">Due Day:</span>
                      <input type="number" class="form-control" style="width:65px;" value="${bor.repaymentDueDay}" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].repaymentDueDay = Number(this.value);">
                    </div>
                    <button class="btn btn-danger btn-sm" onclick="SaathiAssessment.removeBorrowingOption(${idx})">✕</button>
                  </div>
                  <div style="display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; font-size: 0.8rem; color: var(--text-muted);">
                    <div style="display: flex; align-items: center; gap: 0.35rem;">
                      <span>Upfront Fee%:</span>
                      <input type="number" class="form-control" style="width: 60px; padding: 0.25rem 0.4rem;" value="${bor.upfrontFeePercent}" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].upfrontFeePercent = Number(this.value);">
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.35rem;">
                      <span>Fixed Fee (₹):</span>
                      <input type="number" class="form-control" style="width: 70px; padding: 0.25rem 0.4rem;" value="${bor.upfrontFeeFixed}" oninput="SaathiAssessment.getDraft().borrowingOptions[${idx}].upfrontFeeFixed = Number(this.value);">
                    </div>
                    <label style="display: flex; align-items: center; gap: 0.35rem; cursor: pointer;">
                      <input type="checkbox" ${bor.hasUnknownCosts ? 'checked' : ''} onchange="SaathiAssessment.getDraft().borrowingOptions[${idx}].hasUnknownCosts = this.checked;">
                      <span>Has hidden or unknown clauses</span>
                    </label>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  root.SaathiAssessment = {
    render: renderAssessment,
    goToStep,
    nextStep,
    prevStep,
    setDraft,
    getDraft,
    updateDraftField,
    addEssentialExpense,
    removeEssentialExpense,
    addExistingDebt,
    removeExistingDebt,
    addAlternative,
    removeAlternative,
    addBorrowingOption,
    removeBorrowingOption,
    submitAssessment
  };
})(typeof window !== 'undefined' ? window : globalThis);
