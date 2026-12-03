/**
 * Saathi Financial Digital Twin & Decision Engine (Browser & Node compatible)
 * Deterministic, explainable calculations for emergency money decisions.
 */
(function(root) {
  'use strict';

  // Universal HTML sanitizer accessible to all components
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
  if (typeof window !== 'undefined') {
    window.escapeHtml = escapeHtml;
  }

  function validateFinancialInputs(inputs) {
    const issues = [];
    const missingFields = [];

    if (inputs.emergencyAmount === undefined || inputs.emergencyAmount === null || isNaN(Number(inputs.emergencyAmount))) {
      issues.push('Emergency amount is missing or invalid.');
      missingFields.push('emergencyAmount');
    } else if (Number(inputs.emergencyAmount) <= 0) {
      issues.push('Emergency amount must be greater than zero.');
    }

    if (inputs.availableSavings === undefined || inputs.availableSavings === null || isNaN(Number(inputs.availableSavings))) {
      issues.push('Available savings is missing or invalid.');
      missingFields.push('availableSavings');
    }

    if (inputs.protectedReserve === undefined || inputs.protectedReserve === null || isNaN(Number(inputs.protectedReserve))) {
      issues.push('Protected emergency reserve is missing or invalid.');
      missingFields.push('protectedReserve');
    }

    return {
      isValid: issues.length === 0,
      isSufficient: missingFields.length === 0,
      issues,
      missingFields
    };
  }

  function calculateFundingGap(emergencyAmount, availableSavings, protectedReserve) {
    const emergency = Math.max(0, Number(emergencyAmount) || 0);
    const savings = Math.max(0, Number(availableSavings) || 0);
    const reserve = Math.max(0, Number(protectedReserve) || 0);

    const reserveDeficit = savings < reserve ? reserve - savings : 0;
    const usableSavings = Math.max(0, savings - reserve);
    const coveredBySavings = Math.min(emergency, usableSavings);
    const fundingGap = Math.max(0, emergency - coveredBySavings);

    const savingsRemaining = savings - coveredBySavings;
    const isReserveBreached = savingsRemaining < reserve;

    return {
      emergencyAmount: emergency,
      availableSavings: savings,
      protectedReserve: reserve,
      usableSavings,
      coveredBySavings,
      fundingGap,
      savingsRemaining,
      isReserveBreached,
      reserveDeficit,
      fullyCoveredBySavings: fundingGap === 0,
      partiallyCoveredBySavings: coveredBySavings > 0 && fundingGap > 0
    };
  }

  function calculateResilienceModel(inputs = {}) {
    const emergency = Math.max(0, Number(inputs.emergencyAmount) || 0);
    const savings = Math.max(0, Number(inputs.availableSavings) || 0);
    const reserve = Math.max(0, Number(inputs.protectedReserve) || 0);
    const customThreshold = Number(inputs.customDeficitThreshold) || 0;

    // 1. Usable Liquidity & Direct Safe Cash Allocation
    // Usable savings is liquid cash strictly exceeding the protected reserve cushion
    const usableSavings = Math.max(0, savings - reserve);
    
    // Safe cash contribution covers emergency up to usable savings
    const safeCashContribution = Math.min(emergency, usableSavings);
    
    // Unfunded shortfall gap that cannot be safely covered from cash
    const fundingGap = Math.max(0, emergency - safeCashContribution);
    
    // Remaining savings after safe cash contribution
    const remainingSavings = Math.max(0, savings - safeCashContribution);

    // Buffer Analysis:
    const initialReserveDeficit = Math.max(0, reserve - savings);
    const postEmergencyReserveDeficit = Math.max(0, reserve - remainingSavings);
    const isReservePreserved = remainingSavings >= reserve && reserve > 0;
    const reserveRetentionPct = reserve > 0 
      ? Math.min(100, Math.round((remainingSavings / reserve) * 100))
      : 100;

    // 2. Financial Metrics & Ratios
    const coverageRatio = emergency > 0 ? (safeCashContribution / emergency) : 1;
    const fundingGapRatio = emergency > 0 ? (fundingGap / emergency) : 0;
    const shockMultiplier = savings > 0 ? (emergency / savings) : (emergency > 0 ? 10 : 0);

    // 3. Quantitative Risk Factor (Scale 1.0 to 10.0)
    // Mathematical weights:
    // - Unfunded Gap Severity (40%): Weight 4.0
    // - Reserve Buffer Vulnerability (30%): Weight 3.0
    // - Shock-to-Savings Multiplier (30%): Weight 3.0
    let rawRiskFactor = 1.0;
    if (emergency > 0) {
      const gapComponent = fundingGapRatio * 4.0;
      const reserveComponent = reserve > 0 
        ? (postEmergencyReserveDeficit / reserve) * 3.0 
        : (savings === 0 ? 3.0 : (fundingGap > 0 ? 1.0 : 0.0));
      const shockComponent = Math.min(3.0, (shockMultiplier / 3.0) * 3.0);
      
      rawRiskFactor = 1.0 + gapComponent + reserveComponent + shockComponent;
    }
    const riskFactor = Math.min(10.0, Math.max(1.0, Math.round(rawRiskFactor * 10) / 10));

    // 4. Resilience Health Score (Scale 5 to 100)
    // - Coverage score: up to 40 pts
    // - Buffer retention: up to 35 pts
    // - Shock capacity: up to 25 pts
    let coverageScore = Math.round(coverageRatio * 40);
    let bufferScore = Math.round((reserveRetentionPct / 100) * 35);
    let shockScore = 25;
    if (shockMultiplier > 3.0) shockScore = 0;
    else if (shockMultiplier > 1.5) shockScore = Math.round(12 * (3.0 - shockMultiplier) / 1.5);
    else if (shockMultiplier > 0.8) shockScore = 18;
    else shockScore = 25;

    let resilienceScore = coverageScore + bufferScore + shockScore;

    // Boundary & penalty adjustments:
    if (savings === 0 && emergency > 0) {
      resilienceScore = Math.min(resilienceScore, 15);
    } else if (fundingGap > 0 && usableSavings === 0) {
      resilienceScore = Math.min(resilienceScore, 35);
    }
    if (postEmergencyReserveDeficit > 0 && reserve > 0) {
      resilienceScore -= Math.min(20, Math.round((postEmergencyReserveDeficit / reserve) * 20));
    }

    resilienceScore = Math.max(5, Math.min(100, Math.round(resilienceScore)));

    // 5. Categorization & Explainability
    let riskTier = 'ROBUST';
    let riskLabel = 'Robust Cushion';
    let riskColor = '#10b981';
    let riskBadgeClass = 'badge-verified';
    let riskSeverityDescription = 'Healthy liquidity buffer. Emergency fully absorbed with zero reserve breach.';

    if (riskFactor >= 7.5 || resilienceScore < 40) {
      riskTier = 'CRITICAL';
      riskLabel = 'Critical Deficit Risk';
      riskColor = '#ef4444';
      riskBadgeClass = 'badge-risk';
      riskSeverityDescription = `Severe deficit hazard. Unfunded gap of ₹${fundingGap.toLocaleString('en-IN')} (${Math.round(fundingGapRatio * 100)}%) creates acute borrowing and insolvency risk.`;
    } else if (riskFactor >= 5.0 || resilienceScore < 60) {
      riskTier = 'ELEVATED';
      riskLabel = 'Elevated Deficit Risk';
      riskColor = '#f59e0b';
      riskBadgeClass = 'badge-warning';
      riskSeverityDescription = `High shortfall gap of ₹${fundingGap.toLocaleString('en-IN')}. Reserve cushion is under high pressure; debt bridge required.`;
    } else if (riskFactor >= 2.8 || resilienceScore < 80) {
      riskTier = 'MODERATE';
      riskLabel = 'Moderate Shortfall Risk';
      riskColor = '#06b6d4';
      riskBadgeClass = 'badge-info';
      riskSeverityDescription = `Manageable deficit. Safe cash covers ₹${safeCashContribution.toLocaleString('en-IN')}; minor bridge or hardship extension advised.`;
    }

    const riskDrivers = [];
    if (fundingGap > 0) {
      riskDrivers.push(`₹${fundingGap.toLocaleString('en-IN')} Unfunded Gap (${Math.round(fundingGapRatio * 100)}% of shock)`);
    } else {
      riskDrivers.push('100% Shock Self-Funded');
    }
    if (shockMultiplier > 1.0) {
      riskDrivers.push(`Shock is ${Math.round(shockMultiplier * 10) / 10}x Total Savings`);
    }
    if (isReservePreserved) {
      riskDrivers.push(`₹${reserve.toLocaleString('en-IN')} Buffer Untouched (100% Intact)`);
    } else if (reserve > 0) {
      riskDrivers.push(`Reserve Breached by ₹${postEmergencyReserveDeficit.toLocaleString('en-IN')}`);
    }

    return {
      emergencyAmount: emergency,
      emergency: emergency,
      availableSavings: savings,
      savings: savings,
      protectedReserve: reserve,
      reserve: reserve,
      customThreshold,
      usableSavings,
      safeCashContribution,
      fundingGap,
      remainingSavings,
      initialReserveDeficit,
      postEmergencyReserveDeficit,
      isReservePreserved,
      reserveRetentionPct,
      coverageRatio: Math.round(coverageRatio * 1000) / 1000,
      fundingGapRatio: Math.round(fundingGapRatio * 1000) / 1000,
      shockMultiplier: Math.round(shockMultiplier * 10) / 10,
      riskFactor,
      resilienceScore,
      riskTier,
      riskLabel,
      riskColor,
      riskBadgeClass,
      riskSeverityDescription,
      riskDrivers
    };
  }

  function calculateBorrowingCost(options = {}) {
    const principal = Math.max(0, Number(options.principal) || 0);
    const annualInterestRate = Math.max(0, Number(options.annualInterestRate) || 0);
    const tenureDays = Math.max(1, Number(options.tenureDays) || 30);
    const upfrontFeePercent = Math.max(0, Number(options.upfrontFeePercent) || 0);
    const upfrontFeeFixed = Math.max(0, Number(options.upfrontFeeFixed) || 0);
    const otherCharges = Math.max(0, Number(options.otherCharges) || 0);
    const hasUnknownCosts = Boolean(options.hasUnknownCosts);

    const percentFee = (principal * upfrontFeePercent) / 100;
    const totalUpfrontFees = percentFee + upfrontFeeFixed + otherCharges;
    const netDisbursed = Math.max(0, principal - totalUpfrontFees);

    const interestAmount = (principal * (annualInterestRate / 100) * (tenureDays / 365));
    const totalRepayment = principal + interestAmount;
    const totalTrueCost = totalUpfrontFees + interestAmount;

    const effectiveAnnualRate = principal > 0
      ? ((totalTrueCost / principal) * (365 / tenureDays)) * 100
      : 0;

    return {
      principal,
      annualInterestRate,
      tenureDays,
      upfrontFeePercent,
      upfrontFeeFixed,
      totalUpfrontFees: Math.round(totalUpfrontFees * 100) / 100,
      netDisbursed: Math.round(netDisbursed * 100) / 100,
      interestAmount: Math.round(interestAmount * 100) / 100,
      totalRepayment: Math.round(totalRepayment * 100) / 100,
      totalTrueCost: Math.round(totalTrueCost * 100) / 100,
      effectiveAnnualRate: Math.round(effectiveAnnualRate * 10) / 10,
      hasUnknownCosts,
      repaymentDueDay: Number(options.repaymentDueDay) || tenureDays
    };
  }

  function createCashEvent(day, type, label, amount, metadata = {}) {
    return {
      day: Number(day) || 0,
      type,
      label,
      amount: Math.round(Number(amount) * 100) / 100,
      isUncertain: Boolean(metadata.isUncertain),
      status: metadata.status || 'CONFIRMED',
      originalDay: metadata.originalDay,
      category: metadata.category || 'General'
    };
  }

  function simulateCashFlow({
    initialSavings = 0,
    protectedReserve = 0,
    horizonDays = 30,
    events = [],
    stressTestUncertainIncome = false,
    incomeDelayDays = 0
  }) {
    const startSavings = Math.max(0, Number(initialSavings) || 0);
    const reserve = Math.max(0, Number(protectedReserve) || 0);
    const horizon = Math.min(365, Math.max(1, Number(horizonDays) || 30));

    const processedEvents = [];
    for (const raw of events) {
      let day = Number(raw.day) || 0;
      const amount = Number(raw.amount) || 0;
      if (amount <= 0 && raw.type !== 'NOTE') continue;

      if (raw.type === 'INCOME' && raw.isUncertain && stressTestUncertainIncome) {
        if (incomeDelayDays > 0) {
          day += incomeDelayDays;
        } else {
          continue;
        }
      }

      processedEvents.push({
        ...raw,
        effectiveDay: day
      });
    }

    const eventsByDay = new Map();
    for (let d = 0; d <= horizon; d++) {
      eventsByDay.set(d, []);
    }

    for (const ev of processedEvents) {
      if (ev.effectiveDay >= 0 && ev.effectiveDay <= horizon) {
        eventsByDay.get(ev.effectiveDay).push(ev);
      }
    }

    let runningBalance = startSavings;
    let minBalance = startSavings;
    let minBalanceDay = 0;
    let firstNegativeDay = null;
    let daysInNegative = 0;
    let daysBelowReserve = 0;
    const unaffordableCommitments = [];
    const dailyProjections = [];

    for (let d = 0; d <= horizon; d++) {
      const dayEvents = eventsByDay.get(d) || [];

      const inflows = dayEvents.filter(e => e.type === 'INCOME' || e.type === 'BORROWING_DISBURSEMENT');
      const outflows = dayEvents.filter(e => e.type === 'ESSENTIAL_EXPENSE' || e.type === 'EMERGENCY_EXPENSE' || e.type === 'DEBT_PAYMENT' || e.type === 'LOAN_REPAYMENT');

      const totalInflow = inflows.reduce((sum, e) => sum + e.amount, 0);
      const totalOutflow = outflows.reduce((sum, e) => sum + e.amount, 0);

      const balanceAfterInflows = runningBalance + totalInflow;

      let tempBalance = balanceAfterInflows;
      for (const exp of outflows) {
        if (tempBalance < exp.amount) {
          unaffordableCommitments.push({
            day: d,
            label: exp.label,
            type: exp.type,
            amount: exp.amount,
            availableBeforePayment: Math.max(0, tempBalance),
            shortfall: exp.amount - Math.max(0, tempBalance)
          });
        }
        tempBalance -= exp.amount;
      }

      runningBalance = balanceAfterInflows - totalOutflow;

      if (runningBalance < minBalance) {
        minBalance = runningBalance;
        minBalanceDay = d;
      }

      if (runningBalance < 0) {
        daysInNegative++;
        if (firstNegativeDay === null) {
          firstNegativeDay = d;
        }
      }

      if (runningBalance < reserve) {
        daysBelowReserve++;
      }

      dailyProjections.push({
        day: d,
        balance: Math.round(runningBalance * 100) / 100,
        totalInflow: Math.round(totalInflow * 100) / 100,
        totalOutflow: Math.round(totalOutflow * 100) / 100,
        events: dayEvents,
        isNegative: runningBalance < 0,
        isBelowReserve: runningBalance < reserve
      });
    }

    const repaymentsBeforeIncome = [];
    const incomeEvents = processedEvents.filter(e => e.type === 'INCOME');
    const repaymentEvents = processedEvents.filter(e => e.type === 'LOAN_REPAYMENT');

    if (incomeEvents.length > 0 && repaymentEvents.length > 0) {
      const firstIncomeDay = Math.min(...incomeEvents.map(e => e.effectiveDay));
      for (const rep of repaymentEvents) {
        if (rep.effectiveDay < firstIncomeDay) {
          repaymentsBeforeIncome.push({
            repaymentDay: rep.effectiveDay,
            repaymentAmount: rep.amount,
            firstIncomeDay,
            label: rep.label
          });
        }
      }
    }

    return {
      horizonDays: horizon,
      initialSavings: startSavings,
      protectedReserve: reserve,
      finalBalance: Math.round(runningBalance * 100) / 100,
      minBalance: Math.round(minBalance * 100) / 100,
      minBalanceDay,
      hasNegativeBalance: minBalance < 0,
      firstNegativeDay,
      daysInNegative,
      daysBelowReserve,
      isReservePreserved: daysBelowReserve === 0,
      unaffordableCommitments,
      repaymentsBeforeIncome,
      dailyProjections
    };
  }

  function formatStatusBadge(status) {
    switch (status) {
      case 'VERIFIED_RESOURCE':
        return 'Verified Resource';
      case 'USER_MUST_CONFIRM_ELIGIBILITY':
        return 'User Must Confirm Eligibility';
      case 'REQUEST_NOT_YET_APPROVED':
        return 'Request Not Yet Approved';
      case 'ILLUSTRATIVE_DEMO_ENTRY':
        return 'Illustrative Demo Entry';
      case 'CONFIRMED':
        return 'Confirmed Funds';
      default:
        return 'Unverified';
    }
  }

  function evaluateDecisionOptions(baselineInput = {}) {
    if (!baselineInput) baselineInput = {};
    const {
      emergencyAmount = 0,
      emergencyDeadlineDays = 1,
      availableSavings = 0,
      protectedReserve = 0,
      expectedIncome = 0,
      incomeDay = 15,
      isIncomeUncertain = false,
      essentialExpenses = [],
      existingDebts = [],
      availableAlternatives = [],
      borrowingOptions = []
    } = baselineInput;

    const gapAnalysis = calculateFundingGap(emergencyAmount, availableSavings, protectedReserve);
    const options = [];

    const getStandardEvents = () => {
      const ev = [];
      if (expectedIncome > 0) {
        ev.push(createCashEvent(incomeDay, 'INCOME', 'Expected Income', expectedIncome, {
          isUncertain: isIncomeUncertain
        }));
      }
      for (const exp of essentialExpenses) {
        ev.push(createCashEvent(exp.dueDay, 'ESSENTIAL_EXPENSE', exp.label, exp.amount, {
          category: exp.category || 'Essential'
        }));
      }
      for (const debt of existingDebts) {
        ev.push(createCashEvent(debt.dueDay, 'DEBT_PAYMENT', debt.label, debt.amount, {
          category: 'Debt EMI'
        }));
      }
      return ev;
    };

    // Option 1: Safe Savings Only
    if (gapAnalysis.usableSavings > 0) {
      const safeAmount = Math.min(gapAnalysis.usableSavings, emergencyAmount);
      const isFullCover = safeAmount >= emergencyAmount;
      const simEvents = [
        ...getStandardEvents(),
        createCashEvent(emergencyDeadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Expense (Protected Savings)', safeAmount)
      ];

      const sim30 = simulateCashFlow({
        initialSavings: availableSavings,
        protectedReserve,
        horizonDays: 30,
        events: simEvents
      });

      options.push({
        id: 'opt-safe-savings',
        title: isFullCover ? 'Protected Savings Use (Full Cover)' : 'Protected Savings Contribution',
        category: 'SAVINGS',
        amountCovered: safeAmount,
        fundingGapRemaining: Math.max(0, emergencyAmount - safeAmount),
        totalKnownCost: 0,
        upfrontFees: 0,
        interestCost: 0,
        verificationStatus: 'CONFIRMED',
        statusBadge: 'Zero Debt / Confirmed Funds',
        meetsDeadline: true,
        preservesReserve: sim30.isReservePreserved,
        minProjectedBalance: sim30.minBalance,
        hasNegativeBalance: sim30.hasNegativeBalance,
        unaffordableCommitmentsCount: sim30.unaffordableCommitments.length,
        repaymentsBeforeIncomeCount: 0,
        simulation30: sim30,
        pros: [
          'Zero borrowing costs, zero interest, and zero debt obligations.',
          `Guarantees your ₹${protectedReserve.toLocaleString('en-IN')} emergency buffer is maintained intact.`,
          'Instant liquidity without waiting for third-party approvals or verification.'
        ],
        cons: isFullCover ? [
          'Depletes discretionary liquid savings, reducing short-term non-emergency flexibility.'
        ] : [
          `Leaves a remaining funding gap of ₹${(emergencyAmount - safeAmount).toLocaleString('en-IN')} requiring combination assistance.`
        ]
      });
    }

    // Option 2: Liquidating All Savings (Sacrificing Protected Reserve)
    if (availableSavings > 0 && availableSavings < emergencyAmount && gapAnalysis.usableSavings < availableSavings) {
      const totalSavingsUsed = Math.min(availableSavings, emergencyAmount);
      const simEvents = [
        ...getStandardEvents(),
        createCashEvent(emergencyDeadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Payment (All Savings)', totalSavingsUsed)
      ];

      const sim30 = simulateCashFlow({
        initialSavings: availableSavings,
        protectedReserve,
        horizonDays: 30,
        events: simEvents
      });

      options.push({
        id: 'opt-drain-savings',
        title: 'Full Savings Liquidation (Buffer Sacrificed)',
        category: 'SAVINGS_UNPROTECTED',
        amountCovered: totalSavingsUsed,
        fundingGapRemaining: Math.max(0, emergencyAmount - totalSavingsUsed),
        totalKnownCost: 0,
        upfrontFees: 0,
        interestCost: 0,
        verificationStatus: 'CONFIRMED',
        statusBadge: 'High Vulnerability / Buffer Drained',
        meetsDeadline: true,
        preservesReserve: false,
        minProjectedBalance: sim30.minBalance,
        hasNegativeBalance: sim30.hasNegativeBalance,
        unaffordableCommitmentsCount: sim30.unaffordableCommitments.length,
        repaymentsBeforeIncomeCount: 0,
        simulation30: sim30,
        pros: [
          'Maximizes self-funding without paying external interest or processing fees.',
          'Immediate execution without third-party delay.'
        ],
        cons: [
          `Completely wipes out your ₹${protectedReserve.toLocaleString('en-IN')} emergency cushion.`,
          'Any minor future surprise will cause an immediate financial crisis or bill default.',
          sim30.hasNegativeBalance ? 'Causes upcoming essential expenses to bounce or be unpaid.' : 'Leaves you critically vulnerable to secondary shocks.'
        ]
      });
    }

    // Option 3: Process Non-Loan Alternatives (Extensions, Aid, Employer Advances)
    for (const alt of availableAlternatives) {
      const relief = Math.min(emergencyAmount, Number(alt.estimatedRelief) || 0);
      const timing = Number(alt.timingDays) || 0;
      const meetsDeadline = timing <= emergencyDeadlineDays;

      let simEvents = [...getStandardEvents()];
      const netEmergencyPay = Math.max(0, emergencyAmount - relief);
      if (netEmergencyPay > 0) {
        simEvents.push(createCashEvent(emergencyDeadlineDays, 'EMERGENCY_EXPENSE', `Remaining Expense (${alt.title})`, netEmergencyPay));
      }

      const sim30 = simulateCashFlow({
        initialSavings: availableSavings,
        protectedReserve,
        horizonDays: 30,
        events: simEvents
      });

      options.push({
        id: `alt-${alt.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        title: `${alt.title} (${alt.type})`,
        category: 'ALTERNATIVE',
        amountCovered: relief,
        fundingGapRemaining: Math.max(0, emergencyAmount - relief),
        totalKnownCost: 0,
        upfrontFees: 0,
        interestCost: 0,
        verificationStatus: alt.verificationStatus || 'USER_MUST_CONFIRM_ELIGIBILITY',
        statusBadge: formatStatusBadge(alt.verificationStatus),
        meetsDeadline,
        preservesReserve: sim30.isReservePreserved,
        minProjectedBalance: sim30.minBalance,
        hasNegativeBalance: sim30.hasNegativeBalance,
        unaffordableCommitmentsCount: sim30.unaffordableCommitments.length,
        repaymentsBeforeIncomeCount: 0,
        simulation30: sim30,
        pros: [
          'Zero debt creation and no interest burden.',
          alt.verificationStatus === 'VERIFIED_RESOURCE' 
            ? 'Established, verified support mechanism.' 
            : 'Preserves credit profile and prevents debt spiraling.'
        ],
        cons: [
          alt.verificationStatus === 'REQUEST_NOT_YET_APPROVED' 
            ? 'Request is not yet approved. You must not treat this as confirmed cash.' 
            : alt.verificationStatus === 'USER_MUST_CONFIRM_ELIGIBILITY'
            ? 'Requires active eligibility confirmation and document submission.'
            : 'Processing delays may occur; keep provider updated.',
          !meetsDeadline ? `Turnaround time (${timing} days) is slower than your deadline (${emergencyDeadlineDays} days).` : null
        ].filter(Boolean)
      });
    }

    // Option 4: Hybrid Strategy (Safe Savings + Bridge Borrowing)
    if (gapAnalysis.usableSavings > 0 && gapAnalysis.fundingGap > 0) {
      const safeSavings = gapAnalysis.usableSavings;
      const neededLoan = gapAnalysis.fundingGap;
      const loanCalc = calculateBorrowingCost({
        principal: neededLoan,
        annualInterestRate: 18,
        tenureDays: 30,
        upfrontFeePercent: 1.5,
        upfrontFeeFixed: 100,
        repaymentDueDay: Math.max(incomeDay + 2, 25)
      });

      const simEvents = [
        ...getStandardEvents(),
        createCashEvent(0, 'BORROWING_DISBURSEMENT', 'Micro-Loan Disbursal', loanCalc.netDisbursed),
        createCashEvent(emergencyDeadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Payment (Hybrid Plan)', emergencyAmount),
        createCashEvent(loanCalc.repaymentDueDay, 'LOAN_REPAYMENT', 'Micro-Loan Repayment', loanCalc.totalRepayment)
      ];

      const sim30 = simulateCashFlow({
        initialSavings: availableSavings,
        protectedReserve,
        horizonDays: 30,
        events: simEvents
      });

      options.push({
        id: 'opt-hybrid-balanced',
        title: 'Hybrid Plan: Protected Savings + Mini Bridge Borrowing',
        category: 'HYBRID',
        amountCovered: emergencyAmount,
        fundingGapRemaining: 0,
        totalKnownCost: loanCalc.totalTrueCost,
        upfrontFees: loanCalc.totalUpfrontFees,
        interestCost: loanCalc.interestAmount,
        borrowingPrincipal: loanCalc.principal,
        netDisbursed: loanCalc.netDisbursed,
        totalRepayment: loanCalc.totalRepayment,
        repaymentDueDay: loanCalc.repaymentDueDay,
        verificationStatus: 'USER_MUST_CONFIRM_ELIGIBILITY',
        statusBadge: 'Prudent Hybrid / Minimum Debt',
        meetsDeadline: true,
        preservesReserve: sim30.isReservePreserved,
        minProjectedBalance: sim30.minBalance,
        hasNegativeBalance: sim30.hasNegativeBalance,
        unaffordableCommitmentsCount: sim30.unaffordableCommitments.length,
        repaymentsBeforeIncomeCount: sim30.repaymentsBeforeIncome.length,
        simulation30: sim30,
        pros: [
          `Minimizes new debt by contributing ₹${safeSavings.toLocaleString('en-IN')} of safe savings first.`,
          `Keeps borrowing to only ₹${neededLoan.toLocaleString('en-IN')}, cutting total interest outlay significantly.`,
          `Protects your baseline emergency reserve of ₹${protectedReserve.toLocaleString('en-IN')}.`
        ],
        cons: [
          `Incurs ₹${loanCalc.totalTrueCost.toLocaleString('en-IN')} in combined interest and processing fee.`,
          `Requires scheduled repayment of ₹${loanCalc.totalRepayment.toLocaleString('en-IN')} on Day ${loanCalc.repaymentDueDay}.`
        ]
      });
    }

    // Option 5: External Credit / Loan Options
    for (const b of borrowingOptions) {
      const loanCalc = calculateBorrowingCost({
        principal: b.principal || emergencyAmount,
        annualInterestRate: b.annualInterestRate || 24,
        tenureDays: b.tenureDays || 30,
        upfrontFeePercent: b.upfrontFeePercent || 2,
        upfrontFeeFixed: b.upfrontFeeFixed || 250,
        otherCharges: b.otherCharges || 0,
        repaymentDueDay: b.repaymentDueDay || 28,
        hasUnknownCosts: b.hasUnknownCosts
      });

      const meetsDeadline = (b.disbursalDays || 1) <= emergencyDeadlineDays;
      const simEvents = [
        ...getStandardEvents(),
        createCashEvent(b.disbursalDays || 0, 'BORROWING_DISBURSEMENT', `${b.name} Disbursal`, loanCalc.netDisbursed),
        createCashEvent(emergencyDeadlineDays, 'EMERGENCY_EXPENSE', 'Emergency Payment', emergencyAmount),
        createCashEvent(loanCalc.repaymentDueDay, 'LOAN_REPAYMENT', `${b.name} Repayment`, loanCalc.totalRepayment)
      ];

      const sim30 = simulateCashFlow({
        initialSavings: availableSavings,
        protectedReserve,
        horizonDays: 30,
        events: simEvents
      });

      const isRepaymentBeforeIncome = loanCalc.repaymentDueDay < incomeDay;

      options.push({
        id: `opt-loan-${b.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        title: `${b.name} (Credit / Loan)`,
        category: 'BORROWING',
        amountCovered: Math.min(emergencyAmount, loanCalc.netDisbursed),
        fundingGapRemaining: Math.max(0, emergencyAmount - loanCalc.netDisbursed),
        totalKnownCost: loanCalc.totalTrueCost,
        upfrontFees: loanCalc.totalUpfrontFees,
        interestCost: loanCalc.interestAmount,
        borrowingPrincipal: loanCalc.principal,
        netDisbursed: loanCalc.netDisbursed,
        totalRepayment: loanCalc.totalRepayment,
        repaymentDueDay: loanCalc.repaymentDueDay,
        verificationStatus: b.verificationStatus || 'USER_MUST_CONFIRM_ELIGIBILITY',
        statusBadge: 'External Debt / Known Cost',
        meetsDeadline,
        preservesReserve: sim30.isReservePreserved,
        minProjectedBalance: sim30.minBalance,
        hasNegativeBalance: sim30.hasNegativeBalance,
        unaffordableCommitmentsCount: sim30.unaffordableCommitments.length,
        repaymentsBeforeIncomeCount: isRepaymentBeforeIncome ? 1 : 0,
        simulation30: sim30,
        pros: [
          'Preserves 100% of current cash on hand for immediate buffer.',
          meetsDeadline ? 'Fast disbursal to satisfy urgent emergency deadline.' : 'High coverage amount if approved.'
        ],
        cons: [
          `High cost of capital: ₹${loanCalc.totalTrueCost.toLocaleString('en-IN')} total fees & interest (${loanCalc.effectiveAnnualRate}% APR equiv).`,
          `Upfront fee of ₹${loanCalc.totalUpfrontFees.toLocaleString('en-IN')} deducted immediately from disbursal.`,
          isRepaymentBeforeIncome ? `CRITICAL: Repayment due on Day ${loanCalc.repaymentDueDay} BEFORE expected income arrives on Day ${incomeDay}!` : null,
          sim30.hasNegativeBalance ? `Triggers cash deficit of ₹${Math.abs(sim30.minBalance).toLocaleString('en-IN')} in your projected cash flow.` : null,
          b.hasUnknownCosts ? 'WARNING: Missing key terms or penalty clauses may escalate true cost.' : null
        ].filter(Boolean)
      });
    }

    // Deterministic Scoring
    const scoredOptions = options.map(opt => {
      let score = 100;
      const scoreFactors = [];

      if (!opt.meetsDeadline) {
        score -= 50;
        scoreFactors.push('Fails to meet emergency deadline (-50)');
      } else {
        scoreFactors.push('Meets emergency deadline (+0)');
      }

      // Factor 2: Fully covers emergency funding gap (Crucial for solving emergency)
      if (opt.fundingGapRemaining > 0) {
        const gapRatio = opt.fundingGapRemaining / (emergencyAmount || 1);
        const gapPenalty = Math.round(20 + (gapRatio * 30));
        score -= gapPenalty;
        scoreFactors.push(`Incomplete coverage, unfunded gap remains: ₹${opt.fundingGapRemaining.toLocaleString('en-IN')} (-${gapPenalty})`);
      } else {
        score += 15;
        scoreFactors.push('Completely satisfies 100% of emergency demand (+15)');
      }

      // Factor 3: Total cost
      const costPenalty = Math.min(30, Math.round((opt.totalKnownCost / (emergencyAmount || 1)) * 40));
      if (costPenalty > 0) {
        score -= costPenalty;
        scoreFactors.push(`Known financing cost of ₹${opt.totalKnownCost.toLocaleString('en-IN')} (-${costPenalty})`);
      } else {
        score += 10;
        scoreFactors.push('Zero borrowing or financing cost (+10)');
      }

      // Factor 4: Avoids negative projected balance & essential bill default
      if (opt.hasNegativeBalance) {
        score -= 50;
        scoreFactors.push('Causes projected negative cash flow balance (-50)');
      }
      if (opt.unaffordableCommitmentsCount > 0) {
        score -= (opt.unaffordableCommitmentsCount * 20);
        scoreFactors.push(`Jeopardizes ${opt.unaffordableCommitmentsCount} upcoming essential bill(s) (-${opt.unaffordableCommitmentsCount * 20})`);
      }

      // Factor 5: Preserves emergency reserve
      if (!opt.preservesReserve || opt.category === 'SAVINGS_UNPROTECTED') {
        score -= 35;
        scoreFactors.push('Depletes protected emergency reserve buffer (-35)');
      } else {
        score += 10;
        scoreFactors.push('Preserves protected emergency reserve buffer (+10)');
      }

      if (opt.repaymentsBeforeIncomeCount > 0) {
        score -= 30;
        scoreFactors.push('Repayment due prior to expected income date (-30)');
      }

      if (opt.verificationStatus === 'VERIFIED_RESOURCE' || opt.verificationStatus === 'CONFIRMED') {
        score += 5;
        scoreFactors.push('High reliability: Confirmed funds or verified resource (+5)');
      } else if (opt.verificationStatus === 'REQUEST_NOT_YET_APPROVED') {
        score -= 15;
        scoreFactors.push('Speculative: Request pending approval (-15)');
      } else if (opt.verificationStatus === 'ILLUSTRATIVE_DEMO_ENTRY') {
        score -= 25;
        scoreFactors.push('Demo entry: Requires verification (-25)');
      }

      return {
        ...opt,
        score: Math.max(0, score),
        scoreFactors
      };
    });

    scoredOptions.sort((a, b) => b.score - a.score);

    const rankedOptions = scoredOptions.map((opt, idx) => {
      let tier = 'FEASIBLE';
      let recommendation = 'Recommended Option';

      if (opt.score >= 65 && !opt.hasNegativeBalance && opt.fundingGapRemaining === 0 && opt.preservesReserve && opt.repaymentsBeforeIncomeCount === 0) {
        tier = 'RECOMMENDED';
        recommendation = idx === 0 ? 'Primary Recommendation' : 'Strong Alternative';
      } else if (opt.score >= 35 && !opt.hasNegativeBalance) {
        tier = 'CAUTION';
        recommendation = opt.fundingGapRemaining > 0 
          ? 'Partial Solution (Funding Gap Remains)'
          : !opt.preservesReserve
          ? 'High Vulnerability (Reserve Cushion Sacrificed)'
          : 'Feasible with Precautions';
      } else {
        tier = 'HIGH_RISK';
        recommendation = 'High Risk / Severe Deficit Hazard';
      }

      return {
        ...opt,
        rank: idx + 1,
        tier,
        recommendation
      };
    });

    const safeOptions = rankedOptions.filter(o => o.tier === 'RECOMMENDED' || (o.tier === 'CAUTION' && !o.hasNegativeBalance));
    const noSafeOptionAvailable = safeOptions.length === 0;

    return {
      emergencyAmount,
      emergencyDeadlineDays,
      availableSavings,
      protectedReserve,
      gapAnalysis,
      rankedOptions,
      noSafeOptionAvailable,
      totalOptionsEvaluated: rankedOptions.length,
      recommendedOption: rankedOptions[0] || null
    };
  }

  const SaathiEngine = {
    validateFinancialInputs,
    calculateFundingGap,
    calculateResilienceModel,
    calculateBorrowingCost,
    createCashEvent,
    simulateCashFlow,
    evaluateDecisionOptions,
    formatStatusBadge
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaathiEngine;
  }
  if (typeof window !== 'undefined') {
    window.SaathiEngine = SaathiEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
