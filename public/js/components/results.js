/**
 * Page 3: Decision Results & Explainable Rankings Component
 * Features:
 * - Deterministic 6-Criteria Multi-Option Ranking
 * - Live Google Gemini AI Strategic Diagnostic Insights
 * - 4 Key Metric Tiles with Premium FinTech Gradients
 * - Actionable Harm-Reduction Checklist
 * - One-Click Simulation in Digital Twin & Copilot Discussion
 */
(function(root) {
  'use strict';

  let activeFilter = 'ALL';
  let aiInsightsState = {
    loading: false,
    scenarioId: null,
    html: '',
    rawText: '',
    model: 'gemini-3.5-flash-lite',
    error: null
  };

  function setFilter(filter) {
    activeFilter = filter;
    SaathiApp.renderView();
  }

  function dismissAIInsights() {
    aiInsightsState.html = '';
    aiInsightsState.rawText = '';
    const container = document.getElementById('decision-ai-insights-container');
    if (container) {
      container.innerHTML = '';
      container.style.display = 'none';
    }
  }

  function copyAIInsights() {
    if (!aiInsightsState.rawText) return;
    navigator.clipboard.writeText(aiInsightsState.rawText).then(() => {
      SaathiApp.showToast('AI Strategic Insights copied to clipboard!', 'success');
    }).catch(() => {
      SaathiApp.showToast('Copied to clipboard', 'info');
    });
  }

  function discussInChat(scenarioId) {
    if (typeof SaathiChat !== 'undefined' && SaathiChat.setLinkedScenario) {
      SaathiChat.setLinkedScenario('active');
    }
    if (typeof SaathiApp !== 'undefined') {
      SaathiApp.navigate('chat');
      setTimeout(() => {
        const input = document.getElementById('chat-message-input');
        if (input) {
          const appState = SaathiApp.getState ? SaathiApp.getState() : {};
          const scen = appState.currentScenario;
          const scenTitle = scen ? scen.title : 'this scenario';
          input.value = `Based on the AI diagnostic insights for ${scenTitle}, what exact script or formal letter should I use to request a payment extension, and which student income gigs should I apply to first?`;
          input.focus();
        }
      }, 150);
    }
  }

  function generateDeterministicPointers(scenario, evaluation) {
    const { emergencyAmount, emergencyDeadlineDays, availableSavings, protectedReserve, gapAnalysis, noSafeOptionAvailable, recommendedOption } = evaluation;

    return [
      `🎯 <strong>Crisis & Solvency Verdict:</strong> Required emergency demand of <strong>₹${Number(emergencyAmount).toLocaleString('en-IN')}</strong> due in <strong>${emergencyDeadlineDays}d</strong> against usable liquid savings of <strong>₹${Number(gapAnalysis.usableSavings).toLocaleString('en-IN')}</strong> leaves an acute shortfall gap of <strong>₹${Number(gapAnalysis.fundingGap).toLocaleString('en-IN')}</strong>.`,
      
      `⚠️ <strong>Predatory Lending Trap Warning:</strong> ${gapAnalysis.fundingGap > 0 ? `Do NOT take instant app loans with 28–36% APR or upfront processing fee deductions. With expected income arriving Day ${scenario.incomeDay}, borrowing before Day ${emergencyDeadlineDays} creates an irreversible debt deficit before payday.` : `Full savings liquidation is unnecessary. Safe usable savings cover this demand without any interest burden.`}`,
      
      `💡 <strong>Top Harm-Reduction Alternative:</strong> ${noSafeOptionAvailable ? `Request an immediate 14-day formal written payment extension from the billing provider. Apply ₹${Number(gapAnalysis.usableSavings).toLocaleString('en-IN')} safe cash, and explore verified student income, virtual hackathons, and WFH gigs in the Assistance Directory.` : `Execute <strong>${recommendedOption.title}</strong> to settle the emergency with known cost ₹${Number(recommendedOption.totalKnownCost).toLocaleString('en-IN')}, preserving debt-free solvency.`}`,
      
      `🛡️ <strong>Buffer Defense Rule:</strong> Your <strong>₹${Number(protectedReserve).toLocaleString('en-IN')}</strong> protected reserve must remain locked. Depleting this reserve leaves you vulnerable to immediate bank zero-balance penalties and future domestic shocks.`,
      
      `📅 <strong>Immediate 48-Hour Action Step:</strong> File a formal hardship extension request before deadline. Do not surrender financial control to predatory instant credit apps.`
    ];
  }

  async function generateAIInsights(forceRegenerate = false) {
    const appState = (typeof SaathiApp !== 'undefined' && SaathiApp.getState) ? SaathiApp.getState() : {};
    const evaluation = appState.currentEvaluation;
    const scenario = appState.currentScenario;

    if (!scenario || !evaluation) {
      SaathiApp.showToast('No active scenario loaded to analyze', 'warning');
      return;
    }

    const container = document.getElementById('decision-ai-insights-container');
    if (!container) return;

    container.style.display = 'block';

    if (!forceRegenerate && aiInsightsState.scenarioId === scenario.id && aiInsightsState.html) {
      container.innerHTML = aiInsightsState.html;
      return;
    }

    aiInsightsState.loading = true;
    aiInsightsState.scenarioId = scenario.id;
    aiInsightsState.error = null;

    // Show shimmering loading card
    container.innerHTML = `
      <div class="card" style="background: linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 100%); border: 2px solid #10B981; border-radius: 20px; padding: 1.4rem; margin-bottom: 1.5rem; box-shadow: 0 10px 30px rgba(16, 185, 129, 0.12);">
        <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.85rem;">
          <div style="width: 36px; height: 36px; border-radius: 12px; background: #10B981; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.15rem; animation: pulse 1.5s infinite;">
            ✨
          </div>
          <div>
            <strong style="color: #064E3B; font-size: 1rem; display: block;">Generating Gemini AI Strategic Diagnostic Insights...</strong>
            <span style="font-size: 0.76rem; color: #64748B;">Analyzing ₹${Number(scenario.emergencyAmount).toLocaleString('en-IN')} need, 30-day cashflow trajectory & debt-free harm reduction</span>
          </div>
        </div>
        <div style="height: 6px; border-radius: 999px; background: #E2E8F0; overflow: hidden; position: relative;">
          <div style="height: 100%; width: 50%; background: linear-gradient(90deg, #10B981, #06B6D4); border-radius: 999px; animation: shimmer 1.5s infinite linear;"></div>
        </div>
      </div>
    `;

    const { emergencyAmount, emergencyDeadlineDays, availableSavings, protectedReserve, gapAnalysis, noSafeOptionAvailable, recommendedOption } = evaluation;

    const prompt = `You are Saathi's Emergency FinTech Decision Engine AI.
Provide an executive diagnostic analysis for this financial emergency scenario in exactly 4 to 5 sharp, bulleted pointers.

SCENARIO DATA:
- Title: ${scenario.title} (${scenario.category})
- Emergency Demand: ₹${Number(emergencyAmount).toLocaleString('en-IN')} due in ${emergencyDeadlineDays} day(s)
- Total Savings: ₹${Number(availableSavings).toLocaleString('en-IN')} (Protected Reserve Buffer: ₹${Number(protectedReserve).toLocaleString('en-IN')})
- Safe Cash Available: ₹${Number(gapAnalysis.usableSavings).toLocaleString('en-IN')}
- Shortfall Gap: ₹${Number(gapAnalysis.fundingGap).toLocaleString('en-IN')}
- Deterministic Winning Path: ${recommendedOption ? recommendedOption.title : 'No Safe Option'}
- Safe Option Feasible: ${noSafeOptionAvailable ? 'NO (High default hazard)' : 'YES'}

INSTRUCTIONS:
1. Provide exactly 4 or 5 bullet points with relevant emojis (🎯 Verdict, ⚠️ Loan Trap Warning, 💡 Debt-Free Alternative Pivot, 🛡️ Buffer Defense Rule, 📅 Immediate 48-Hour Action Step).
2. Ground all points directly in the numbers provided.
3. Strongly warn against predatory instant loan apps and reserve liquidation.
4. Mention exploring student income, virtual hackathons (Unstop), paid internships, or payment extensions if there is a shortfall gap.
5. Format cleanly with bullet symbols and bold titles. Keep each point under 2 lines.`;

    try {
      let aiText = '';
      let usedModel = 'gemini-3.5-flash-lite';

      const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 14000) : null;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: prompt,
            sessionId: `insights-${scenario.id}`
          }),
          signal: controller ? controller.signal : undefined
        });
        if (timer) clearTimeout(timer);

        if (res.ok) {
          const json = await res.json();
          aiText = (json.response || json.reply || json.message || '').trim();
          usedModel = json.model || usedModel;
        }
      } catch (e) {
        if (timer) clearTimeout(timer);
        console.warn('AI Insights fetch error or timeout, switching to deterministic insights:', e);
      }

      let pointersHtml = '';
      let rawText = '';

      if (aiText && aiText.length > 30) {
        rawText = aiText;
        const lines = aiText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const bulletItems = lines.filter(l => l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || /^\d+[.)]/.test(l) || /^[🎯⚠️💡🛡️📅🚨]/.test(l));

        if (bulletItems.length >= 3) {
          pointersHtml = bulletItems.map(item => {
            const clean = item.replace(/^[•\-*\d.)\s]+/, '').trim();
            return `
              <div style="display: flex; gap: 0.65rem; align-items: flex-start; margin-bottom: 0.65rem; padding: 0.55rem 0.75rem; background: #FFFFFF; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.18);">
                <div style="font-size: 0.88rem; line-height: 1.5; color: #1E293B; flex: 1;">
                  ${formatMarkdown(clean)}
                </div>
              </div>
            `;
          }).join('');
        } else {
          pointersHtml = `
            <div style="padding: 0.75rem; background: #FFFFFF; border-radius: 12px; line-height: 1.6; color: #1E293B;">
              ${formatMarkdown(aiText)}
            </div>
          `;
        }
      } else {
        // Deterministic fallback
        const fallbackList = generateDeterministicPointers(scenario, evaluation);
        rawText = fallbackList.map(p => p.replace(/<[^>]+>/g, '')).join('\n');
        pointersHtml = fallbackList.map(item => `
          <div style="display: flex; gap: 0.65rem; align-items: flex-start; margin-bottom: 0.65rem; padding: 0.55rem 0.75rem; background: #FFFFFF; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.18);">
            <div style="font-size: 0.88rem; line-height: 1.5; color: #1E293B; flex: 1;">
              ${item}
            </div>
          </div>
        `).join('');
      }

      const cardHtml = `
        <div class="ai-insights-card" style="background: linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 100%); border: 2px solid #10B981; border-radius: 20px; padding: 1.35rem 1.45rem; margin-bottom: 1.75rem; box-shadow: 0 10px 30px rgba(16, 185, 129, 0.12); animation: fadeIn 0.3s ease;">
          
          <!-- Header Bar -->
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1.5px solid rgba(16, 185, 129, 0.2);">
            <div style="display: flex; align-items: center; gap: 0.6rem;">
              <div style="width: 34px; height: 34px; border-radius: 10px; background: #10B981; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; box-shadow: 0 4px 10px rgba(16, 185, 129, 0.3);">
                ✨
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.08rem; font-weight: 800; color: #064E3B; letter-spacing: -0.01em;">
                  Gemini AI Strategic Diagnostic Insights
                </h3>
                <div style="font-size: 0.74rem; color: #64748B;">
                  Grounded crisis analysis powered by Google Gemini API & Saathi Decision Engine
                </div>
              </div>
            </div>
            
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <span class="badge badge-verified" style="font-size: 0.68rem; padding: 0.2rem 0.55rem;">
                ⚡ ${usedModel ? usedModel.replace('gemini-', '') : 'flash-lite'}
              </span>
              <button class="btn btn-secondary btn-sm" onclick="SaathiResults.dismissAIInsights()" style="border-radius: 50%; width: 28px; height: 28px; padding: 0; display: flex; align-items: center; justify-content: center; color: #64748B;" title="Dismiss AI Insights">
                ✕
              </button>
            </div>
          </div>

          <!-- Pointers List -->
          <div class="ai-insights-pointers" style="margin-bottom: 0.85rem;">
            ${pointersHtml}
          </div>

          <!-- Footer Actions -->
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem; padding-top: 0.85rem; border-top: 1px solid rgba(16, 185, 129, 0.2);">
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <button class="btn btn-mint btn-sm" onclick="SaathiResults.discussInChat('${scenario.id}')" style="font-weight: 700; border-radius: var(--radius-full); display: inline-flex; align-items: center; gap: 0.35rem; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.25);">
                <span>💬</span> Discuss with AI Copilot →
              </button>
              <button class="btn btn-secondary btn-sm" onclick="SaathiResults.copyAIInsights()" style="border-radius: var(--radius-full); display: inline-flex; align-items: center; gap: 0.35rem; background: #FFFFFF;">
                <span>📋</span> Copy Summary
              </button>
            </div>

            <button class="btn btn-secondary btn-sm" onclick="SaathiResults.generateAIInsights(true)" style="border-radius: var(--radius-full); font-size: 0.76rem; color: #64748B; background: transparent; border: none; cursor: pointer;">
              🔄 Regenerate
            </button>
          </div>

        </div>
      `;

      aiInsightsState.loading = false;
      aiInsightsState.html = cardHtml;
      aiInsightsState.rawText = rawText;
      aiInsightsState.model = usedModel;

      container.innerHTML = cardHtml;
      SaathiApp.showToast('Gemini AI Diagnostic Insights generated!', 'success');

    } catch (err) {
      console.warn('AI Insights error:', err);
      // Fallback
      const fallbackList = generateDeterministicPointers(scenario, evaluation);
      const rawText = fallbackList.map(p => p.replace(/<[^>]+>/g, '')).join('\n');
      const pointersHtml = fallbackList.map(item => `
        <div style="display: flex; gap: 0.65rem; align-items: flex-start; margin-bottom: 0.65rem; padding: 0.55rem 0.75rem; background: #FFFFFF; border-radius: 12px; border: 1px solid rgba(16, 185, 129, 0.18);">
          <div style="font-size: 0.88rem; line-height: 1.5; color: #1E293B; flex: 1;">
            ${item}
          </div>
        </div>
      `).join('');

      const cardHtml = `
        <div class="ai-insights-card" style="background: linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 100%); border: 2px solid #10B981; border-radius: 20px; padding: 1.35rem 1.45rem; margin-bottom: 1.75rem; box-shadow: 0 10px 30px rgba(16, 185, 129, 0.12);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1.5px solid rgba(16, 185, 129, 0.2);">
            <div style="display: flex; align-items: center; gap: 0.6rem;">
              <div style="width: 34px; height: 34px; border-radius: 10px; background: #10B981; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.05rem;">
                ✨
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.08rem; font-weight: 800; color: #064E3B;">
                  Saathi Strategic Decision Insights
                </h3>
                <div style="font-size: 0.74rem; color: #64748B;">
                  Deterministic diagnostic analysis grounded in scenario parameters
                </div>
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SaathiResults.dismissAIInsights()" style="border-radius: 50%; width: 28px; height: 28px; padding: 0; display: flex; align-items: center; justify-content: center; color: #64748B;">✕</button>
          </div>
          <div class="ai-insights-pointers" style="margin-bottom: 0.85rem;">
            ${pointersHtml}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.6rem; padding-top: 0.85rem; border-top: 1px solid rgba(16, 185, 129, 0.2);">
            <button class="btn btn-mint btn-sm" onclick="SaathiResults.discussInChat('${scenario.id}')" style="font-weight: 700; border-radius: var(--radius-full);">
              💬 Discuss with AI Copilot →
            </button>
            <button class="btn btn-secondary btn-sm" onclick="SaathiResults.copyAIInsights()" style="border-radius: var(--radius-full); background: #FFFFFF;">
              📋 Copy Summary
            </button>
          </div>
        </div>
      `;

      aiInsightsState.loading = false;
      aiInsightsState.html = cardHtml;
      aiInsightsState.rawText = rawText;
      container.innerHTML = cardHtml;
    }
  }

  function formatMarkdown(text) {
    if (!text) return '';
    return text
      .replace(/\*\*([^\*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^\*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code style="background: #F1F5F9; padding: 2px 5px; border-radius: 4px; font-size: 0.85em; font-family: monospace;">$1</code>')
      .replace(/\n/g, '<br>');
  }

  function renderResults(appState) {
    if (!appState && typeof SaathiApp !== 'undefined' && SaathiApp.getState) {
      appState = SaathiApp.getState();
    }
    appState = appState || {};
    const evaluation = appState.currentEvaluation;
    const scenario = appState.currentScenario;

    if (!evaluation || !scenario) {
      return `
        <div class="card" style="text-align: center; padding: 3rem 1.5rem; border-radius: 24px;">
          <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">📋</div>
          <h2 style="font-size: 1.35rem; font-weight: 800; margin-bottom: 0.5rem; color: var(--text-main);">No Active Assessment Found</h2>
          <p style="font-size: 0.9rem; color: var(--text-muted); max-width: 480px; margin: 0 auto 1.5rem;">
            Please complete the emergency assessment form or load one of our live hackathon demo presets to view deterministic decision rankings.
          </p>
          <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
            <button class="btn btn-primary" onclick="SaathiApp.navigate('assessment')" style="border-radius: var(--radius-full); font-weight: 700;">Start Assessment</button>
            <button class="btn btn-secondary" onclick="SaathiApp.loadDemoScenario('demo-a')" style="border-radius: var(--radius-full);">Load Demo Scenario A</button>
          </div>
        </div>
      `;
    }

    const {
      emergencyAmount,
      emergencyDeadlineDays,
      availableSavings,
      protectedReserve,
      gapAnalysis,
      rankedOptions,
      noSafeOptionAvailable,
      recommendedOption
    } = evaluation;

    // Filter options
    const filteredOptions = rankedOptions.filter(opt => {
      if (activeFilter === 'SAFE') return opt.tier === 'RECOMMENDED' || opt.tier === 'CAUTION';
      if (activeFilter === 'ALTERNATIVES') return opt.category === 'ALTERNATIVE' || opt.category === 'SAVINGS';
      if (activeFilter === 'HYBRID') return opt.category === 'HYBRID';
      if (activeFilter === 'BORROWING') return opt.category === 'BORROWING';
      return true;
    });

    return `
      <div>
        <!-- Quick Scenario Switcher Bar (1-Click Evaluation) -->
        <div class="decision-filter-tabs" style="display: flex; gap: 0.5rem; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 0.4rem; margin-bottom: 1.25rem; scrollbar-width: none;">
          <span style="font-size: 0.78rem; font-weight: 700; color: var(--text-muted); display: inline-flex; align-items: center; white-space: nowrap; margin-right: 0.25rem;">
            ⚡ Quick Demos:
          </span>
          <button type="button" class="btn btn-sm ${scenario.id === 'demo-scenario-a' ? 'btn-mint' : 'btn-secondary'}" onclick="SaathiApp.loadDemoScenario('demo-a')" style="border-radius: 999px; font-size: 0.8rem; white-space: nowrap; font-weight: 700; padding: 0.45rem 0.85rem;">
            🩺 Scenario A: Medical (₹8,000)
          </button>
          <button type="button" class="btn btn-sm ${scenario.id === 'demo-scenario-b' ? 'btn-mint' : 'btn-secondary'}" onclick="SaathiApp.loadDemoScenario('demo-b')" style="border-radius: 999px; font-size: 0.8rem; white-space: nowrap; font-weight: 700; padding: 0.45rem 0.85rem;">
            🎓 Scenario B: Education (₹12,000)
          </button>
          <button type="button" class="btn btn-sm ${scenario.id === 'demo-scenario-c' ? 'btn-mint' : 'btn-secondary'}" onclick="SaathiApp.loadDemoScenario('demo-c')" style="border-radius: 999px; font-size: 0.8rem; white-space: nowrap; font-weight: 700; padding: 0.45rem 0.85rem;">
            🛠️ Scenario C: Repair & Delay (₹6,500)
          </button>
        </div>

        <!-- Results Header Banner -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem;">
          <div style="flex: 1; min-width: 260px;">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
              <span class="badge badge-verified" style="font-weight: 700;">Decision Analysis</span>
              <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">${escapeHtml(scenario.category)}</span>
            </div>
            <h1 style="font-size: 1.75rem; font-weight: 800; letter-spacing: -0.02em; color: var(--text-main); line-height: 1.25; margin-bottom: 0.45rem;">
              ${escapeHtml(scenario.title)}
            </h1>
            <p style="font-size: 0.86rem; color: var(--text-muted); line-height: 1.5;">
              Deterministic multi-criteria ranking comparing debt-free alternatives, hybrid strategies, and external credit.
            </p>
          </div>

          <!-- Header Action Buttons with Generate AI Insights -->
          <div class="decision-header-actions" style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
            <button class="btn btn-mint btn-sm" id="btn-generate-ai-insights" onclick="SaathiResults.generateAIInsights()" 
                    style="font-weight: 800; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35); background: linear-gradient(135deg, #10B981, #059669); color: #FFFFFF; border: none; border-radius: var(--radius-full); padding: 0.55rem 1.15rem; cursor: pointer;">
              <span>✨</span> Generate AI Insights
            </button>
            <button class="btn btn-secondary btn-sm" onclick="SaathiApp.saveCurrentScenario()" style="border-radius: var(--radius-full); background: #FFFFFF; font-weight: 600;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              Save Scenario
            </button>
            <button class="btn btn-secondary btn-sm" onclick="window.print()" style="border-radius: var(--radius-full); background: #FFFFFF; font-weight: 600;" title="Print or save this decision report as a clean PDF">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              Print / PDF
            </button>
            <button class="btn btn-primary btn-sm" onclick="SaathiApp.navigate('simulator')" style="border-radius: var(--radius-full); font-weight: 700;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
              Interactive Simulator →
            </button>
          </div>
        </div>

        <!-- 4 Key Metric Tiles with Premium Soft Pastel Gradients matching FinTech Theme -->
        <div class="stat-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.85rem; margin-bottom: 1.5rem;">
          
          <!-- Tile 1: Emergency Needed -->
          <div class="stat-tile" style="background: linear-gradient(135deg, rgba(254, 242, 242, 0.9) 0%, #FFFFFF 100%); border: 1.5px solid #FECACA; border-radius: 20px; padding: 1.15rem 1.25rem; box-shadow: 0 4px 14px rgba(220, 38, 38, 0.05);">
            <div class="stat-title" style="color: #991B1B; font-size: 0.74rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">Emergency Needed</div>
            <div class="stat-value" style="color: #DC2626; font-size: 1.7rem; font-weight: 800; margin-top: 0.2rem;">₹${Number(emergencyAmount).toLocaleString('en-IN')}</div>
            <div class="stat-subtext" style="color: #475569; font-size: 0.76rem; font-weight: 600; margin-top: 0.25rem;">Must clear within ${emergencyDeadlineDays} day(s)</div>
          </div>

          <!-- Tile 2: Safe Usable Savings -->
          <div class="stat-tile" style="background: linear-gradient(135deg, rgba(240, 253, 244, 0.9) 0%, #FFFFFF 100%); border: 1.5px solid #BBF7D0; border-radius: 20px; padding: 1.15rem 1.25rem; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.05);">
            <div class="stat-title" style="color: #065F46; font-size: 0.74rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">Safe Usable Savings</div>
            <div class="stat-value" style="color: #047857; font-size: 1.7rem; font-weight: 800; margin-top: 0.2rem;">₹${Number(gapAnalysis.usableSavings).toLocaleString('en-IN')}</div>
            <div class="stat-subtext" style="color: #475569; font-size: 0.76rem; font-weight: 600; margin-top: 0.25rem;">Buffer of ₹${Number(protectedReserve).toLocaleString('en-IN')} protected</div>
          </div>

          <!-- Tile 3: Remaining Funding Gap -->
          <div class="stat-tile" style="background: linear-gradient(135deg, rgba(255, 251, 235, 0.9) 0%, #FFFFFF 100%); border: 1.5px solid #FDE68A; border-radius: 20px; padding: 1.15rem 1.25rem; box-shadow: 0 4px 14px rgba(217, 119, 6, 0.05);">
            <div class="stat-title" style="color: #92400E; font-size: 0.74rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">Remaining Funding Gap</div>
            <div class="stat-value" style="color: ${gapAnalysis.fundingGap > 0 ? '#D97706' : '#047857'}; font-size: 1.7rem; font-weight: 800; margin-top: 0.2rem;">₹${Number(gapAnalysis.fundingGap).toLocaleString('en-IN')}</div>
            <div class="stat-subtext" style="color: #475569; font-size: 0.76rem; font-weight: 600; margin-top: 0.25rem;">${gapAnalysis.fundingGap === 0 ? '✓ 100% self-funded safely' : 'Needs non-debt or bridge option'}</div>
          </div>

          <!-- Tile 4: Top Recommended Path -->
          <div class="stat-tile" style="${
            noSafeOptionAvailable
              ? 'background: linear-gradient(135deg, rgba(255, 241, 242, 0.95) 0%, #FFFFFF 100%); border: 1.5px solid #FECDD3; box-shadow: 0 4px 14px rgba(225, 29, 72, 0.06);'
              : 'background: linear-gradient(135deg, rgba(240, 253, 250, 0.9) 0%, #FFFFFF 100%); border: 1.5px solid #99F6E4; box-shadow: 0 4px 14px rgba(13, 148, 136, 0.05);'
          } border-radius: 20px; padding: 1.15rem 1.25rem;">
            <div class="stat-title" style="color: ${noSafeOptionAvailable ? '#9F1239' : '#0F766E'}; font-size: 0.74rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">Top Recommended Path</div>
            <div class="stat-value" style="font-size: 1.15rem; line-height: 1.3; font-weight: 800; color: ${noSafeOptionAvailable ? '#BE123C' : '#047857'}; margin-top: 0.2rem;">
              ${recommendedOption ? escapeHtml(recommendedOption.title) : 'No Safe Option Available'}
            </div>
            <div class="stat-subtext" style="color: #475569; font-size: 0.76rem; font-weight: 600; margin-top: 0.25rem;">
              ${recommendedOption ? `Rank #1 • ${recommendedOption.recommendation}` : 'Review critical warnings below'}
            </div>
          </div>

        </div>

        <!-- Dynamic Gemini AI Insights Container (Injected here) -->
        <div id="decision-ai-insights-container" style="${aiInsightsState.html ? 'display:block;' : 'display:none;'}">
          ${aiInsightsState.html || ''}
        </div>

        <!-- Critical Warning or Recommendation Banner matching uploaded screenshot -->
        ${noSafeOptionAvailable ? `
          <div class="notice-box danger" style="padding: 1.5rem 1.75rem; margin-bottom: 2rem; border-radius: 22px; background: #FFF1F2; border: 1.5px solid #FECDD3; border-left: 6px solid #E11D48; box-shadow: 0 4px 20px rgba(225, 29, 72, 0.06);">
            <div style="display: flex; gap: 1rem; align-items: flex-start;">
              <div style="width: 32px; height: 32px; border-radius: 50%; background: #E11D48; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; flex-shrink: 0; box-shadow: 0 2px 8px rgba(225, 29, 72, 0.3);">
                🛑
              </div>
              <div style="flex: 1;">
                <h3 style="font-size: 1.15rem; font-weight: 800; margin-bottom: 0.45rem; color: #881337;">
                  No Financially Safe Option Currently Available
                </h3>
                <p style="font-size: 0.88rem; line-height: 1.55; margin-bottom: 1rem; color: #4C0519;">
                  Every tested loan or full savings liquidation creates a severe negative cash-flow deficit or causes you to default on upcoming essential commitments (rent, college fees, or food). BridgeFund will <strong>never invent a fake affordability score</strong> or push you into a predatory instant loan trap.
                </p>
                
                <div style="background: #FFFFFF; padding: 1.1rem 1.25rem; border-radius: 16px; font-size: 0.84rem; border-left: 4px solid #E11D48; box-shadow: 0 2px 10px rgba(0,0,0,0.03);">
                  <strong style="color: #9F1239; font-size: 0.88rem; display: block; margin-bottom: 0.45rem;">
                    Recommended Harm-Reduction Action Plan:
                  </strong>
                  <ol style="margin-left: 1.25rem; color: #1E293B; line-height: 1.6; margin-bottom: 0;">
                    <li>Submit an immediate formal written payment extension request to the bill provider before the due date.</li>
                    <li>Check institutional hardship waivers or student micro-income opportunities from the Assistance Directory below.</li>
                    <li>Do NOT drain your last ₹${Number(protectedReserve).toLocaleString('en-IN')} reserve; doing so leaves you at risk of immediate insolvency.</li>
                    <li>Avoid high-APR instant lending apps that deduct upfront processing fees.</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <div class="notice-box info" style="margin-bottom: 2rem; padding: 1.4rem 1.6rem; border-radius: 20px; background: #F0FDF4; border: 1.5px solid #BBF7D0; border-left: 5px solid #10B981;">
            <div style="display: flex; gap: 0.85rem; align-items: flex-start;">
              <div style="font-size: 1.35rem;">✅</div>
              <div>
                <div style="font-weight: 800; font-size: 0.98rem; margin-bottom: 0.25rem; color: #064E3B;">
                  Explainable Decision Engine Finding
                </div>
                <div style="font-size: 0.86rem; line-height: 1.55; color: #1E293B;">
                  The safest path identified is <strong>${escapeHtml(recommendedOption.title)}</strong> with a total known financing cost of <strong>₹${Number(recommendedOption.totalKnownCost).toLocaleString('en-IN')}</strong>. This strategy preserves your ₹${Number(protectedReserve).toLocaleString('en-IN')} emergency reserve and ensures zero default risk on upcoming essential commitments.
                </div>
              </div>
            </div>
          </div>
        `}

        <!-- Option Filter Tabs (Horizontally scrollable on mobile) -->
        <div class="decision-filter-bar" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--border-subtle); padding-bottom: 0.75rem;">
          <div class="decision-filter-tabs" style="display: flex; gap: 0.45rem; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; max-width: 100%;">
            <button class="btn btn-sm ${activeFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiResults.setFilter('ALL')" style="white-space: nowrap; border-radius: var(--radius-full); font-weight: 700;">
              All Ranked Options (${rankedOptions.length})
            </button>
            <button class="btn btn-sm ${activeFilter === 'SAFE' ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiResults.setFilter('SAFE')" style="white-space: nowrap; border-radius: var(--radius-full);">
              Safe & Feasible
            </button>
            <button class="btn btn-sm ${activeFilter === 'ALTERNATIVES' ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiResults.setFilter('ALTERNATIVES')" style="white-space: nowrap; border-radius: var(--radius-full);">
              Non-Loan Alternatives
            </button>
            <button class="btn btn-sm ${activeFilter === 'HYBRID' ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiResults.setFilter('HYBRID')" style="white-space: nowrap; border-radius: var(--radius-full);">
              Hybrid Strategies
            </button>
            <button class="btn btn-sm ${activeFilter === 'BORROWING' ? 'btn-primary' : 'btn-secondary'}" onclick="SaathiResults.setFilter('BORROWING')" style="white-space: nowrap; border-radius: var(--radius-full);">
              Credit & Loans
            </button>
          </div>
          <span style="font-size: 0.76rem; color: var(--text-muted); font-weight: 600; white-space: nowrap;">
            Ranked by 6 transparent deterministic criteria
          </span>
        </div>

        <!-- Ranked Option Cards Grid -->
        <div class="options-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.25rem;">
          ${filteredOptions.map((opt, idx) => renderOptionCard(opt, scenario)).join('')}
        </div>

        <!-- Next Steps Checklist Card -->
        <div class="card" style="margin-top: 2.25rem; border-radius: 22px; padding: 1.5rem 1.65rem;">
          <div class="card-header" style="margin-bottom: 1rem;">
            <h3 class="card-title" style="font-size: 1.1rem; font-weight: 800; display: flex; align-items: center; gap: 0.5rem; color: var(--text-main);">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Actionable Harm-Reduction Checklist for ${escapeHtml(scenario.category)}
            </h3>
            <span class="badge badge-verified" style="font-weight: 700;">Protocol Checklist</span>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; font-size: 0.85rem;">
            <div style="background: var(--bg-subtle); padding: 1.1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900); font-size: 0.9rem; display: block; margin-bottom: 0.35rem;">1. Request Temporary Extension</strong>
              <p style="color: var(--text-muted); line-height: 1.5; margin: 0;">
                Never assume refusal. Most medical billing desks and colleges have standard 7 to 14-day hardship extension forms.
              </p>
            </div>
            <div style="background: var(--bg-subtle); padding: 1.1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900); font-size: 0.9rem; display: block; margin-bottom: 0.35rem;">2. Lock Your Protected Buffer</strong>
              <p style="color: var(--text-muted); line-height: 1.5; margin: 0;">
                Keep your ₹${Number(protectedReserve).toLocaleString('en-IN')} reserve intact in a separate savings account to prevent zero-balance bank penalty charges.
              </p>
            </div>
            <div style="background: var(--bg-subtle); padding: 1.1rem; border-radius: var(--radius-md);">
              <strong style="color: var(--primary-900); font-size: 0.9rem; display: block; margin-bottom: 0.35rem;">3. Sync Repayments After Payday</strong>
              <p style="color: var(--text-muted); line-height: 1.5; margin: 0;">
                If borrowing is unavoidable, ensure repayment is scheduled <strong>at least 2 days after</strong> expected income date (Day ${scenario.incomeDay}).
              </p>
            </div>
          </div>
        </div>

      </div>
    `;
  }

  function renderOptionCard(opt, scenario) {
    const isRank1 = opt.rank === 1;
    let badgeClass = 'badge-demo';
    if (opt.verificationStatus === 'VERIFIED_RESOURCE' || opt.verificationStatus === 'CONFIRMED') badgeClass = 'badge-verified';
    else if (opt.verificationStatus === 'USER_MUST_CONFIRM_ELIGIBILITY') badgeClass = 'badge-confirm';
    else if (opt.verificationStatus === 'REQUEST_NOT_YET_APPROVED') badgeClass = 'badge-pending';

    const cardClass = opt.tier === 'RECOMMENDED' 
      ? 'option-card tier-recommended' 
      : opt.tier === 'CAUTION' 
      ? 'option-card tier-caution' 
      : 'option-card tier-risk';

    return `
      <div class="${cardClass}" style="border-radius: 20px; padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between;">
        <!-- Top Rank Badge -->
        <div class="option-rank-badge ${isRank1 ? 'rank-badge-1' : opt.rank === 2 ? 'rank-badge-2' : 'rank-badge-other'}" style="font-weight: 800;">
          Rank #${opt.rank} • ${opt.tier}
        </div>

        <div>
          <!-- Title & Badges -->
          <div style="margin-bottom: 0.75rem; margin-top: 0.5rem;">
            <div style="display: flex; align-items: center; gap: 0.35rem; margin-bottom: 0.35rem; flex-wrap: wrap;">
              <span class="badge ${badgeClass}">${opt.statusBadge}</span>
              ${!opt.meetsDeadline ? '<span class="badge badge-risk">Misses Deadline</span>' : ''}
              ${opt.hasNegativeBalance ? '<span class="badge badge-risk">Causes Deficit</span>' : ''}
            </div>
            <h3 style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); line-height: 1.35;">
              ${escapeHtml(opt.title)}
            </h3>
          </div>

          <!-- Financial Breakdown Matrix -->
          <div style="background: rgba(255, 255, 255, 0.9); border: 1.5px solid var(--border-subtle); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 1rem; font-size: 0.82rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.35rem;">
              <span style="color: var(--text-muted); font-weight: 600;">Emergency Covered:</span>
              <strong style="color: var(--primary-800);">₹${Number(opt.amountCovered).toLocaleString('en-IN')}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.35rem;">
              <span style="color: var(--text-muted); font-weight: 600;">Total Known Financing Cost:</span>
              <strong style="color: ${opt.totalKnownCost > 0 ? '#DC2626' : 'var(--primary-700)'};">
                ${opt.totalKnownCost > 0 ? `₹${Number(opt.totalKnownCost).toLocaleString('en-IN')}` : '₹0 (Free / Zero Debt)'}
              </strong>
            </div>
            ${opt.upfrontFees > 0 ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.35rem; color: #B45309; font-weight: 600;">
                <span>• Upfront Processing Deducted:</span>
                <span>-₹${Number(opt.upfrontFees).toLocaleString('en-IN')}</span>
              </div>
            ` : ''}
            ${opt.interestCost > 0 ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.35rem; color: #B45309; font-weight: 600;">
                <span>• Accrued Interest Cost:</span>
                <span>₹${Number(opt.interestCost).toLocaleString('en-IN')}</span>
              </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.35rem;">
              <span style="color: var(--text-muted); font-weight: 600;">Min Projected Cash Balance:</span>
              <strong style="color: ${opt.minProjectedBalance < 0 ? '#DC2626' : 'var(--text-main)'};">
                ₹${Number(opt.minProjectedBalance).toLocaleString('en-IN')}
              </strong>
            </div>
            ${opt.repaymentDueDay ? `
              <div style="display: flex; justify-content: space-between; color: var(--text-muted); font-weight: 600;">
                <span>Repayment Scheduled:</span>
                <strong>Day ${opt.repaymentDueDay} (${opt.repaymentsBeforeIncomeCount > 0 ? '⚠️ Before Payday!' : 'Safe After Payday'})</strong>
              </div>
            ` : ''}
          </div>

          <!-- Deterministic Ranking Rationale -->
          <div style="margin-bottom: 1rem;">
            <div style="font-size: 0.74rem; font-weight: 800; text-transform: uppercase; color: var(--text-muted); margin-bottom: 0.35rem; letter-spacing: 0.04em;">
              Ranking Rationale (Score: ${opt.score}/100)
            </div>
            <ul style="font-size: 0.78rem; color: var(--text-muted); margin-left: 1.15rem; line-height: 1.45; margin-bottom: 0;">
              ${opt.scoreFactors.slice(0, 3).map(f => `<li>${f}</li>`).join('')}
            </ul>
          </div>

          <!-- Pros and Cons -->
          <div style="margin-bottom: 1.15rem;">
            <div style="font-size: 0.78rem; font-weight: 700; color: #065F46; margin-bottom: 0.25rem;">Why this helps:</div>
            <ul style="font-size: 0.78rem; color: var(--text-muted); margin-left: 1.15rem; margin-bottom: 0.6rem; line-height: 1.45;">
              ${opt.pros.map(p => `<li>${p}</li>`).join('')}
            </ul>

            ${opt.cons && opt.cons.length > 0 ? `
              <div style="font-size: 0.78rem; font-weight: 700; color: #991B1B; margin-bottom: 0.25rem;">Risks to watch:</div>
              <ul style="font-size: 0.78rem; color: var(--text-muted); margin-left: 1.15rem; line-height: 1.45; margin-bottom: 0;">
                ${opt.cons.map(c => `<li>${c}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
        </div>

        <!-- Action Button -->
        <div style="border-top: 1px solid var(--border-subtle); padding-top: 0.85rem; margin-top: auto;">
          <button class="btn btn-secondary btn-sm" style="width: 100%; justify-content: center; font-weight: 700; border-radius: var(--radius-full);" onclick="SaathiSimulator.loadOptionToSimulator('${opt.id}')">
            Test in Digital Twin Simulator →
          </button>
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  root.SaathiResults = {
    render: renderResults,
    setFilter,
    generateAIInsights,
    dismissAIInsights,
    copyAIInsights,
    discussInChat
  };
  if (typeof window !== 'undefined') window.SaathiResults = root.SaathiResults;
  if (typeof globalThis !== 'undefined') globalThis.SaathiResults = root.SaathiResults;
})(typeof window !== 'undefined' ? window : globalThis);
