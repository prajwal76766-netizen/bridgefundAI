/**
 * Saathi Interactive SVG Cash-Flow Projection Chart Generator
 * High-performance, zero-dependency SVG data visualization with dual-trajectories,
 * negative-danger zones, reserve threshold markers, and hover tooltips.
 */
(function(root) {
  'use strict';

  function renderCashFlowChart({
    containerId,
    dailyProjections = [],
    protectedReserve = 0,
    customDeficitThreshold = 0,
    comparisonProjections = null,
    horizonDays = 30
  }) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!dailyProjections || dailyProjections.length === 0) {
      container.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted);">No projection data available</div>';
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 340;
    const padding = { top: 35, right: 35, bottom: 45, left: 65 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Determine min and max balances across primary & comparison series
    let allBalances = dailyProjections.map(d => d.balance);
    if (comparisonProjections) {
      allBalances = allBalances.concat(comparisonProjections.map(d => d.balance));
    }
    allBalances.push(protectedReserve);
    allBalances.push(0);
    if (customDeficitThreshold !== 0) allBalances.push(customDeficitThreshold);

    let rawMin = Math.min(...allBalances);
    let rawMax = Math.max(...allBalances);

    // Add 15% headroom
    const range = rawMax - rawMin || 1000;
    const minY = rawMin < 0 ? rawMin - (range * 0.18) : Math.min(0, rawMin);
    const maxY = rawMax + (range * 0.18);

    const scaleX = (day) => padding.left + (day / horizonDays) * chartWidth;
    const scaleY = (balance) => padding.top + chartHeight - ((balance - minY) / (maxY - minY)) * chartHeight;

    const zeroY = scaleY(0);
    const reserveY = scaleY(protectedReserve);
    const customThresholdY = scaleY(customDeficitThreshold);

    // Identify peak critical deficit point
    const minPt = dailyProjections.reduce((min, p) => p.balance < min.balance ? p : min, dailyProjections[0]);
    const isDeficit = minPt && minPt.balance < customDeficitThreshold;

    // Build SVG Path for primary series and deficit area
    let pathD = '';
    let areaD = '';
    let deficitAreaD = '';

    dailyProjections.forEach((pt, idx) => {
      const x = scaleX(pt.day);
      const y = scaleY(pt.balance);
      if (idx === 0) {
        pathD += `M ${x} ${y}`;
        areaD += `M ${x} ${zeroY} L ${x} ${y}`;
      } else {
        pathD += ` L ${x} ${y}`;
        areaD += ` L ${x} ${y}`;
      }
    });

    const lastX = scaleX(dailyProjections[dailyProjections.length - 1].day);
    areaD += ` L ${lastX} ${zeroY} Z`;

    // Construct shaded deficit hazard area below 0 / custom threshold
    let inDeficit = false;
    dailyProjections.forEach((pt, idx) => {
      const x = scaleX(pt.day);
      const y = scaleY(pt.balance);
      const thresholdY = zeroY;
      
      if (pt.balance < 0) {
        if (!inDeficit) {
          deficitAreaD += `M ${x} ${thresholdY} L ${x} ${y}`;
          inDeficit = true;
        } else {
          deficitAreaD += ` L ${x} ${y}`;
        }
      } else if (inDeficit) {
        deficitAreaD += ` L ${x} ${thresholdY} Z `;
        inDeficit = false;
      }
    });
    if (inDeficit) {
      deficitAreaD += ` L ${lastX} ${zeroY} Z`;
    }

    // Comparison Path (if provided)
    let compPathD = '';
    if (comparisonProjections && comparisonProjections.length > 0) {
      comparisonProjections.forEach((pt, idx) => {
        const x = scaleX(pt.day);
        const y = scaleY(pt.balance);
        if (idx === 0) {
          compPathD += `M ${x} ${y}`;
        } else {
          compPathD += ` L ${x} ${y}`;
        }
      });
    }

    // Gridlines (4-5 horizontal ticks)
    const tickCount = 5;
    let gridLinesSvg = '';
    let yLabelsSvg = '';
    for (let i = 0; i <= tickCount; i++) {
      const val = minY + (i / tickCount) * (maxY - minY);
      const y = scaleY(val);
      gridLinesSvg += `<line x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2 2" />`;
      yLabelsSvg += `<text x="${padding.left - 10}" y="${y + 4}" font-size="11" fill="#64748b" text-anchor="end" font-weight="500">₹${Math.round(val).toLocaleString('en-IN')}</text>`;
    }

    // X-axis ticks (Day 0, Day 7, Day 15, Day 30, etc.)
    let xLabelsSvg = '';
    const step = horizonDays <= 14 ? 2 : horizonDays <= 31 ? 5 : 15;
    for (let d = 0; d <= horizonDays; d += step) {
      const x = scaleX(d);
      gridLinesSvg += `<line x1="${x}" y1="${padding.top}" x2="${x}" y2="${padding.top + chartHeight}" stroke="#f1f5f9" stroke-width="1" />`;
      xLabelsSvg += `<text x="${x}" y="${padding.top + chartHeight + 20}" font-size="11" fill="#64748b" text-anchor="middle" font-weight="500">Day ${d}</text>`;
    }

    // Markers for cash flow events
    let markersSvg = '';
    dailyProjections.forEach(pt => {
      if (pt.events && pt.events.length > 0) {
        const x = scaleX(pt.day);
        const y = scaleY(pt.balance);

        const hasIncome = pt.events.some(e => e.type === 'INCOME' || e.type === 'BORROWING_DISBURSEMENT');
        const hasRepay = pt.events.some(e => e.type === 'LOAN_REPAYMENT');
        const hasEmergency = pt.events.some(e => e.type === 'EMERGENCY_EXPENSE');
        const hasEssential = pt.events.some(e => e.type === 'ESSENTIAL_EXPENSE');

        let color = '#107a56'; // green
        if (hasEmergency) color = '#dc2626'; // red
        else if (hasRepay) color = '#2563eb'; // blue
        else if (hasEssential) color = '#d97706'; // amber
        else if (hasIncome) color = '#059669';

        markersSvg += `
          <g class="chart-event-pin" data-day="${pt.day}" style="cursor:pointer">
            <circle cx="${x}" cy="${y}" r="6" fill="${color}" stroke="#ffffff" stroke-width="2" />
            <circle cx="${x}" cy="${y}" r="10" fill="${color}" fill-opacity="0.2" />
          </g>
        `;
      }
    });

    // CRITICAL DEFICIT MARKER CALLOUT (Pinpointed at peak deficit point)
    let criticalDeficitMarkerSvg = '';
    if (isDeficit && minPt) {
      const peakX = scaleX(minPt.day);
      const peakY = scaleY(minPt.balance);
      const deficitAmount = Math.abs(minPt.balance);
      
      // Calculate specific trajectory risk factor (scale 1.0 to 10.0)
      const trajRF = Math.min(10.0, Math.max(7.5, 7.5 + ((deficitAmount / 20000) * 2.5))).toFixed(1);
      
      // Position callout badge carefully within chart bounds
      const badgeW = 200;
      const badgeH = 44;
      let badgeX = peakX - (badgeW / 2);
      if (badgeX < padding.left) badgeX = padding.left + 5;
      if (badgeX + badgeW > width - padding.right) badgeX = width - padding.right - badgeW - 5;
      
      let badgeY = peakY - badgeH - 14;
      let arrowPoints = `${peakX},${peakY - 2} ${peakX - 6},${peakY - 14} ${peakX + 6},${peakY - 14}`;
      if (badgeY < padding.top) {
        // Place below point if near top
        badgeY = peakY + 14;
        arrowPoints = `${peakX},${peakY + 2} ${peakX - 6},${peakY + 14} ${peakX + 6},${peakY + 14}`;
      }

      criticalDeficitMarkerSvg = `
        <!-- Critical Deficit Marker Group -->
        <g id="critical-deficit-marker" style="cursor: pointer;">
          <!-- Danger Aura Circles -->
          <circle cx="${peakX}" cy="${peakY}" r="16" fill="#ef4444" fill-opacity="0.25">
            <animate attributeName="r" values="10;18;10" dur="2s" repeatCount="indefinite" />
            <animate attributeName="fill-opacity" values="0.35;0.1;0.35" dur="2s" repeatCount="indefinite" />
          </circle>
          <circle cx="${peakX}" cy="${peakY}" r="7" fill="#dc2626" stroke="#ffffff" stroke-width="2.5" />

          <!-- Callout Arrow -->
          <polygon points="${arrowPoints}" fill="#991b1b" />

          <!-- Callout Box -->
          <rect x="${badgeX}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="8" fill="#991b1b" stroke="#ffffff" stroke-width="1.5" filter="drop-shadow(0 4px 10px rgba(0,0,0,0.35))" />
          
          <!-- Badge Header -->
          <text x="${badgeX + 10}" y="${badgeY + 17}" font-size="11" font-weight="800" fill="#ffffff" letter-spacing="0.02em">
            🚨 CRITICAL DEFICIT MARKER
          </text>
          
          <!-- Badge Subtext with Risk Factor -->
          <text x="${badgeX + 10}" y="${badgeY + 32}" font-size="10" font-weight="600" fill="#fecaca">
            Day ${minPt.day}: -₹${deficitAmount.toLocaleString('en-IN')} • RF: ${trajRF}/10
          </text>
        </g>
      `;
    }

    const svg = `
      <svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" style="overflow: visible; font-family: inherit;">
        <defs>
          <linearGradient id="balanceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#107a56" stop-opacity="0.25" />
            <stop offset="100%" stop-color="#107a56" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="deficitAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.4" />
            <stop offset="100%" stop-color="#ef4444" stop-opacity="0.1" />
          </linearGradient>
        </defs>

        <!-- Grid -->
        ${gridLinesSvg}

        <!-- Zero Balance Line (Deficit Boundary) -->
        <line x1="${padding.left}" y1="${zeroY}" x2="${width - padding.right}" y2="${zeroY}" stroke="#dc2626" stroke-width="1.75" stroke-dasharray="4 3" />
        <text x="${width - padding.right + 8}" y="${zeroY + 4}" font-size="10" font-weight="700" fill="#dc2626">₹0 Deficit Line</text>

        <!-- Custom Deficit Threshold (if set) -->
        ${customDeficitThreshold !== 0 ? `
          <line x1="${padding.left}" y1="${customThresholdY}" x2="${width - padding.right}" y2="${customThresholdY}" stroke="#ea580c" stroke-width="1.5" stroke-dasharray="2 2" />
          <text x="${width - padding.right + 8}" y="${customThresholdY + 4}" font-size="9" font-weight="700" fill="#ea580c">Risk Limit (₹${customDeficitThreshold.toLocaleString('en-IN')})</text>
        ` : ''}

        <!-- Protected Reserve Threshold -->
        ${protectedReserve > 0 ? `
          <line x1="${padding.left}" y1="${reserveY}" x2="${width - padding.right}" y2="${reserveY}" stroke="#d97706" stroke-width="1.75" stroke-dasharray="3 3" />
          <text x="${width - padding.right + 8}" y="${reserveY + 4}" font-size="10" font-weight="700" fill="#d97706">Buffer (₹${protectedReserve.toLocaleString('en-IN')})</text>
        ` : ''}

        <!-- Area fill under primary curve -->
        <path d="${areaD}" fill="url(#balanceAreaGrad)" />

        <!-- Shaded Deficit Hazard Zone -->
        ${deficitAreaD ? `<path d="${deficitAreaD}" fill="url(#deficitAreaGrad)" />` : ''}

        <!-- Comparison Trajectory (if any) -->
        ${compPathD ? `
          <path d="${compPathD}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 4" />
        ` : ''}

        <!-- Primary Balance Trajectory Curve -->
        <path d="${pathD}" fill="none" stroke="#107a56" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Event Markers -->
        ${markersSvg}

        <!-- Explicit Critical Deficit Marker -->
        ${criticalDeficitMarkerSvg}

        <!-- Axis Labels -->
        ${yLabelsSvg}
        ${xLabelsSvg}

        <!-- Hover Overlay Target -->
        <rect id="chart-hover-overlay" x="${padding.left}" y="${padding.top}" width="${chartWidth}" height="${chartHeight}" fill="transparent" style="cursor: crosshair;" />
        <g id="chart-hover-marker" style="display: none; pointer-events: none;">
          <line id="hover-line" x1="0" y1="${padding.top}" x2="0" y2="${padding.top + chartHeight}" stroke="#0f172a" stroke-width="1" stroke-dasharray="2 2" />
          <circle id="hover-circle" cx="0" cy="0" r="5" fill="#0f172a" stroke="#ffffff" stroke-width="2" />
        </g>
      </svg>
      <div id="chart-tooltip" style="position: absolute; display: none; background: #0f172a; color: white; padding: 8px 12px; border-radius: 8px; font-size: 12px; pointer-events: none; z-index: 30; box-shadow: 0 4px 12px rgba(0,0,0,0.15); line-height: 1.4; max-width: 240px;"></div>
    `;

    container.innerHTML = svg;

    // Attach interactive hover handler
    const overlay = container.querySelector('#chart-hover-overlay');
    const hoverMarker = container.querySelector('#chart-hover-marker');
    const hoverLine = container.querySelector('#hover-line');
    const hoverCircle = container.querySelector('#hover-circle');
    const tooltip = container.querySelector('#chart-tooltip');

    if (overlay && tooltip) {
      overlay.addEventListener('mousemove', (e) => {
        const rect = overlay.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const normalizedX = mouseX / chartWidth;
        const targetDay = Math.min(horizonDays, Math.max(0, Math.round(normalizedX * horizonDays)));

        const pt = dailyProjections[targetDay] || dailyProjections[dailyProjections.length - 1];
        if (!pt) return;

        const snapX = scaleX(pt.day);
        const snapY = scaleY(pt.balance);

        hoverMarker.style.display = 'block';
        hoverLine.setAttribute('x1', snapX);
        hoverLine.setAttribute('x2', snapX);
        hoverCircle.setAttribute('cx', snapX);
        hoverCircle.setAttribute('cy', snapY);

        let tooltipHtml = `
          <div style="font-weight: 700; margin-bottom: 2px;">Day ${pt.day}</div>
          <div style="font-size: 13px; color: ${pt.balance < 0 ? '#fca5a5' : pt.balance < protectedReserve ? '#fde68a' : '#86efac'}; font-weight: 800;">
            ₹${pt.balance.toLocaleString('en-IN')}
          </div>
        `;

        if (pt.events && pt.events.length > 0) {
          tooltipHtml += `<div style="border-top: 1px solid #334155; margin-top: 4px; padding-top: 4px; font-size: 11px;">`;
          pt.events.forEach(ev => {
            const sign = (ev.type === 'INCOME' || ev.type === 'BORROWING_DISBURSEMENT') ? '+' : '-';
            tooltipHtml += `<div>• ${ev.label}: ${sign}₹${ev.amount.toLocaleString('en-IN')}</div>`;
          });
          tooltipHtml += `</div>`;
        }

        tooltip.innerHTML = tooltipHtml;
        tooltip.style.display = 'block';

        // Position tooltip intelligently inside container bounds
        const containerRect = container.getBoundingClientRect();
        let tipLeft = e.clientX - containerRect.left + 15;
        let tipTop = e.clientY - containerRect.top - 20;

        if (tipLeft + 220 > containerRect.width) {
          tipLeft = tipLeft - 240;
        }

        tooltip.style.left = `${tipLeft}px`;
        tooltip.style.top = `${tipTop}px`;
      });

      overlay.addEventListener('mouseleave', () => {
        hoverMarker.style.display = 'none';
        tooltip.style.display = 'none';
      });
    }
  }

  root.SaathiCharts = {
    renderCashFlowChart
  };
})(typeof window !== 'undefined' ? window : globalThis);
