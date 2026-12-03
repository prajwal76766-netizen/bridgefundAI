/**
 * Saathi Main Application Controller & Router
 */
(function(root) {
  'use strict';

  const state = {
    currentView: 'dashboard',
    currentScenario: null,
    currentEvaluation: null
  };

  function getState() {
    return state;
  }

  function setCurrentScenario(scenario, evaluation) {
    state.currentScenario = scenario;
    state.currentEvaluation = evaluation || SaathiEngine.evaluateDecisionOptions(scenario);
    try {
      localStorage.setItem('saathi_active_scenario', JSON.stringify(state.currentScenario));
    } catch (e) {}
  }

  function navigate(viewName) {
    if (!state.currentScenario) {
      const demoA = (typeof SaathiDemoData !== 'undefined' && SaathiDemoData.DEMO_SCENARIOS) 
        ? SaathiDemoData.DEMO_SCENARIOS['demo-a'] 
        : null;
      if (demoA) {
        setCurrentScenario(demoA);
      }
    }
    state.currentView = viewName || 'dashboard';
    if (typeof window !== 'undefined' && window.location) {
      window.location.hash = state.currentView;
    }
    renderView();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    }
  }

  function getComponent(name) {
    if (typeof window !== 'undefined' && window[name]) return window[name];
    if (typeof root !== 'undefined' && root[name]) return root[name];
    if (typeof globalThis !== 'undefined' && globalThis[name]) return globalThis[name];
    try {
      const g = Function('return this')();
      if (g && g[name]) return g[name];
    } catch (e) {}
    return null;
  }

  function renderView() {
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;

    // Update active navbar item
    document.querySelectorAll('.nav-item').forEach(el => {
      if (el.dataset.view === state.currentView) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    let html = '';

    try {
      const dashboardComp = getComponent('SaathiDashboard');
      const assessmentComp = getComponent('SaathiAssessment');
      const resultsComp = getComponent('SaathiResults');
      const simulatorComp = getComponent('SaathiSimulator');
      const directoryComp = getComponent('SaathiDirectory');
      const scenariosComp = getComponent('SaathiScenarios');
      const chatComp = getComponent('SaathiChat');
      const aboutComp = getComponent('SaathiAbout');

      switch (state.currentView) {
        case 'dashboard':
          html = dashboardComp ? dashboardComp.render(state) : '<div class="notice-box danger">Dashboard loading...</div>';
          break;
        case 'assessment':
          html = assessmentComp ? assessmentComp.render(state) : '';
          break;
        case 'results':
          html = resultsComp ? resultsComp.render(state) : '';
          break;
        case 'simulator':
          html = simulatorComp ? simulatorComp.render(state) : '';
          break;
        case 'directory':
          html = directoryComp ? directoryComp.render(state) : '';
          break;
        case 'scenarios':
          html = scenariosComp ? scenariosComp.render(state) : '';
          break;
        case 'chat':
          html = chatComp ? chatComp.render(state) : '';
          break;
        case 'about':
          html = aboutComp ? aboutComp.render(state) : '';
          break;
        default:
          html = dashboardComp ? dashboardComp.render(state) : '';
      }
    } catch (renderErr) {
      console.error('Error rendering view ' + state.currentView + ':', renderErr);
      html = `
        <div class="card" style="padding: 2rem; border-left: 4px solid #ef4444; margin-top: 2rem;">
          <h3 style="color: #dc2626; font-weight: 800; margin-bottom: 0.5rem;">View Render Error (${escapeHtml(state.currentView)})</h3>
          <p style="color: var(--text-muted); font-size: 0.9rem;">${escapeHtml(renderErr.message || renderErr)}</p>
          <button class="btn btn-primary btn-sm" onclick="SaathiApp.navigate('dashboard')" style="margin-top: 1rem;">Reload Dashboard</button>
        </div>
      `;
    }

    mainContent.innerHTML = html;

    // Trigger after-render hooks (e.g., SVG chart drawing, chat scroll)
    if (state.currentView === 'simulator') {
      setTimeout(() => {
        SaathiSimulator.afterRender();
      }, 20);
    } else if (state.currentView === 'chat') {
      setTimeout(() => {
        const c = document.getElementById('chat-messages-container');
        if (c) c.scrollTop = c.scrollHeight;
      }, 20);
    }
  }

  function loadDemoScenario(key) {
    const demo = SaathiDemoData.DEMO_SCENARIOS[key];
    if (!demo) return;

    const evaluation = SaathiEngine.evaluateDecisionOptions(demo);
    setCurrentScenario(demo, evaluation);
    SaathiAssessment.setDraft(demo);
    showToast(`Loaded ${demo.title}!`, 'success');
    navigate('results');
  }

  async function saveCurrentScenario() {
    if (!state.currentScenario) {
      showToast('No active scenario to save.', 'error');
      return;
    }

    const payload = {
      ...state.currentScenario,
      id: state.currentScenario.id || `scen-${Date.now()}`
    };

    try {
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        await SaathiScenarios.loadScenarios();
        showToast('Scenario saved to database!', 'success');
        return;
      }
    } catch (e) {
      console.warn('API save failed, using local storage');
    }

    // Local storage fallback
    const list = SaathiScenarios.getScenariosList();
    const existingIdx = list.findIndex(s => s.id === payload.id);
    if (existingIdx >= 0) {
      list[existingIdx] = payload;
    } else {
      list.unshift(payload);
    }
    localStorage.setItem('saathi_saved_scenarios', JSON.stringify(list));
    showToast('Scenario saved to browser storage!', 'success');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
      <span>${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Initialize application on DOM ready
  async function init() {
    const validViews = ['dashboard', 'assessment', 'results', 'simulator', 'directory', 'scenarios', 'chat', 'about'];

    // 1. Check URL hash for routing
    let hash = '';
    try {
      if (typeof window !== 'undefined' && window.location && window.location.hash) {
        hash = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '').trim();
      }
    } catch (e) {}

    if (validViews.includes(hash)) {
      state.currentView = hash;
    } else {
      state.currentView = 'dashboard';
    }

    // 2. Check if there is an active scenario or initialize with Demo A
    let loaded = false;
    try {
      const savedActive = typeof localStorage !== 'undefined' ? localStorage.getItem('saathi_active_scenario') : null;
      if (savedActive) {
        const parsed = JSON.parse(savedActive);
        setCurrentScenario(parsed);
        if (typeof SaathiAssessment !== 'undefined' && SaathiAssessment.setDraft) {
          SaathiAssessment.setDraft(parsed);
        }
        loaded = true;
      }
    } catch (e) {}

    if (!loaded) {
      const demoA = (typeof SaathiDemoData !== 'undefined' && SaathiDemoData.DEMO_SCENARIOS) 
        ? SaathiDemoData.DEMO_SCENARIOS['demo-a'] 
        : null;
      if (demoA) {
        setCurrentScenario(demoA);
        if (typeof SaathiAssessment !== 'undefined' && SaathiAssessment.setDraft) {
          SaathiAssessment.setDraft(demoA);
        }
      }
    }

    // 3. Render immediately so the dashboard appears instantaneously
    renderView();

    // 4. Asynchronously sync backend persistence without blocking UI rendering
    try {
      if (typeof SaathiScenarios !== 'undefined' && SaathiScenarios.loadScenarios) {
        SaathiScenarios.loadScenarios().catch(err => console.warn('Scenarios load error:', err));
      }
      if (typeof SaathiChat !== 'undefined' && SaathiChat.loadConversations) {
        SaathiChat.loadConversations().catch(err => console.warn('Chat load error:', err));
      }
    } catch (err) {
      console.warn('Background sync error:', err);
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('hashchange', () => {
        const newHash = (window.location.hash || '').replace(/^#\/?/, '').replace(/\/$/, '').trim();
        const targetView = validViews.includes(newHash) ? newHash : 'dashboard';
        if (targetView !== state.currentView) {
          state.currentView = targetView;
          renderView();
        }
      });
    }
  }

  root.SaathiApp = {
    init,
    getState,
    setCurrentScenario,
    navigate,
    renderView,
    loadDemoScenario,
    saveCurrentScenario,
    showToast
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('load', () => {
        const mc = document.getElementById('main-content');
        if (mc && (!mc.innerHTML || mc.innerHTML.trim() === '')) {
          init();
        }
      });
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
