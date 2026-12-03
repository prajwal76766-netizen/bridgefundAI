/**
 * Page 5: Assistance & Alternative Directory Component
 * Includes Student Income, Hackathons, WFH, Medical, Education & Hardship Relief
 */
(function(root) {
  'use strict';

  let selectedCategory = 'All';
  let selectedStatus = 'All';
  let searchQuery = '';

  function setCategory(cat) {
    selectedCategory = cat;
    if (typeof SaathiApp !== 'undefined' && SaathiApp.renderView) {
      SaathiApp.renderView();
    }
  }

  function setStatus(status) {
    selectedStatus = status;
    if (typeof SaathiApp !== 'undefined' && SaathiApp.renderView) {
      SaathiApp.renderView();
    }
  }

  function setSearch(query) {
    searchQuery = (query || '').toLowerCase().trim();
    if (typeof SaathiApp !== 'undefined' && SaathiApp.renderView) {
      SaathiApp.renderView();
    }
  }

  function applyResourceToAssessment(resourceId) {
    const list = (typeof SaathiAssistanceData !== 'undefined' && SaathiAssistanceData.ASSISTANCE_DIRECTORY) ? SaathiAssistanceData.ASSISTANCE_DIRECTORY : [];
    const res = list.find(r => r.id === resourceId);
    if (!res) return;

    if (typeof SaathiAssessment !== 'undefined' && SaathiAssessment.getDraft) {
      const draft = SaathiAssessment.getDraft();
      draft.availableAlternatives = draft.availableAlternatives || [];
      draft.availableAlternatives.push({
        id: `alt-${Date.now()}`,
        title: res.name,
        type: res.support_type,
        estimatedRelief: res.estimated_relief_min || 3000,
        verificationStatus: res.verification_status,
        timingDays: res.turnaround_days || 2
      });

      if (typeof SaathiApp !== 'undefined') {
        SaathiApp.showToast(`Added "${res.name}" to your assessment draft!`, 'success');
        if (SaathiAssessment.goToStep) SaathiAssessment.goToStep(4);
        SaathiApp.navigate('assessment');
      }
    }
  }

  function getPortalButtonLabel(url, name) {
    if (!url || url === '#') return null;
    const lower = (url + ' ' + (name || '')).toLowerCase();
    if (lower.includes('unstop.com')) return 'Explore on Unstop ↗';
    if (lower.includes('internshala.com')) return 'Apply on Internshala ↗';
    if (lower.includes('devfolio.co')) return 'Explore on Devfolio ↗';
    if (lower.includes('outlier.ai')) return 'Apply on Outlier ↗';
    return 'Official Portal ↗';
  }

  function renderDirectory() {
    const allResources = (typeof SaathiAssistanceData !== 'undefined' && SaathiAssistanceData.ASSISTANCE_DIRECTORY) ? SaathiAssistanceData.ASSISTANCE_DIRECTORY : [];

    // Filter logic
    const filtered = allResources.filter(r => {
      if (selectedCategory !== 'All') {
        const catA = (r.category || '').toLowerCase();
        const catB = selectedCategory.toLowerCase();
        if (catB === 'student income & gigs' || catB === 'student') {
          if (!catA.includes('student')) return false;
        } else if (!catA.includes(catB)) {
          return false;
        }
      }
      if (selectedStatus !== 'All' && r.verification_status !== selectedStatus) {
        return false;
      }
      if (searchQuery) {
        const text = `${r.name} ${r.category} ${r.support_type} ${r.eligibility_criteria} ${r.required_documents} ${r.evidence_source || ''}`.toLowerCase();
        if (!text.includes(searchQuery)) return false;
      }
      return true;
    });

    // Counts for quick tabs
    const countAll = allResources.length;
    const countStudent = allResources.filter(r => (r.category || '').toLowerCase().includes('student')).length;
    const countMedical = allResources.filter(r => (r.category || '').toLowerCase().includes('medical')).length;
    const countEducation = allResources.filter(r => (r.category || '').toLowerCase().includes('education')).length;
    const countRepairs = allResources.filter(r => (r.category || '').toLowerCase().includes('repair')).length;
    const countTravel = allResources.filter(r => (r.category || '').toLowerCase().includes('travel') || (r.category || '').toLowerCase().includes('family')).length;

    const quickTabs = [
      { key: 'All', label: 'All Resources', count: countAll, icon: '⚡' },
      { key: 'Student income & gigs', label: 'Student Gigs & WFH', count: countStudent, icon: '🎓', highlight: true },
      { key: 'Medical', label: 'Medical', count: countMedical, icon: '🩺' },
      { key: 'Education', label: 'Education', count: countEducation, icon: '📚' },
      { key: 'Essential repairs', label: 'Repairs', count: countRepairs, icon: '🛠' },
      { key: 'Urgent travel', label: 'Travel & Family', count: countTravel, icon: '✈' }
    ];

    return `
      <div>
        <!-- Directory Header -->
        <div style="margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem; flex-wrap: wrap;">
            <span class="badge badge-verified" style="font-weight: 700; background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;">Alternative-First Solver</span>
            <span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE;">🎓 Unstop, Internshala, Devfolio & WFH</span>
            <span style="font-size: 0.8rem; color: var(--text-muted);">Verified Non-Debt Relief & Student Income</span>
          </div>
          <h1 style="font-size: 1.85rem; font-weight: 800; letter-spacing: -0.02em; color: var(--text-main); margin-bottom: 0.35rem;">
            Emergency Assistance & Student Income Directory
          </h1>
          <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.5; max-width: 900px;">
            Explore student hackathons, WFH paid micro-bounties, paid virtual internships, hardship waivers, and municipal aid before taking high-interest debt. Every source is verified or explicitly tagged.
          </p>
        </div>

        <!-- Quick Filter Pill Chips (Horizontal swipe on mobile) -->
        <div class="decision-filter-tabs" style="display: flex; gap: 0.5rem; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 0.6rem; margin-bottom: 1rem; scrollbar-width: none;">
          ${quickTabs.map(t => {
            const isActive = (selectedCategory === t.key) || (t.key === 'Student income & gigs' && selectedCategory.toLowerCase().includes('student'));
            const activeBg = t.highlight ? 'linear-gradient(135deg, #10B981, #059669)' : 'var(--primary-700, #047857)';
            return `
              <button
                type="button"
                class="btn btn-sm"
                onclick="SaathiDirectory.setCategory('${t.key}')"
                style="white-space: nowrap; border-radius: 999px; padding: 0.45rem 0.9rem; font-size: 0.82rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.4rem; transition: all 0.2s ease; ${
                  isActive
                    ? `background: ${activeBg}; color: #FFFFFF; border: 1px solid transparent; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);`
                    : 'background: var(--bg-card, #FFFFFF); color: var(--text-main, #1E293B); border: 1px solid var(--border-subtle, #E2E8F0);'
                }"
              >
                <span>${t.icon}</span>
                <span>${t.label}</span>
                <span style="font-size: 0.72rem; padding: 0.1rem 0.4rem; border-radius: 999px; ${
                  isActive ? 'background: rgba(255,255,255,0.25); color: #fff;' : 'background: #F1F5F9; color: #64748B;'
                }">${t.count}</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Filter Controls Card -->
        <div class="card" style="margin-bottom: 1.5rem; padding: 1.25rem;">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; align-items: flex-end;">
            <div>
              <label class="form-label" style="font-weight: 700; font-size: 0.82rem;">🔍 Search Directory</label>
              <input
                type="text"
                class="form-control"
                placeholder="Search Unstop, Internshala, hackathon, waiver..."
                value="${escapeHtml(searchQuery)}"
                oninput="SaathiDirectory.setSearch(this.value)"
                style="font-size: 0.88rem;"
              >
            </div>

            <div>
              <label class="form-label" style="font-weight: 700; font-size: 0.82rem;">📂 Category</label>
              <select class="form-control" onchange="SaathiDirectory.setCategory(this.value)" style="font-size: 0.88rem;">
                <option value="All" ${selectedCategory === 'All' ? 'selected' : ''}>All Categories (${countAll})</option>
                <option value="Student income & gigs" ${selectedCategory.toLowerCase().includes('student') ? 'selected' : ''}>🎓 Student Income, Hackathons & WFH (${countStudent})</option>
                <option value="Medical" ${selectedCategory === 'Medical' ? 'selected' : ''}>🩺 Medical Expenses (${countMedical})</option>
                <option value="Education" ${selectedCategory === 'Education' ? 'selected' : ''}>📚 Education & College Fees (${countEducation})</option>
                <option value="Essential repairs" ${selectedCategory === 'Essential repairs' ? 'selected' : ''}>🛠 Essential Repairs (${countRepairs})</option>
                <option value="Urgent travel" ${selectedCategory === 'Urgent travel' ? 'selected' : ''}>✈ Urgent Travel (${countTravel})</option>
                <option value="Family emergencies" ${selectedCategory === 'Family emergencies' ? 'selected' : ''}>👨‍👩‍👧 Family & Other</option>
              </select>
            </div>

            <div>
              <label class="form-label" style="font-weight: 700; font-size: 0.82rem;">🛡️ Verification Status</label>
              <select class="form-control" onchange="SaathiDirectory.setStatus(this.value)" style="font-size: 0.88rem;">
                <option value="All" ${selectedStatus === 'All' ? 'selected' : ''}>All Verification Statuses</option>
                <option value="VERIFIED_RESOURCE" ${selectedStatus === 'VERIFIED_RESOURCE' ? 'selected' : ''}>✓ Verified Resource</option>
                <option value="USER_MUST_CONFIRM_ELIGIBILITY" ${selectedStatus === 'USER_MUST_CONFIRM_ELIGIBILITY' ? 'selected' : ''}>? User Must Confirm Eligibility</option>
                <option value="REQUEST_NOT_YET_APPROVED" ${selectedStatus === 'REQUEST_NOT_YET_APPROVED' ? 'selected' : ''}>⏳ Request Not Yet Approved</option>
                <option value="ILLUSTRATIVE_DEMO_ENTRY" ${selectedStatus === 'ILLUSTRATIVE_DEMO_ENTRY' ? 'selected' : ''}>ℹ️ Illustrative Demo Entry</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Resources Count & Notice Bar -->
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1.25rem; font-size: 0.82rem; color: var(--text-muted);">
          <span>Showing <strong style="color: var(--text-main); font-size: 0.9rem;">${filtered.length}</strong> matching assistance & income resource(s)</span>
          <span style="font-size: 0.78rem;">⚠️ BridgeFund does not issue loans directly; verify all contest and application deadlines on official portals.</span>
        </div>

        <!-- Resources Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.25rem;">
          ${filtered.length === 0 ? `
            <div class="card" style="grid-column: 1 / -1; text-align: center; padding: 2.75rem 1.5rem;">
              <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🔍</div>
              <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--text-main); margin-bottom: 0.35rem;">No matching resources found</h3>
              <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;">Try clearing your search query or selecting "All Categories".</p>
              <button class="btn btn-secondary btn-sm" onclick="SaathiDirectory.setCategory('All'); SaathiDirectory.setStatus('All'); SaathiDirectory.setSearch('');">
                Reset All Filters
              </button>
            </div>
          ` : filtered.map(renderResourceCard).join('')}
        </div>
      </div>
    `;
  }

  function renderResourceCard(res) {
    let badgeClass = 'badge-demo';
    let badgeLabel = 'Illustrative Demo Entry';

    if (res.verification_status === 'VERIFIED_RESOURCE') {
      badgeClass = 'badge-verified';
      badgeLabel = 'Verified Resource';
    } else if (res.verification_status === 'USER_MUST_CONFIRM_ELIGIBILITY') {
      badgeClass = 'badge-confirm';
      badgeLabel = 'Confirm Eligibility';
    } else if (res.verification_status === 'REQUEST_NOT_YET_APPROVED') {
      badgeClass = 'badge-pending';
      badgeLabel = 'Approval Pending';
    }

    const isStudent = (res.category || '').toLowerCase().includes('student');
    const portalLabel = getPortalButtonLabel(res.official_link, res.name);

    return `
      <div class="card" style="display: flex; flex-direction: column; justify-content: space-between; border-radius: var(--radius-lg, 16px); transition: transform 0.2s ease, box-shadow 0.2s ease;">
        <div>
          <!-- Status & Category Badges -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.65rem; flex-wrap: wrap;">
            <div style="display: flex; gap: 0.35rem; align-items: center; flex-wrap: wrap;">
              <span class="badge ${badgeClass}" style="font-size: 0.72rem;">${badgeLabel}</span>
              ${isStudent ? `<span class="badge" style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; font-size: 0.72rem; font-weight: 700;">🎓 Student Gig & WFH</span>` : ''}
            </div>
            <span style="font-size: 0.74rem; font-weight: 700; color: var(--text-muted);">${escapeHtml(res.category)}</span>
          </div>

          <h3 style="font-size: 1.15rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.3rem; line-height: 1.35;">
            ${escapeHtml(res.name)}
          </h3>
          <div style="font-size: 0.82rem; font-weight: 700; color: #047857; margin-bottom: 0.85rem;">
            ${escapeHtml(res.support_type)}
          </div>

          <!-- Quick Metrics Bar -->
          <div style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 0.75rem 0.95rem; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; margin-bottom: 0.95rem;">
            <div>
              <span style="color: #64748B; display: block; font-size: 0.72rem; text-transform: uppercase; font-weight: 700; letter-spacing: 0.03em;">Estimated Payout / Relief</span>
              <strong style="color: #0F172A; font-size: 1.05rem; font-weight: 800;">₹${Number(res.estimated_relief_min || 0).toLocaleString('en-IN')} – ₹${Number(res.estimated_relief_max || 0).toLocaleString('en-IN')}</strong>
            </div>
            <div style="text-align: right;">
              <span style="color: #64748B; display: block; font-size: 0.72rem; text-transform: uppercase; font-weight: 700; letter-spacing: 0.03em;">Turnaround</span>
              <strong style="color: #047857; font-size: 0.88rem; font-weight: 800;">${res.turnaround_days === 0 ? '⚡ Same Day' : `⏱ ${res.turnaround_days} day(s)`}</strong>
            </div>
          </div>

          <!-- Eligibility & Required Documents -->
          <div style="font-size: 0.82rem; margin-bottom: 0.95rem; line-height: 1.55;">
            <div style="font-weight: 700; color: var(--text-main); margin-bottom: 0.2rem; display: flex; align-items: center; gap: 0.3rem;">
              <span>📋</span> Eligibility Criteria:
            </div>
            <p style="color: #475569; margin-bottom: 0.65rem; font-size: 0.82rem;">${escapeHtml(res.eligibility_criteria)}</p>

            <div style="font-weight: 700; color: var(--text-main); margin-bottom: 0.2rem; display: flex; align-items: center; gap: 0.3rem;">
              <span>📑</span> Required Documents / Setup:
            </div>
            <p style="color: #475569; font-size: 0.82rem; margin-bottom: 0.5rem;">${escapeHtml(res.required_documents)}</p>
          </div>

          <!-- Verification Source & Evidence -->
          <div style="border-top: 1px dashed var(--border-subtle, #E2E8F0); padding-top: 0.7rem; margin-bottom: 1rem; font-size: 0.75rem; color: #64748B;">
            <div><strong>Evidence Source:</strong> ${escapeHtml(res.evidence_source || 'Verified Partner')}</div>
            <div><strong>Last Verified:</strong> ${escapeHtml(res.last_verified_date || '2026-10')}</div>
            ${res.contact_info ? `<div style="margin-top: 0.25rem;"><strong>Contact / Desk:</strong> ${escapeHtml(res.contact_info)}</div>` : ''}
          </div>
        </div>

        <!-- Card Footer Actions -->
        <div style="display: flex; gap: 0.5rem; align-items: center; border-top: 1px solid var(--border-subtle, #E2E8F0); padding-top: 0.85rem; margin-top: auto; flex-wrap: wrap;">
          <button
            type="button"
            class="btn btn-mint btn-sm"
            style="flex: 1; min-width: 170px; justify-content: center; font-weight: 700; padding: 0.55rem 0.85rem;"
            onclick="SaathiDirectory.applyResourceToAssessment('${res.id}')"
          >
            + Add to Assessment Plan
          </button>
          ${portalLabel ? `
            <a
              href="${res.official_link}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-secondary btn-sm"
              style="font-weight: 700; padding: 0.55rem 0.85rem; display: inline-flex; align-items: center; gap: 0.3rem; ${
                res.official_link.includes('unstop.com') ? 'background: #EEF2FF; color: #4338CA; border: 1px solid #C7D2FE;' :
                res.official_link.includes('internshala.com') ? 'background: #F0FDF4; color: #166534; border: 1px solid #BBF7D0;' :
                res.official_link.includes('devfolio.co') ? 'background: #FAF5FF; color: #6B21A8; border: 1px solid #E9D5FF;' : ''
              }"
              title="Open Official Resource Portal"
            >
              ${portalLabel}
            </a>
          ` : ''}
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  root.SaathiDirectory = {
    render: renderDirectory,
    setCategory,
    setStatus,
    setSearch,
    applyResourceToAssessment
  };
  if (typeof window !== 'undefined') window.SaathiDirectory = root.SaathiDirectory;
  if (typeof globalThis !== 'undefined') globalThis.SaathiDirectory = root.SaathiDirectory;
})(typeof window !== 'undefined' ? window : globalThis);
