/**
 * Page 1: Home Dashboard Component — High-End Modern FinTech Command Center
 * Features:
 * - Fluid Ambient Hero with Resilience Radar
 * - Live Interactive Emergency Playground (Instant Drag-and-Simulate)
 * - Evaluator Preset Capsules (1-Click Real Scenarios)
 * - Active Digital Twin Command Bar (Visual 3-Segment Gap Meter)
 * - Architectural Bento Grid showcasing the 3 core pillars
 */
(function(root) {
  'use strict';

  // Local escapeHtml fallback
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    if (typeof window !== 'undefined' && window.escapeHtml) return window.escapeHtml(str);
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Interactive Playground State with User-Configurable Limits
  let playground = {
    emergency: 10000,
    savings: 4000,
    reserve: 1500,
    limits: {
      minEmergency: 0,
      maxEmergency: 50000,
      stepEmergency: 500,
      minSavings: 0,
      maxSavings: 50000,
      stepSavings: 500,
      minReserve: 0,
      maxReserve: 25000,
      stepReserve: 250,
      customThreshold: 0
    },
    showCustomLimits: false
  };

  function toggleCustomLimits() {
    playground.showCustomLimits = !playground.showCustomLimits;
    const panel = document.getElementById('playground-custom-limits-panel');
    if (panel) {
      panel.style.display = playground.showCustomLimits ? 'block' : 'none';
    }
  }

  function setPlaygroundLimit(limitKey, val) {
    const num = Math.max(0, Number(val) || 0);
    playground.limits[limitKey] = num;

    // Synchronize slider and input attributes dynamically
    if (limitKey === 'maxEmergency') {
      const sl = document.getElementById('pg-emergency-slider');
      const inEl = document.getElementById('pg-emergency-input');
      if (sl) sl.max = num;
      if (inEl) inEl.max = num;
      const maxLbl = document.getElementById('pg-emergency-max-lbl');
      if (maxLbl) maxLbl.textContent = '₹' + num.toLocaleString('en-IN');
      if (playground.emergency > num) updatePlayground('emergency', num);
    } else if (limitKey === 'maxSavings') {
      const sl = document.getElementById('pg-savings-slider');
      const inEl = document.getElementById('pg-savings-input');
      if (sl) sl.max = num;
      if (inEl) inEl.max = num;
      const maxLbl = document.getElementById('pg-savings-max-lbl');
      if (maxLbl) maxLbl.textContent = '₹' + num.toLocaleString('en-IN');
      if (playground.savings > num) updatePlayground('savings', num);
    } else if (limitKey === 'maxReserve') {
      const sl = document.getElementById('pg-reserve-slider');
      const inEl = document.getElementById('pg-reserve-input');
      if (sl) sl.max = num;
      if (inEl) inEl.max = num;
      const maxLbl = document.getElementById('pg-reserve-max-lbl');
      if (maxLbl) maxLbl.textContent = '₹' + num.toLocaleString('en-IN');
      if (playground.reserve > num) updatePlayground('reserve', num);
    } else if (limitKey === 'customThreshold') {
      updatePlaygroundMetricsOnly();
    }
  }

  function applyPlaygroundPreset(em, sav, res, maxEm, maxSav, maxRes) {
    if (maxEm) playground.limits.maxEmergency = maxEm;
    if (maxSav) playground.limits.maxSavings = maxSav;
    if (maxRes) playground.limits.maxReserve = maxRes;

    playground.emergency = em;
    playground.savings = sav;
    playground.reserve = res;

    // Refresh inputs & sliders
    ['emergency', 'savings', 'reserve'].forEach(f => {
      const sl = document.getElementById(`pg-${f}-slider`);
      const inEl = document.getElementById(`pg-${f}-input`);
      const valEl = document.getElementById(`pg-${f}-val`);
      const maxEl = document.getElementById(`pg-${f}-max-lbl`);
      const maxLimit = playground.limits[`max${f.charAt(0).toUpperCase() + f.slice(1)}`];

      if (sl) {
        sl.max = maxLimit;
        sl.value = playground[f];
      }
      if (inEl) {
        inEl.max = maxLimit;
        inEl.value = playground[f];
      }
      if (valEl) valEl.textContent = '₹' + playground[f].toLocaleString('en-IN');
      if (maxEl) maxEl.textContent = '₹' + maxLimit.toLocaleString('en-IN');
    });

    updatePlaygroundMetricsOnly();
  }

  function updatePlayground(field, value, isFromInput) {
    let num = Math.max(0, Number(value) || 0);

    // Auto-expand maximum limit if user enters an amount greater than current max
    const maxKey = `max${field.charAt(0).toUpperCase() + field.slice(1)}`;
    if (num > playground.limits[maxKey]) {
      playground.limits[maxKey] = Math.ceil(num * 1.25 / 5000) * 5000;
      const sl = document.getElementById(`pg-${field}-slider`);
      if (sl) sl.max = playground.limits[maxKey];
      const maxLbl = document.getElementById(`pg-${field}-max-lbl`);
      if (maxLbl) maxLbl.textContent = '₹' + playground.limits[maxKey].toLocaleString('en-IN');
    }

    playground[field] = num;

    // Sync numeric input and slider
    const sl = document.getElementById(`pg-${field}-slider`);
    const inEl = document.getElementById(`pg-${field}-input`);
    const valEl = document.getElementById(`pg-${field}-val`);

    if (sl && isFromInput) sl.value = num;
    if (inEl && !isFromInput) inEl.value = num;
    if (valEl) valEl.textContent = '₹' + num.toLocaleString('en-IN');

    updatePlaygroundMetricsOnly();
  }

  function updatePlaygroundMetricsOnly() {
    const container = document.getElementById('playground-metrics-container');
    if (container) {
      container.innerHTML = renderPlaygroundMetrics();
    }
  }

  function renderPlaygroundMetrics() {
    const model = (typeof SaathiEngine !== 'undefined' && SaathiEngine.calculateResilienceModel)
      ? SaathiEngine.calculateResilienceModel({
          emergencyAmount: playground.emergency,
          availableSavings: playground.savings,
          protectedReserve: playground.reserve,
          customDeficitThreshold: playground.limits.customThreshold
        })
      : {
          emergencyAmount: playground.emergency,
          emergency: playground.emergency,
          availableSavings: playground.savings,
          savings: playground.savings,
          protectedReserve: playground.reserve,
          reserve: playground.reserve,
          safeCashContribution: Math.min(playground.emergency, Math.max(0, playground.savings - playground.reserve)),
          fundingGap: Math.max(0, playground.emergency - Math.min(playground.emergency, Math.max(0, playground.savings - playground.reserve))),
          fundingGapRatio: playground.emergency > 0 ? (Math.max(0, playground.emergency - Math.min(playground.emergency, Math.max(0, playground.savings - playground.reserve))) / playground.emergency) : 0,
          shockMultiplier: playground.savings > 0 ? (playground.emergency / playground.savings) : 1,
          isReservePreserved: playground.savings >= playground.reserve,
          postEmergencyReserveDeficit: Math.max(0, playground.reserve - Math.max(0, playground.savings - Math.min(playground.emergency, Math.max(0, playground.savings - playground.reserve)))),
          resilienceScore: 50,
          riskFactor: 5.0,
          riskTier: 'MODERATE',
          riskLabel: 'Moderate Risk',
          riskColor: '#f59e0b',
          riskBadgeClass: 'badge-warning',
          riskSeverityDescription: 'Calculated using fallback model.',
          riskDrivers: []
        };

    // Calculate pointer position along risk spectrum (0% to 100%)
    const spectrumPercent = Math.min(100, Math.max(0, Math.round(((model.riskFactor - 1.0) / 9.0) * 100)));
    const effectiveReserveAmount = model.protectedReserve !== undefined ? model.protectedReserve : (model.reserve || 0);

    return `
      <!-- 3 Primary Metrics Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.85rem; margin-top: 1.15rem;">
        
        <!-- Safe Cash Contribution Card -->
        <div style="background: #F0FDF4; border: 1.5px solid #BBF7D0; padding: 0.95rem 1.1rem; border-radius: 16px; position: relative;">
          <div style="font-size: 0.74rem; color: #065F46; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em;">Safe Cash Contribution</div>
          <div style="font-size: 1.55rem; font-weight: 800; color: #047857; margin-top: 0.2rem;">₹${(model.safeCashContribution || 0).toLocaleString('en-IN')}</div>
          <div style="font-size: 0.76rem; color: #1E293B; margin-top: 0.25rem; display: flex; align-items: center; gap: 0.35rem; font-weight: 600;">
            <span>🛡️</span>
            ${model.isReservePreserved 
              ? `Buffer of ₹${effectiveReserveAmount.toLocaleString('en-IN')} untouched (100% intact)`
              : effectiveReserveAmount === 0 
              ? `No reserve buffer set` 
              : `<span style="color: #DC2626; font-weight: 700;">Deficit: ₹${(model.postEmergencyReserveDeficit || 0).toLocaleString('en-IN')} buffer breach</span>`
            }
          </div>
        </div>

        <!-- Unfunded Shortfall Gap Card -->
        <div style="background: ${model.fundingGap > 0 ? '#FEF2F2' : '#F0FDF4'}; border: 1.5px solid ${model.fundingGap > 0 ? '#FECACA' : '#BBF7D0'}; padding: 0.95rem 1.1rem; border-radius: 16px;">
          <div style="font-size: 0.74rem; color: ${model.fundingGap > 0 ? '#991B1B' : '#065F46'}; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em;">Unfunded Shortfall Gap</div>
          <div style="font-size: 1.55rem; font-weight: 800; color: ${model.fundingGap > 0 ? '#DC2626' : '#047857'}; margin-top: 0.2rem;">
            ₹${model.fundingGap.toLocaleString('en-IN')}
          </div>
          <div style="font-size: 0.76rem; color: #1E293B; margin-top: 0.25rem; font-weight: 600;">
            ${model.fundingGap > 0 
              ? `${Math.round(model.fundingGapRatio * 100)}% unfunded • Requires debt-free alternative` 
              : '✓ 100% self-funded safely'}
          </div>
        </div>

        <!-- Resilience Health Score & Critical Deficit Marker Card -->
        <div style="background: #FFFBEB; border: 1.5px solid #FDE68A; padding: 0.95rem 1.1rem; border-radius: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 0.74rem; color: #92400E; text-transform: uppercase; font-weight: 800; letter-spacing: 0.05em;">Resilience Score</div>
            <span class="badge ${model.riskBadgeClass}" style="font-size: 0.68rem; padding: 0.15rem 0.5rem; font-weight: 800; letter-spacing: 0.02em;">
              RF ${model.riskFactor} / 10
            </span>
          </div>
          <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.2rem;">
            <div style="font-size: 1.55rem; font-weight: 800; color: ${model.riskColor || '#D97706'};">${model.resilienceScore}/100</div>
            <div style="font-size: 0.8rem; font-weight: 700; color: #92400E;">${model.riskLabel}</div>
          </div>
          <div style="font-size: 0.76rem; color: #1E293B; margin-top: 0.25rem; font-weight: 600;">
            ${model.riskTier === 'CRITICAL' ? '⚠️ Critical Deficit Hazard' : model.riskTier === 'ELEVATED' ? 'High debt reliance' : model.riskTier === 'MODERATE' ? 'Moderate shortfall' : 'Healthy liquidity cushion'}
          </div>
        </div>
      </div>

      <!-- Critical Deficit Marker & Risk Spectrum Indicator Bar -->
      <div style="background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 16px; padding: 1rem 1.15rem; margin-top: 0.85rem;">
        
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.45rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="font-weight: 800; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; color: #0F172A;">
              Critical Deficit Risk Spectrum:
            </span>
            <span class="badge ${model.riskBadgeClass}" style="font-size: 0.72rem; font-weight: 700;">
              ${model.riskLabel} (Factor: ${model.riskFactor}/10.0)
            </span>
          </div>
          <div style="font-size: 0.76rem; color: #1E293B; font-weight: 700;">
            Shock Severity: <strong>${model.shockMultiplier}x</strong> Liquid Wealth
          </div>
        </div>

        <!-- Visual Risk Spectrum Bar with Pin Marker -->
        <div style="position: relative; margin: 0.75rem 0 1.25rem 0;">
          <div style="height: 10px; border-radius: 999px; background: linear-gradient(90deg, #10b981 0%, #06b6d4 30%, #f59e0b 65%, #ef4444 100%); width: 100%;"></div>
          
          <!-- Moving Indicator Pin -->
          <div style="position: absolute; left: ${spectrumPercent}%; top: -6px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; pointer-events: none; transition: left 0.3s ease;">
            <div style="width: 14px; height: 14px; background: #ffffff; border: 2.5px solid ${model.riskColor}; border-radius: 50%; box-shadow: 0 0 8px rgba(0,0,0,0.3);"></div>
            <div style="font-size: 0.65rem; font-weight: 800; color: #ffffff; background: ${model.riskColor}; padding: 0.1rem 0.4rem; border-radius: 4px; margin-top: 2px; white-space: nowrap;">
              RF ${model.riskFactor}
            </div>
          </div>
        </div>

        <!-- Scale Labels -->
        <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: #475569; font-weight: 600; margin-top: -0.5rem; margin-bottom: 0.65rem;">
          <span>🟢 Low Risk (1.0 - 2.8)</span>
          <span>🔵 Moderate (2.9 - 4.9)</span>
          <span>🟠 Elevated Deficit (5.0 - 7.4)</span>
          <span>🔴 Critical Deficit (7.5 - 10.0)</span>
        </div>

        <!-- Risk Factor Drivers Breakdown Pills -->
        <div style="display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: center;">
          <span style="font-size: 0.72rem; color: #334155; font-weight: 700;">Key Risk Drivers:</span>
          ${model.riskDrivers.map(d => `
            <span style="background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 999px; padding: 0.15rem 0.55rem; font-size: 0.72rem; color: #0F172A; font-weight: 600;">
              ${escapeHtml(d)}
            </span>
          `).join('')}
        </div>

        <div style="font-size: 0.78rem; color: #1E293B; margin-top: 0.55rem; line-height: 1.45; border-top: 1px solid #E2E8F0; padding-top: 0.55rem;">
          <strong style="color: ${model.riskColor}; font-weight: 700;">Diagnostic Finding:</strong> ${model.riskSeverityDescription}
        </div>
      </div>

      <!-- Recommendation and Load Action Bar -->
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-top: 0.85rem; padding: 0.75rem 1rem; background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 14px;">
        <div style="font-size: 0.82rem; color: #064E3B; display: flex; align-items: center; gap: 0.45rem; font-weight: 600;">
          <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${model.riskColor};"></span>
          <strong style="color: #064E3B;">Recommended Path:</strong> 
          <span>
            ${model.fundingGap === 0 
              ? `Use safe savings (₹${model.safeCashContribution.toLocaleString('en-IN')}); zero borrowing required.` 
              : model.fundingGap <= 5000 
              ? `Request 14-day vendor extension + apply ₹${model.safeCashContribution.toLocaleString('en-IN')} safe cash.` 
              : model.isReservePreserved
              ? `Apply ₹${model.safeCashContribution.toLocaleString('en-IN')} safe cash + seek non-debt grant or micro-bridge for remaining ₹${model.fundingGap.toLocaleString('en-IN')}.`
              : `CRITICAL: Do not take high-APR instant loans. Seek community assistance / employer relief to bridge ₹${model.fundingGap.toLocaleString('en-IN')}.`
            }
          </span>
        </div>
        <button class="btn btn-mint btn-sm" onclick="SaathiDashboard.launchPlaygroundScenario()" style="font-weight: 800; border-radius: 9999px; padding: 0.45rem 1.05rem; font-size: 0.8rem; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35); color: #FFFFFF; background: linear-gradient(135deg, #10B981, #059669); border: none;">
          Load into Full Assessment →
        </button>
      </div>
    `;
  }

  function launchPlaygroundScenario() {
    const custom = {
      id: `play-${Date.now()}`,
      title: 'Interactive Playground Scenario',
      category: 'General Emergency',
      emergencyAmount: playground.emergency,
      deadlineDays: 3,
      availableSavings: playground.savings,
      protectedReserve: playground.reserve,
      expectedIncome: Math.round(playground.emergency * 1.2),
      incomeDay: 12,
      isIncomeUncertain: false,
      essentialExpenses: [
        { id: 'exp-1', label: 'Essential Food & Utilities', amount: Math.round(playground.savings * 0.4), dueDay: 6, category: 'Food' }
      ],
      existingDebts: []
    };

    const evalResult = SaathiEngine.evaluateDecisionOptions(custom);
    SaathiApp.setCurrentScenario(custom, evalResult);
    SaathiAssessment.setDraft(custom);
    SaathiApp.showToast('Playground parameters loaded into Decision Engine!', 'success');
    SaathiApp.navigate('results');
  }

  function renderDashboard(appState) {
    if (!appState && typeof SaathiApp !== 'undefined' && SaathiApp.getState) {
      appState = SaathiApp.getState();
    }
    appState = appState || {};
    const activeScenario = appState.currentScenario;
    const activeEval = appState.currentEvaluation;

    // Calculate proportions for visual gap breakdown bar if active
    let savingsPct = 0;
    let gapPct = 0;
    let usableSavings = 0;
    let fundingGap = 0;
    let protectedReserve = 0;

    if (activeScenario && activeEval) {
      usableSavings = (activeEval.gapAnalysis && activeEval.gapAnalysis.usableSavings) || 0;
      fundingGap = (activeEval.gapAnalysis && activeEval.gapAnalysis.fundingGap) || 0;
      protectedReserve = activeEval.protectedReserve || 0;
      const total = activeScenario.emergencyAmount || 1;
      savingsPct = Math.min(100, Math.round((usableSavings / total) * 100));
      gapPct = Math.max(0, 100 - savingsPct);
    }

    return `
      <!-- Fluid Ambient Hero Section with 2-Column Fintech Grid -->
      <section class="dashboard-hero">
        <div class="dashboard-hero-card">
          <div class="dashboard-hero-grid">
            
            <!-- Left Column: Mission, Pitch & CTAs -->
            <div class="hero-copy-column">
              <!-- Live Badge Tag -->
              <div class="hero-badge-tag">
                <span style="display:inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10B981; box-shadow: 0 0 8px #10B981;"></span>
                National Ideathon 2026 Edition • Explainable Emergency FinTech
              </div>

              <!-- Main Heading with Balance -->
              <h1>
                Make a money decision you can live with.
              </h1>
              
              <p>
                Unexpected emergencies force decisions in minutes. BridgeFund models your true <strong>financial digital twin</strong>, explores debt-free alternatives first, and prevents today's emergency from triggering tomorrow's debt crisis.
              </p>

              <!-- Action Pills -->
              <div class="hero-actions-row">
                <button class="btn btn-mint btn-lg" onclick="SaathiApp.navigate('assessment')" style="font-weight: 800; border-radius: var(--radius-full); padding: 0.85rem 1.75rem; box-shadow: 0 8px 24px rgba(16, 185, 129, 0.35);">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
                  Start Emergency Assessment
                </button>

                <button class="btn btn-secondary" onclick="SaathiVoice.openModal()" style="background: #FFFFFF; border: 1.5px solid #10B981; color: #065F46; border-radius: var(--radius-full); padding: 0.85rem 1.4rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                  <span style="font-size: 1.15rem;">🎙️</span> Speak Scenario (Voice AI)
                </button>

                <button class="btn btn-secondary" onclick="SaathiApp.navigate('simulator')" style="background: #FFFFFF; border: 1.5px solid #CBD5E1; color: #0F172A; border-radius: var(--radius-full); padding: 0.85rem 1.4rem; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                  Launch Digital Twin
                </button>

                <button class="btn btn-secondary" onclick="SaathiApp.navigate('chat')" style="background: #FFFFFF; border: 1.5px solid #A7F3D0; color: #047857; border-radius: var(--radius-full); padding: 0.85rem 1.3rem; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                  <span>✨</span> Saathi AI Copilot
                </button>
              </div>
            </div>

            <!-- Right Column: Quick Resilience Estimator Card -->
            <div class="hero-estimator-card">
              
              <!-- Header Bar with Limits Config Toggle -->
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 1.15rem; padding-bottom: 0.85rem; border-bottom: 1px solid #E2E8F0;">
                <div>
                  <div class="estimator-header-title">
                    <span>⚡</span> Quick Resilience Estimator
                  </div>
                  <div class="estimator-header-subtitle" style="margin-top: 0.2rem;">
                    Drag sliders • for precise analysis, use Assessment →
                  </div>
                </div>

                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  <button class="btn btn-sm" onclick="SaathiDashboard.toggleCustomLimits()" style="background: #F1F5F9; color: #0F172A; border: 1.5px solid #CBD5E1; border-radius: 999px; padding: 0.3rem 0.75rem; font-size: 0.74rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
                    <span>⚙️</span> Limits & Presets
                  </button>
                </div>
              </div>

              <!-- Collapsible Custom Limits Configuration Panel -->
              <div id="playground-custom-limits-panel" style="display: ${playground.showCustomLimits ? 'block' : 'none'}; background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 14px; padding: 1.1rem; margin-bottom: 1.25rem;">
                <div style="font-size: 0.78rem; font-weight: 700; color: #065F46; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
                  <span>⚙️ User-Defined Bounds & Thresholds</span>
                  <span style="font-size: 0.7rem; color: #64748B;">Expand limits to test any crisis</span>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.75rem; margin-bottom: 0.85rem;">
                  <div>
                    <label style="display: block; font-size: 0.72rem; color: #334155; font-weight: 600; margin-bottom: 0.25rem;">Max Emergency (₹):</label>
                    <input type="number" step="5000" min="5000" value="${playground.limits.maxEmergency}" 
                           style="width: 100%; background: #FFFFFF; border: 1.5px solid #CBD5E1; color: #0F172A; padding: 0.35rem 0.6rem; border-radius: 8px; font-size: 0.82rem; font-weight: 700;"
                           onchange="SaathiDashboard.setPlaygroundLimit('maxEmergency', this.value)">
                  </div>

                  <div>
                    <label style="display: block; font-size: 0.72rem; color: #334155; font-weight: 600; margin-bottom: 0.25rem;">Max Savings (₹):</label>
                    <input type="number" step="5000" min="5000" value="${playground.limits.maxSavings}" 
                           style="width: 100%; background: #FFFFFF; border: 1.5px solid #CBD5E1; color: #0F172A; padding: 0.35rem 0.6rem; border-radius: 8px; font-size: 0.82rem; font-weight: 700;"
                           onchange="SaathiDashboard.setPlaygroundLimit('maxSavings', this.value)">
                  </div>

                  <div>
                    <label style="display: block; font-size: 0.72rem; color: #334155; font-weight: 600; margin-bottom: 0.25rem;">Max Reserve (₹):</label>
                    <input type="number" step="2500" min="2500" value="${playground.limits.maxReserve}" 
                           style="width: 100%; background: #FFFFFF; border: 1.5px solid #CBD5E1; color: #0F172A; padding: 0.35rem 0.6rem; border-radius: 8px; font-size: 0.82rem; font-weight: 700;"
                           onchange="SaathiDashboard.setPlaygroundLimit('maxReserve', this.value)">
                  </div>

                  <div>
                    <label style="display: block; font-size: 0.72rem; color: #334155; font-weight: 600; margin-bottom: 0.25rem;">Deficit Threshold (₹):</label>
                    <input type="number" step="1000" value="${playground.limits.customThreshold}" 
                           style="width: 100%; background: #FFFFFF; border: 1.5px solid #CBD5E1; color: #0F172A; padding: 0.35rem 0.6rem; border-radius: 8px; font-size: 0.82rem; font-weight: 700;"
                           onchange="SaathiDashboard.setPlaygroundLimit('customThreshold', this.value)">
                  </div>
                </div>

                <!-- Quick Preset Capsules -->
                <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; border-top: 1px solid #E2E8F0; padding-top: 0.65rem;">
                  <span style="font-size: 0.72rem; color: #334155; font-weight: 700;">Quick Presets:</span>
                  <button class="btn btn-sm" onclick="SaathiDashboard.applyPlaygroundPreset(10000, 4000, 1500, 40000, 30000, 15000)" style="background: #FFFFFF; border: 1px solid #CBD5E1; color: #0F172A; font-size: 0.72rem; padding: 0.25rem 0.65rem; border-radius: 999px; font-weight: 600;">
                    Standard Household (₹10k / ₹4k / ₹1.5k)
                  </button>
                  <button class="btn btn-sm" onclick="SaathiDashboard.applyPlaygroundPreset(25000, 7000, 2500, 60000, 40000, 20000)" style="background: #FFFFFF; border: 1px solid #CBD5E1; color: #0F172A; font-size: 0.72rem; padding: 0.25rem 0.65rem; border-radius: 999px; font-weight: 600;">
                    Gig Shock (₹25k / ₹7k / ₹2.5k)
                  </button>
                  <button class="btn btn-sm" onclick="SaathiDashboard.applyPlaygroundPreset(75000, 20000, 10000, 150000, 80000, 40000)" style="background: #FFFFFF; border: 1px solid #CBD5E1; color: #0F172A; font-size: 0.72rem; padding: 0.25rem 0.65rem; border-radius: 999px; font-weight: 600;">
                    Major Medical (₹75k / ₹20k / ₹10k)
                  </button>
                  <button class="btn btn-sm" onclick="SaathiDashboard.applyPlaygroundPreset(15000, 0, 0, 40000, 20000, 10000)" style="background: #FEF2F2; border: 1px solid #FECACA; color: #DC2626; font-size: 0.72rem; padding: 0.25rem 0.65rem; border-radius: 999px; font-weight: 700;">
                    Zero Savings Stress Test
                  </button>
                </div>
              </div>

              <!-- Sliders & Direct Inputs Column -->
              <div style="display: flex; flex-direction: column; gap: 0.85rem;">
                
                <!-- Emergency Expense Slider Box -->
                <div class="slider-box-card">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                    <span class="slider-label">Emergency Expense:</span>
                    <strong id="pg-emergency-val" style="color: #DC2626; font-size: 1.05rem; font-weight: 800;">₹${playground.emergency.toLocaleString('en-IN')}</strong>
                  </div>

                  <div style="display: flex; align-items: center; gap: 0.45rem; margin-bottom: 0.45rem;">
                    <span style="color: #DC2626; font-weight: 800; font-size: 0.9rem;">₹</span>
                    <input type="number" id="pg-emergency-input" min="0" max="${playground.limits.maxEmergency}" step="500" value="${playground.emergency}" 
                           class="slider-num-input"
                           oninput="SaathiDashboard.updatePlayground('emergency', this.value, true)">
                  </div>

                  <input type="range" id="pg-emergency-slider" min="0" max="${playground.limits.maxEmergency}" step="500" value="${playground.emergency}" 
                         style="width: 100%; accent-color: #EF4444; cursor: pointer; height: 6px;"
                         oninput="SaathiDashboard.updatePlayground('emergency', this.value, false)">
                  
                  <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 0.2rem;">
                    <span>₹0</span>
                    <span id="pg-emergency-max-lbl">₹${playground.limits.maxEmergency.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <!-- Available Savings Slider Box -->
                <div class="slider-box-card">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                    <span class="slider-label">Available Savings:</span>
                    <strong id="pg-savings-val" style="color: #047857; font-size: 1.05rem; font-weight: 800;">₹${playground.savings.toLocaleString('en-IN')}</strong>
                  </div>

                  <div style="display: flex; align-items: center; gap: 0.45rem; margin-bottom: 0.45rem;">
                    <span style="color: #047857; font-weight: 800; font-size: 0.9rem;">₹</span>
                    <input type="number" id="pg-savings-input" min="0" max="${playground.limits.maxSavings}" step="500" value="${playground.savings}" 
                           class="slider-num-input"
                           oninput="SaathiDashboard.updatePlayground('savings', this.value, true)">
                  </div>

                  <input type="range" id="pg-savings-slider" min="0" max="${playground.limits.maxSavings}" step="500" value="${playground.savings}" 
                         style="width: 100%; accent-color: #10B981; cursor: pointer; height: 6px;"
                         oninput="SaathiDashboard.updatePlayground('savings', this.value, false)">
                  
                  <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 0.2rem;">
                    <span>₹0</span>
                    <span id="pg-savings-max-lbl">₹${playground.limits.maxSavings.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <!-- Protected Reserve Slider Box -->
                <div class="slider-box-card">
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                    <span class="slider-label">Protected Reserve:</span>
                    <strong id="pg-reserve-val" style="color: #1D4ED8; font-size: 1.05rem; font-weight: 800;">₹${playground.reserve.toLocaleString('en-IN')}</strong>
                  </div>

                  <div style="display: flex; align-items: center; gap: 0.45rem; margin-bottom: 0.45rem;">
                    <span style="color: #1D4ED8; font-weight: 800; font-size: 0.9rem;">₹</span>
                    <input type="number" id="pg-reserve-input" min="0" max="${playground.limits.maxReserve}" step="250" value="${playground.reserve}" 
                           class="slider-num-input"
                           oninput="SaathiDashboard.updatePlayground('reserve', this.value, true)">
                  </div>

                  <input type="range" id="pg-reserve-slider" min="0" max="${playground.limits.maxReserve}" step="250" value="${playground.reserve}" 
                         style="width: 100%; accent-color: #3B82F6; cursor: pointer; height: 6px;"
                         oninput="SaathiDashboard.updatePlayground('reserve', this.value, false)">
                  
                  <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: #475569; font-weight: 600; margin-top: 0.2rem;">
                    <span>₹0 (Unprotected)</span>
                    <span id="pg-reserve-max-lbl">₹${playground.limits.maxReserve.toLocaleString('en-IN')}</span>
                  </div>
                </div>

              </div>

              <!-- Real-time metrics output container -->
              <div id="playground-metrics-container">
                ${renderPlaygroundMetrics()}
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- Active Scenario Command Snapshot (if one exists) -->
      ${activeScenario && activeEval ? `
        <section style="margin-bottom: 2.25rem;">
          <div style="background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(16px); border: 2px solid rgba(16, 185, 129, 0.35); border-radius: 24px; padding: 1.75rem 2rem; box-shadow: 0 12px 32px -4px rgba(16, 185, 129, 0.12);">
            
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-subtle);">
              <div>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
                  <span class="badge badge-verified" style="font-size: 0.72rem; padding: 0.2rem 0.6rem;">● ACTIVE EMERGENCY ASSESSMENT</span>
                  <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">Category: ${escapeHtml(activeScenario.category)}</span>
                </div>
                <h3 style="font-size: 1.35rem; font-weight: 800; color: var(--primary-900); letter-spacing: -0.01em;">
                  ${escapeHtml(activeScenario.title)}
                </h3>
              </div>

              <div style="display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap;">
                <button class="btn btn-secondary btn-sm" onclick="SaathiApp.navigate('simulator')" style="border-radius: var(--radius-full);">
                  View Cashflow Twin →
                </button>
                <button class="btn btn-primary btn-sm" onclick="SaathiApp.navigate('results')" style="border-radius: var(--radius-full); font-weight: 700;">
                  Decision Plan (Rank #1)
                </button>
                <button class="btn btn-mint btn-sm" onclick="SaathiApp.navigate('chat')" style="border-radius: var(--radius-full);" title="Ask Gemini AI about this plan">
                  ✨ Consult AI
                </button>
              </div>
            </div>

            <!-- Visual Funding Gap Bar -->
            <div style="margin-bottom: 1.5rem; background: #f8fafc; border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); padding: 1.1rem 1.25rem;">
              <div style="display: flex; justify-content: space-between; font-size: 0.82rem; font-weight: 700; margin-bottom: 0.6rem;">
                <span style="color: var(--text-main);">Emergency Breakdown: ₹${Number(activeScenario.emergencyAmount).toLocaleString('en-IN')} Due in ${activeScenario.deadlineDays} Day(s)</span>
                <span style="color: ${fundingGap > 0 ? '#dc2626' : 'var(--primary-700)'};">
                  ${fundingGap > 0 ? `Unfunded Gap: ₹${fundingGap.toLocaleString('en-IN')}` : '✓ Fully Covered Safely'}
                </span>
              </div>

              <!-- Segmented Progress Bar -->
              <div style="height: 12px; border-radius: var(--radius-full); overflow: hidden; background: #e2e8f0; display: flex;">
                <div style="width: ${savingsPct}%; background: linear-gradient(90deg, #10b981, #059669); transition: width 0.5s ease;" title="Safe Usable Savings: ₹${usableSavings.toLocaleString('en-IN')}"></div>
                <div style="width: ${gapPct}%; background: linear-gradient(90deg, #f59e0b, #ef4444); transition: width 0.5s ease;" title="Funding Gap: ₹${fundingGap.toLocaleString('en-IN')}"></div>
              </div>

              <div style="display: flex; justify-content: space-between; margin-top: 0.5rem; font-size: 0.74rem; color: var(--text-light);">
                <span>🟢 Safe Usable Savings: ₹${usableSavings.toLocaleString('en-IN')} (${savingsPct}%)</span>
                <span>🔒 Protected Cushion: ₹${protectedReserve.toLocaleString('en-IN')} (Locked)</span>
                <span>🔴 Needs Bridge/Alternative: ₹${fundingGap.toLocaleString('en-IN')} (${gapPct}%)</span>
              </div>
            </div>

            <!-- Stat Grid -->
            <div class="stat-grid" style="margin-bottom: 0;">
              <div class="stat-tile">
                <div class="stat-title">Emergency Demand</div>
                <div class="stat-value" style="color: #dc2626;">₹${Number((activeEval && activeEval.emergencyAmount) || (activeScenario && activeScenario.emergencyAmount) || 0).toLocaleString('en-IN')}</div>
                <div class="stat-subtext">Must settle by Day ${activeScenario ? activeScenario.deadlineDays : 7}</div>
              </div>
              <div class="stat-tile">
                <div class="stat-title">Protected Reserve</div>
                <div class="stat-value" style="color: var(--primary-700);">₹${Number((activeEval && activeEval.protectedReserve) || 0).toLocaleString('en-IN')}</div>
                <div class="stat-subtext">Zero-touch emergency buffer</div>
              </div>
              <div class="stat-tile ${fundingGap > 0 ? 'warning' : ''}">
                <div class="stat-title">Remaining Gap</div>
                <div class="stat-value">₹${Number(fundingGap || 0).toLocaleString('en-IN')}</div>
                <div class="stat-subtext">${fundingGap === 0 ? '100% self-funded' : 'Requires non-debt bridge'}</div>
              </div>
              <div class="stat-tile ${activeEval && activeEval.recommendedOption && activeEval.recommendedOption.hasNegativeBalance ? 'danger' : ''}">
                <div class="stat-title">Recommended Strategy</div>
                <div class="stat-value" style="font-size: 1.15rem; line-height: 1.3; font-weight: 800; color: var(--primary-800);">
                  ${activeEval && activeEval.recommendedOption ? activeEval.recommendedOption.title : 'Evaluating...'}
                </div>
                <div class="stat-subtext">Deterministic Rank #1 Path</div>
              </div>
            </div>

          </div>
        </section>
      ` : ''}

      <!-- Judges & Evaluators Live Presets (Interactive Cards) -->
      <section style="margin-bottom: 2.5rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <span class="badge badge-confirm" style="font-weight: 700;">EVALUATOR SHOWCASE</span>
              <h2 style="font-size: 1.25rem; font-weight: 800; color: var(--text-main); letter-spacing: -0.01em;">
                Hackathon Live Simulation Presets
              </h2>
            </div>
            <p style="font-size: 0.84rem; color: var(--text-muted); margin-top: 0.2rem;">
              Instant 1-click test cases modeling realistic student & freelancer emergencies with immediate simulation.
            </p>
          </div>
          <span style="font-size: 0.78rem; color: var(--text-light);">Click any preset to simulate</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.25rem;">
          
          <!-- Scenario A -->
          <div class="card" style="cursor: pointer; border-radius: 22px; padding: 1.5rem; transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1); background: #ffffff; border: 1.5px solid rgba(226, 232, 240, 0.85); box-shadow: var(--shadow-card);" onclick="SaathiApp.loadDemoScenario('demo-a')">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <div style="width: 34px; height: 34px; border-radius: 10px; background: #ecfdf5; color: #047857; display: flex; align-items: center; justify-content: center; font-size: 1.1rem;">
                  🩺
                </div>
                <span class="badge badge-verified" style="font-weight: 700;">Preset A</span>
              </div>
              <span style="font-size: 0.88rem; font-weight: 800; color: #dc2626; background: #fef2f2; padding: 0.25rem 0.65rem; border-radius: var(--radius-full);">₹8,000 Need</span>
            </div>

            <h3 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 0.4rem; color: var(--text-main);">
              Medical Root Canal Triage
            </h3>
            <p style="font-size: 0.83rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 1rem;">
              Hospital diagnostic bill due in 48h. ₹3,000 liquid savings (₹1,000 reserve cushion), college exam fee ₹4,000 due day 7, salary ₹7,000 on day 10.
            </p>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.85rem; border-top: 1px solid var(--border-subtle); font-size: 0.8rem; font-weight: 700; color: var(--primary-700);">
              <span>Simulate Scenario A →</span>
              <span style="color: var(--text-light); font-weight: 500;">48h Deadline</span>
            </div>
          </div>

          <!-- Scenario B -->
          <div class="card" style="cursor: pointer; border-radius: 22px; padding: 1.5rem; transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1); background: #ffffff; border: 1.5px solid rgba(226, 232, 240, 0.85); box-shadow: var(--shadow-card);" onclick="SaathiApp.loadDemoScenario('demo-b')">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <div style="width: 34px; height: 34px; border-radius: 10px; background: #eff6ff; color: #1d4ed8; display: flex; align-items: center; justify-content: center; font-size: 1.1rem;">
                  🎓
                </div>
                <span class="badge badge-confirm" style="font-weight: 700;">Preset B</span>
              </div>
              <span style="font-size: 0.88rem; font-weight: 800; color: #dc2626; background: #fef2f2; padding: 0.25rem 0.65rem; border-radius: var(--radius-full);">₹12,000 Need</span>
            </div>

            <h3 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 0.4rem; color: var(--text-main);">
              College Semester Fee Deadline
            </h3>
            <p style="font-size: 0.83rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 1rem;">
              Tuition cutoff in 3 days. ₹4,500 savings (₹1,500 reserve), hostel room rent ₹6,000 due day 5, internship stipend ₹10,000 due day 14.
            </p>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.85rem; border-top: 1px solid var(--border-subtle); font-size: 0.8rem; font-weight: 700; color: var(--primary-700);">
              <span>Simulate Scenario B →</span>
              <span style="color: var(--text-light); font-weight: 500;">3 Days Deadline</span>
            </div>
          </div>

          <!-- Scenario C -->
          <div class="card" style="cursor: pointer; border-radius: 22px; padding: 1.5rem; transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1); background: #ffffff; border: 1.5px solid rgba(226, 232, 240, 0.85); box-shadow: var(--shadow-card);" onclick="SaathiApp.loadDemoScenario('demo-c')">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <div style="width: 34px; height: 34px; border-radius: 10px; background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; font-size: 1.1rem;">
                  🔧
                </div>
                <span class="badge badge-risk" style="font-weight: 700;">Preset C</span>
              </div>
              <span style="font-size: 0.88rem; font-weight: 800; color: #dc2626; background: #fef2f2; padding: 0.25rem 0.65rem; border-radius: var(--radius-full);">₹6,500 Need</span>
            </div>

            <h3 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 0.4rem; color: var(--text-main);">
              Delayed Paycheck & Delivery Bike Repair
            </h3>
            <p style="font-size: 0.83rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 1rem;">
              Essential livelihood vehicle repair. Existing phone EMI ₹1,500, room rent ₹4,500. Expected paycheck delayed by 15 days!
            </p>

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.85rem; border-top: 1px solid var(--border-subtle); font-size: 0.8rem; font-weight: 700; color: #dc2626;">
              <span>Simulate Scenario C →</span>
              <span style="color: #dc2626; font-weight: 700;">⚠️ Deficit Risk</span>
            </div>
          </div>

        </div>
      </section>

      <!-- The Three Architectural Pillars (Bento Grid) -->
      <section style="margin-bottom: 2.75rem;">
        <div style="margin-bottom: 1.25rem;">
          <h2 style="font-size: 1.35rem; font-weight: 800; color: var(--text-main); letter-spacing: -0.015em;">
            The Three Architectural Innovations of BridgeFund
          </h2>
          <p style="font-size: 0.86rem; color: var(--text-muted); margin-top: 0.25rem;">
            A holistic, deterministic financial intelligence system designed to solve emergencies without creating debt traps.
          </p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem;">
          
          <!-- Pillar 1 -->
          <div class="card" style="border-radius: 24px; padding: 1.85rem; background: linear-gradient(180deg, #ffffff 0%, #f7fdfa 100%); border: 1.5px solid rgba(16, 185, 129, 0.25); box-shadow: var(--shadow-card);">
            <div style="width: 50px; height: 50px; border-radius: 16px; background: #ecfdf5; color: var(--primary-700); display: flex; align-items: center; justify-content: center; margin-bottom: 1.25rem; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;">
              <span class="badge badge-verified" style="font-size: 0.68rem;">PILLAR 1</span>
              <h3 style="font-size: 1.15rem; font-weight: 800; color: var(--primary-900);">Alternative-First Solver</h3>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 1.25rem;">
              Identifies feasible zero-debt avenues before recommending borrowing: payment extensions, employer advances, verified relief grants, and hospital hardship waivers.
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
              <span class="badge badge-demo">Verified Resources</span>
              <span class="badge badge-demo">Hardship Templates</span>
              <span class="badge badge-demo">0% Borrowing Cost</span>
            </div>
          </div>

          <!-- Pillar 2 -->
          <div class="card" style="border-radius: 24px; padding: 1.85rem; background: linear-gradient(180deg, #ffffff 0%, #f6f9fe 100%); border: 1.5px solid rgba(59, 130, 246, 0.25); box-shadow: var(--shadow-card);">
            <div style="width: 50px; height: 50px; border-radius: 16px; background: #eff6ff; color: #2563eb; display: flex; align-items: center; justify-content: center; margin-bottom: 1.25rem; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15);">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
            </div>
            <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;">
              <span class="badge badge-confirm" style="font-size: 0.68rem;">PILLAR 2</span>
              <h3 style="font-size: 1.15rem; font-weight: 800; color: #1e3a8a;">Financial Digital Twin</h3>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 1.25rem;">
              Deterministic 7, 30, and 90-day cash flow simulation that models exact daily balances, tracks upcoming rent & EMIs, and flags the exact days when cash balance could drop below zero.
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
              <span class="badge badge-demo">7, 30, 90-Day Forecast</span>
              <span class="badge badge-demo">Cashflow Timeline</span>
              <span class="badge badge-demo">Deficit Detection</span>
            </div>
          </div>

          <!-- Pillar 3 -->
          <div class="card" style="border-radius: 24px; padding: 1.85rem; background: linear-gradient(180deg, #ffffff 0%, #fffdf7 100%); border: 1.5px solid rgba(245, 158, 11, 0.25); box-shadow: var(--shadow-card);">
            <div style="width: 50px; height: 50px; border-radius: 16px; background: #fffbeb; color: #d97706; display: flex; align-items: center; justify-content: center; margin-bottom: 1.25rem; box-shadow: 0 4px 12px rgba(217, 119, 6, 0.15);">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
            </div>
            <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;">
              <span class="badge badge-pending" style="font-size: 0.68rem;">PILLAR 3</span>
              <h3 style="font-size: 1.15rem; font-weight: 800; color: #92400e;">Explainable Decision Engine</h3>
            </div>
            <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 1.25rem;">
              Ranks strategies through 6 transparent mathematical criteria. Never ranks loans first just because they disburse cash, and warns if draining savings invites insolvency.
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
              <span class="badge badge-demo">Transparent 6 Factors</span>
              <span class="badge badge-demo">APR & Upfront Deductions</span>
              <span class="badge badge-demo">Safe Buffer Rules</span>
            </div>
          </div>

        </div>
      </section>

      <!-- Quick Navigation Bento Row -->
      <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
        
        <div class="card" style="display: flex; align-items: center; gap: 1.15rem; cursor: pointer; border-radius: 20px; padding: 1.25rem; transition: all 0.2s ease;" onclick="SaathiApp.navigate('directory')">
          <div style="width: 50px; height: 50px; border-radius: 14px; background: #ecfdf5; display: flex; align-items: center; justify-content: center; color: var(--primary-800); flex-shrink: 0;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10M6 10h10"/></svg>
          </div>
          <div>
            <h4 style="font-size: 0.98rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.2rem;">Assistance Directory</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">Verified relief grants, hardship waivers & legal extension templates</p>
          </div>
        </div>

        <div class="card" style="display: flex; align-items: center; gap: 1.15rem; cursor: pointer; border-radius: 20px; padding: 1.25rem; transition: all 0.2s ease;" onclick="SaathiApp.navigate('chat')">
          <div style="width: 50px; height: 50px; border-radius: 14px; background: linear-gradient(135deg, var(--primary-100), #d1fae5); display: flex; align-items: center; justify-content: center; color: var(--primary-800); flex-shrink: 0; font-size: 1.25rem;">
            ✨
          </div>
          <div>
            <h4 style="font-size: 0.98rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.2rem;">Saathi AI Copilot</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">1-on-1 personalized advisory with Gemini 2.5 Flash & Pro</p>
          </div>
        </div>

        <div class="card" style="display: flex; align-items: center; gap: 1.15rem; cursor: pointer; border-radius: 20px; padding: 1.25rem; transition: all 0.2s ease;" onclick="SaathiApp.navigate('scenarios')">
          <div style="width: 50px; height: 50px; border-radius: 14px; background: #eff6ff; display: flex; align-items: center; justify-content: center; color: #2563eb; flex-shrink: 0;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          </div>
          <div>
            <h4 style="font-size: 0.98rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.2rem;">Saved Scenarios</h4>
            <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">Side-by-side comparison & printable scenario reports</p>
          </div>
        </div>

      </section>
    `;
  }

  const SaathiDashboard = {
    render: renderDashboard,
    updatePlayground,
    toggleCustomLimits,
    setPlaygroundLimit,
    applyPlaygroundPreset,
    launchPlaygroundScenario
  };

  root.SaathiDashboard = SaathiDashboard;
  if (typeof window !== 'undefined') window.SaathiDashboard = SaathiDashboard;
  if (typeof globalThis !== 'undefined') globalThis.SaathiDashboard = SaathiDashboard;
  if (typeof module !== 'undefined' && module.exports) module.exports = SaathiDashboard;
})(typeof window !== 'undefined' ? window : globalThis);
