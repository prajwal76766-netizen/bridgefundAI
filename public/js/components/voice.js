/**
 * Saathi Voice Command Scenario Creator Component
 * Converts spoken voice / speech transcripts directly into structured financial scenarios.
 * Dual-Engine Support:
 * - Engine 1: Native Web Speech API (Chrome / Safari / Edge)
 * - Engine 2: Mobile MediaRecorder Audio Capture + Gemini Multi-Modal Fallback
 * - Engine 3: One-Tap Scenario Presets & Keyboard Dictation
 */
(function(root) {
  'use strict';

  let recognition = null;
  let isListening = false;
  let mediaRecorder = null;
  let audioChunks = [];
  let isRecordingAudio = false;
  let extractedScenario = null;

  const SAMPLE_PRESETS = [
    {
      label: '🏥 Medical Emergency (₹25,000)',
      text: "I need 25000 rupees for my father's surgery in 3 days. I have 10000 in bank, want to keep 2000 buffer, and salary of 35000 arrives on day 12."
    },
    {
      label: '🛵 Bike Repair & Rent (₹12,000)',
      text: "Urgent bike repair of 12000 rupees due tomorrow. My savings is 4000, keep 1000 reserve, income 22000 arriving in 14 days, also house rent 5000 due day 8."
    },
    {
      label: '🎓 College Semester Fee (₹40,000)',
      text: "College semester fee 40000 rupees due in 5 days. Available savings 15000 with 5000 cushion, salary 45000 on day 10, EMI 2500."
    },
    {
      label: '⚡ Zero Savings Emergency (₹15,000)',
      text: "Immediate home roof leak repair costing 15000 rupees due in 2 days. I have zero savings right now, expecting wage 18000 on day 15."
    }
  ];

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Fast Deterministic Local NLP Fallback Parser
  function parseVoiceTranscript(text) {
    text = (text || '').trim();
    if (!text) return null;

    let emergencyAmount = 10000;
    let deadlineDays = 2;
    let availableSavings = 3000;
    let protectedReserve = 1000;
    let expectedIncome = 25000;
    let incomeDay = 15;
    let isIncomeUncertain = false;
    let category = 'Medical expenses';
    let title = 'Emergency Financial Need';

    const lower = text.toLowerCase();

    // Category detection
    if (lower.includes('medic') || lower.includes('hospital') || lower.includes('doctor') || lower.includes('surgery') || lower.includes('health') || lower.includes('clinic')) {
      category = 'Medical expenses';
      title = 'Voice: Urgent Medical Emergency';
    } else if (lower.includes('college') || lower.includes('fee') || lower.includes('tuition') || lower.includes('exam') || lower.includes('school') || lower.includes('hostel')) {
      category = 'Education and college fees';
      title = 'Voice: College Fee & Tuition Emergency';
    } else if (lower.includes('repair') || lower.includes('bike') || lower.includes('car') || lower.includes('leak') || lower.includes('laptop') || lower.includes('phone') || lower.includes('device')) {
      category = 'Essential repairs';
      title = 'Voice: Essential Repair & Maintenance';
    } else if (lower.includes('travel') || lower.includes('train') || lower.includes('ticket') || lower.includes('flight') || lower.includes('village')) {
      category = 'Urgent travel';
      title = 'Voice: Urgent Travel Expense';
    } else if (lower.includes('rent') || lower.includes('deposit') || lower.includes('landlord')) {
      category = 'Family emergencies';
      title = 'Voice: Urgent Rent & Living Need';
    }

    // Number extraction
    function findNumberInClause(clause) {
      if (!clause) return null;
      const clean = clause.replace(/,/g, '');
      const kMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand)/i);
      if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
      const numMatch = clean.match(/\b\d{3,7}\b/);
      if (numMatch) return parseInt(numMatch[0], 10);
      return null;
    }

    const sentences = lower.split(/[.,;\n]+/);
    sentences.forEach(s => {
      if (s.includes('need') || s.includes('cost') || s.includes('require') || s.includes('emergency') || s.includes('due') || s.includes('bill')) {
        const val = findNumberInClause(s);
        if (val && val >= 500) emergencyAmount = val;
      }
      if (s.includes('saving') || s.includes('bank') || s.includes('in hand') || s.includes('account') || s.includes('have')) {
        if (s.includes('zero') || s.includes('no saving') || s.includes('none')) {
          availableSavings = 0;
        } else {
          const val = findNumberInClause(s);
          if (val !== null && val <= 500000) availableSavings = val;
        }
      }
      if (s.includes('buffer') || s.includes('reserve') || s.includes('cushion') || s.includes('keep') || s.includes('protect')) {
        const val = findNumberInClause(s);
        if (val !== null) protectedReserve = val;
      }
      if (s.includes('salary') || s.includes('income') || s.includes('earning') || s.includes('stipend') || s.includes('wage')) {
        const val = findNumberInClause(s);
        if (val !== null) expectedIncome = val;
      }
      if (s.includes('in ') && s.includes('day')) {
        const dMatch = s.match(/in\s+(\d+)\s+day/);
        if (dMatch) deadlineDays = Math.max(1, parseInt(dMatch[1], 10));
      } else if (s.includes('tomorrow')) {
        deadlineDays = 1;
      }
      if (s.includes('day ') || s.includes('on ')) {
        const payMatch = s.match(/(?:day|on)\s+(\d{1,2})/);
        if (payMatch) incomeDay = Math.min(31, Math.max(1, parseInt(payMatch[1], 10)));
      }
    });

    if (protectedReserve > availableSavings) {
      protectedReserve = Math.round(availableSavings * 0.5);
    }

    return {
      id: `voice-${Date.now()}`,
      title: `${title} (₹${emergencyAmount.toLocaleString('en-IN')})`,
      category: category,
      emergencyAmount: emergencyAmount,
      deadlineDays: deadlineDays,
      availableSavings: availableSavings,
      protectedReserve: protectedReserve,
      expectedIncome: expectedIncome,
      incomeDay: incomeDay,
      isIncomeUncertain: isIncomeUncertain,
      description: text,
      essentialExpenses: [
        { id: 'exp-v1', label: 'Mandatory Monthly Rent & Living', amount: Math.round(expectedIncome * 0.35), dueDay: Math.min(deadlineDays + 5, 10), category: 'Rent' }
      ],
      existingDebts: [
        { id: 'deb-v1', label: 'Two-Wheeler / Device EMI', amount: Math.round(expectedIncome * 0.1), dueDay: Math.min(incomeDay + 2, 20), category: 'EMI' }
      ],
      availableAlternatives: [
        { id: 'alt-v1', title: 'Formal 14-Day Payment Extension Request', type: 'Hardship Waiver', estimatedRelief: Math.round(emergencyAmount * 0.5), verificationStatus: 'REQUEST_NOT_YET_APPROVED', timingDays: 2 }
      ],
      borrowingOptions: [
        { id: 'bor-v1', name: 'Instant Digital App Loan (High APR Trap)', principal: emergencyAmount, termDays: 30, upfrontFeePercent: 3.5, interestRatePercent: 36, requiresReserveDrain: true, isPredatory: true }
      ]
    };
  }

  // Dual-Engine Listening Starter
  function startListening() {
    const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

    if (SpeechRecognition) {
      startWebSpeech(SpeechRecognition);
    } else if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startMediaRecording();
    } else {
      updateMicUI(false);
      updateStatus('💡 Speech API blocked on this connection. Tap your mobile keyboard mic 🎙️ or select a preset below!', 'warning');
    }
  }

  function startWebSpeech(SpeechRecognitionClass) {
    try {
      if (recognition) {
        try { recognition.abort(); } catch (e) {}
      }

      recognition = new SpeechRecognitionClass();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = navigator.language || 'en-IN';

      recognition.onstart = function() {
        isListening = true;
        updateMicUI(true);
        updateStatus('🎙️ Listening... Speak your emergency details naturally now', 'listening');
      };

      recognition.onresult = function(event) {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const text = final || interim;
        if (text) setTranscriptText(text);
      };

      recognition.onerror = function(event) {
        console.warn('Web Speech error:', event.error);
        isListening = false;
        updateMicUI(false);

        // Fallback to MediaRecorder if SpeechRecognition blocked on mobile
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            updateStatus('Switching to mobile audio capture... Tap mic to record voice.', 'idle');
            return;
          }
          updateStatus('⚠️ Mic permission blocked. Tap any quick preset or use your phone keyboard mic 🎙️', 'error');
        } else if (event.error === 'language-not-supported' && recognition.lang !== 'en-US') {
          recognition.lang = 'en-US';
          try { recognition.start(); } catch (e) {}
        } else {
          updateStatus('Voice capture finished. You can edit the text or choose a preset below.', 'idle');
        }
      };

      recognition.onend = function() {
        isListening = false;
        updateMicUI(false);
        const text = getTranscriptText();
        if (text && text.trim().length > 5) {
          processTranscript(text);
        } else {
          updateStatus('Ready! Tap the microphone or select an example preset below.', 'idle');
        }
      };

      recognition.start();
    } catch (e) {
      console.warn('SpeechRecognition start failed, trying MediaRecorder:', e);
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        startMediaRecording();
      } else {
        updateMicUI(false);
        updateStatus('Could not access microphone directly. Tap any preset below or type your scenario.', 'error');
      }
    }
  }

  // Mobile MediaRecorder Audio Fallback
  async function startMediaRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];

      const mimeType = (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm'))
        ? 'audio/webm'
        : ((typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/mp4')) ? 'audio/mp4' : 'audio/ogg');

      mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorder.ondataavailable = function(e) {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async function() {
        stream.getTracks().forEach(t => t.stop());
        isListening = false;
        isRecordingAudio = false;
        updateMicUI(false);
        updateStatus('⚡ Processing recorded voice with Gemini AI...', 'processing');

        if (audioChunks.length === 0) {
          updateStatus('No audio recorded. Tap mic to try again.', 'idle');
          return;
        }

        const audioBlob = new Blob(audioChunks, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = async function() {
          const base64Data = reader.result.split(',')[1];
          try {
            const res = await fetch('/api/parse-voice-scenario', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audio: base64Data, mime_type: mimeType })
            });
            if (res.ok) {
              const data = await res.json();
              if (data.scenario) {
                extractedScenario = data.scenario;
                setTranscriptText(extractedScenario.description || 'Voice audio parsed successfully.');
                renderExtractedPreview(extractedScenario);
                updateStatus('✓ Voice parsed successfully with Gemini AI!', 'success');
                return;
              }
            }
          } catch (err) {
            console.warn('Backend audio parse failed:', err);
          }
          updateStatus('Recorded audio processed. You can review parameters below.', 'idle');
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start();
      isListening = true;
      isRecordingAudio = true;
      updateMicUI(true);
      updateStatus('🔴 Recording your voice... Speak now! Tap mic again when finished', 'listening');
    } catch (err) {
      console.warn('getUserMedia error:', err);
      isListening = false;
      isRecordingAudio = false;
      updateMicUI(false);
      updateStatus('⚠️ Mic permission blocked on mobile. Tap any preset below or use your phone keyboard mic 🎙️', 'error');
    }
  }

  function stopListening() {
    if (isRecordingAudio && mediaRecorder && mediaRecorder.state === 'recording') {
      try { mediaRecorder.stop(); } catch (e) {}
    }
    if (recognition) {
      try { recognition.stop(); } catch (e) {}
    }
    isListening = false;
    isRecordingAudio = false;
    updateMicUI(false);
  }

  function toggleListening() {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }

  // Process transcript with backend Gemini API (or fast local NLP fallback)
  async function processTranscript(text) {
    text = (text || getTranscriptText() || '').trim();
    if (!text || text.length < 4) {
      updateStatus('Please speak or select an example scenario first.', 'warning');
      return;
    }

    updateStatus('⚡ Analyzing voice details & extracting financial parameters...', 'processing');

    let parsed = null;

    try {
      const res = await fetch('/api/parse-voice-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: text })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.scenario && json.scenario.emergencyAmount) {
          parsed = json.scenario;
          parsed.id = parsed.id || `voice-${Date.now()}`;
        }
      }
    } catch (e) {
      console.warn('Server parse failed, using local NLP parser:', e);
    }

    if (!parsed) {
      parsed = parseVoiceTranscript(text);
    }

    extractedScenario = parsed;
    renderExtractedPreview(parsed);
    updateStatus('✓ Emergency parameters extracted. Review below and tap Generate Plan!', 'success');
  }

  function useSamplePreset(idx) {
    const preset = SAMPLE_PRESETS[idx];
    if (!preset) return;
    setTranscriptText(preset.text);
    processTranscript(preset.text);
  }

  // Execute full automated scenario creation
  async function autoCreateScenario() {
    const text = getTranscriptText();
    if (!extractedScenario && text) {
      extractedScenario = parseVoiceTranscript(text);
    }

    if (!extractedScenario) {
      updateStatus('No valid scenario details found. Please speak or pick an example.', 'error');
      return;
    }

    if (typeof SaathiAssessment !== 'undefined' && SaathiAssessment.setDraft) {
      SaathiAssessment.setDraft(extractedScenario);
    }

    const evaluation = SaathiEngine.evaluateDecisionOptions(extractedScenario);
    SaathiApp.setCurrentScenario(extractedScenario, evaluation);

    try {
      if (typeof SaathiScenarios !== 'undefined' && SaathiScenarios.getScenariosList) {
        const list = SaathiScenarios.getScenariosList();
        const existingIdx = list.findIndex(s => s.id === extractedScenario.id);
        const record = {
          id: extractedScenario.id || `scen-${Date.now()}`,
          title: extractedScenario.title,
          category: extractedScenario.category,
          emergencyAmount: extractedScenario.emergencyAmount,
          deadlineDays: extractedScenario.deadlineDays,
          availableSavings: extractedScenario.availableSavings,
          protectedReserve: extractedScenario.protectedReserve,
          expectedIncome: extractedScenario.expectedIncome,
          incomeDay: extractedScenario.incomeDay,
          isIncomeUncertain: extractedScenario.isIncomeUncertain,
          createdAt: new Date().toISOString()
        };
        if (existingIdx >= 0) list[existingIdx] = record;
        else list.unshift(record);
      }
    } catch (e) {
      console.warn('Could not save scenario:', e);
    }

    closeModal();
    SaathiApp.showToast(`Voice scenario "${extractedScenario.title}" created & simulated!`, 'success');
    SaathiApp.navigate('results');
  }

  function fillAssessmentForm() {
    const text = getTranscriptText();
    if (text) {
      extractedScenario = parseVoiceTranscript(text);
    }

    if (!extractedScenario) {
      updateStatus('Please speak or type your emergency details first.', 'error');
      return;
    }

    if (typeof SaathiAssessment !== 'undefined' && SaathiAssessment.setDraft) {
      SaathiAssessment.setDraft(extractedScenario);
      closeModal();
      SaathiApp.showToast('Voice details filled into Assessment draft!', 'info');
      SaathiApp.navigate('assessment');
    }
  }

  function setTranscriptText(text) {
    const input = document.getElementById('voice-transcript-text');
    if (input) input.value = text;
  }

  function getTranscriptText() {
    const input = document.getElementById('voice-transcript-text');
    return input ? input.value : '';
  }

  function updateStatus(msg, type) {
    const statusEl = document.getElementById('voice-status-msg');
    if (!statusEl) return;
    statusEl.innerHTML = msg;
    statusEl.className = `voice-status-bar ${type || 'idle'}`;
  }

  function updateMicUI(listening) {
    const micBtn = document.getElementById('voice-mic-btn');
    const ripple = document.getElementById('voice-ripple-wave');
    const label = document.getElementById('voice-mic-label');

    if (micBtn) {
      if (listening) {
        micBtn.classList.add('listening');
      } else {
        micBtn.classList.remove('listening');
      }
    }

    if (ripple) {
      ripple.style.display = listening ? 'block' : 'none';
    }

    if (label) {
      label.textContent = listening ? 'Listening... Tap to Stop' : 'Tap to Speak Scenario';
      label.style.color = listening ? '#DC2626' : 'var(--text-main)';
    }
  }

  function renderExtractedPreview(scenario) {
    const container = document.getElementById('voice-extracted-preview');
    if (!container) return;

    container.innerHTML = `
      <div style="background: #F0FDF4; border: 1.5px solid #86EFAC; border-radius: 18px; padding: 1.15rem; margin-top: 1.15rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; flex-wrap: wrap; gap: 0.35rem;">
          <span class="badge badge-verified" style="font-size: 0.76rem; font-weight: 800;">✓ AI Parameters Extracted</span>
          <span style="font-size: 0.78rem; font-weight: 700; color: #047857;">${escapeHtml(scenario.category)}</span>
        </div>

        <h4 style="font-size: 1.08rem; font-weight: 800; color: #064E3B; margin: 0 0 0.65rem 0;">
          ${escapeHtml(scenario.title)}
        </h4>

        <!-- Key Parameter Tiles -->
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.55rem; margin-bottom: 0.85rem; font-size: 0.8rem;">
          <div style="background: #FFFFFF; padding: 0.55rem 0.75rem; border-radius: 10px; border: 1px solid #E2E8F0;">
            <span style="color: #64748B; display: block; font-size: 0.7rem; text-transform: uppercase; font-weight: 700;">Emergency Need:</span>
            <strong style="color: #DC2626; font-size: 1rem;">₹${Number(scenario.emergencyAmount).toLocaleString('en-IN')}</strong>
            <span style="font-size: 0.72rem; color: #64748B;"> (${scenario.deadlineDays}d deadline)</span>
          </div>
          <div style="background: #FFFFFF; padding: 0.55rem 0.75rem; border-radius: 10px; border: 1px solid #E2E8F0;">
            <span style="color: #64748B; display: block; font-size: 0.7rem; text-transform: uppercase; font-weight: 700;">Safe Usable Savings:</span>
            <strong style="color: #047857; font-size: 1rem;">₹${Math.max(0, scenario.availableSavings - scenario.protectedReserve).toLocaleString('en-IN')}</strong>
            <span style="font-size: 0.72rem; color: #64748B;"> (₹${scenario.protectedReserve} reserve)</span>
          </div>
        </div>

        <!-- Action Buttons -->
        <div style="display: flex; gap: 0.5rem; flex-direction: column;">
          <button class="btn btn-primary" onclick="SaathiVoice.autoCreateScenario()" style="width: 100%; min-height: 48px; border-radius: 999px; font-weight: 800; font-size: 0.92rem; justify-content: center; box-shadow: 0 4px 14px rgba(4, 120, 87, 0.35);">
            ⚡ Generate Decision Plan & Rankings →
          </button>
          <button class="btn btn-secondary btn-sm" onclick="SaathiVoice.fillAssessmentForm()" style="width: 100%; border-radius: 999px; font-weight: 600; justify-content: center; background: #FFFFFF;">
            ✏️ Fine-tune in Assessment Wizard
          </button>
        </div>
      </div>
    `;
    container.style.display = 'block';
  }

  function openModal() {
    let modal = document.getElementById('voice-scenario-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'voice-scenario-modal';
      modal.innerHTML = renderModalHtml();
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    // Reset state - NO setTimeout auto-start! Wait for user tap to avoid mobile browser rejection
    extractedScenario = null;
    isListening = false;
    isRecordingAudio = false;
    updateMicUI(false);
    updateStatus('Ready! Tap the microphone button or choose an example below.', 'idle');
    const preview = document.getElementById('voice-extracted-preview');
    if (preview) preview.style.display = 'none';
  }

  function closeModal() {
    stopListening();
    const modal = document.getElementById('voice-scenario-modal');
    if (modal) {
      modal.style.display = 'none';
    }
    document.body.style.overflow = '';
  }

  function renderModalHtml() {
    return `
      <div class="voice-modal-backdrop" onclick="if(event.target === this) SaathiVoice.closeModal()">
        <div class="voice-modal-content" style="border-radius: 24px; padding: 1.5rem 1.25rem;">
          
          <!-- Header -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <div>
              <div style="display: inline-flex; align-items: center; gap: 0.4rem; background: rgba(16, 185, 129, 0.12); color: #059669; font-size: 0.76rem; font-weight: 800; padding: 0.25rem 0.65rem; border-radius: 999px; margin-bottom: 0.35rem;">
                <span>🎙️</span> AI Voice Scenario Creator
              </div>
              <h2 style="font-size: 1.35rem; font-weight: 800; color: var(--text-main); margin: 0; letter-spacing: -0.02em;">
                Speak Your Emergency
              </h2>
              <p style="font-size: 0.82rem; color: var(--text-muted); margin: 0.2rem 0 0 0; line-height: 1.45;">
                Speak your expense, savings, and timeline naturally. Voice AI parses parameters automatically.
              </p>
            </div>
            <button onclick="SaathiVoice.closeModal()" style="background: #F1F5F9; border: none; font-size: 1.25rem; color: #64748B; cursor: pointer; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; line-height: 1;" title="Close">
              ✕
            </button>
          </div>

          <!-- Mic Visualization Hero -->
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 1.5rem 1rem; background: linear-gradient(180deg, rgba(240, 253, 244, 0.8) 0%, #FFFFFF 100%); border-radius: 20px; border: 1.5px solid #BBF7D0; margin-bottom: 1.15rem; position: relative;">
            
            <div id="voice-ripple-wave" style="position: absolute; width: 120px; height: 120px; border-radius: 50%; background: rgba(239, 68, 68, 0.2); animation: pulse 1.4s infinite; pointer-events: none; display: none;"></div>

            <button id="voice-mic-btn" class="voice-mic-button" onclick="SaathiVoice.toggleListening()" style="width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: none; background: #047857; color: #FFFFFF; box-shadow: 0 8px 24px rgba(4, 120, 87, 0.35); cursor: pointer; transition: transform 0.2s ease;" title="Tap to Start/Stop Speaking">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
                <line x1="8" y1="22" x2="16" y2="22"></line>
              </svg>
            </button>

            <div id="voice-mic-label" style="font-weight: 800; font-size: 0.92rem; color: var(--text-main); margin-top: 0.75rem;">
              Tap to Speak Scenario
            </div>
            <div id="voice-status-msg" class="voice-status-bar idle" style="margin-top: 0.45rem; font-size: 0.8rem; text-align: center; max-width: 90%;">
              Ready! Tap the microphone to begin speaking.
            </div>
          </div>

          <!-- Presets bar: 1-Tap quick presets -->
          <div style="margin-bottom: 1rem;">
            <div style="font-size: 0.76rem; font-weight: 700; color: var(--text-muted); margin-bottom: 0.45rem; text-transform: uppercase; letter-spacing: 0.04em;">
              ⚡ Quick Voice Presets (Tap to Test):
            </div>
            <div style="display: flex; gap: 0.4rem; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 0.4rem; scrollbar-width: none;">
              ${SAMPLE_PRESETS.map((p, idx) => `
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  onclick="SaathiVoice.useSamplePreset(${idx})"
                  style="white-space: nowrap; border-radius: 999px; font-size: 0.78rem; font-weight: 700; padding: 0.45rem 0.85rem; background: #F8FAFC; border: 1px solid #E2E8F0;"
                >
                  ${escapeHtml(p.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Transcript Textarea with Keyboard Mic Tip -->
          <div style="margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
              <label class="form-label" style="font-weight: 700; font-size: 0.82rem; margin: 0;">Spoken Story / Notes:</label>
              <span style="font-size: 0.72rem; color: #047857; font-weight: 700;">💡 Use keyboard 🎙️ mic anytime</span>
            </div>
            <textarea
              id="voice-transcript-text"
              class="form-control"
              rows="3"
              placeholder="e.g. Need 25000 for father's hospital bill due in 3 days. Available savings 10000 with 2000 buffer, salary 35000 arriving day 12..."
              style="font-size: 16px; border-radius: 14px; padding: 0.75rem; line-height: 1.5;"
            ></textarea>
          </div>

          <!-- Analyze / Process CTA Button -->
          <button
            type="button"
            class="btn btn-mint"
            onclick="SaathiVoice.autoCreateScenario()"
            style="width: 100%; min-height: 48px; font-weight: 800; font-size: 0.95rem; border-radius: 999px; justify-content: center; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);"
          >
            ✨ Convert to Scenario & Generate Decision Plan →
          </button>

          <!-- Extracted Preview Container -->
          <div id="voice-extracted-preview" style="display: none;"></div>

        </div>
      </div>
    `;
  }

  root.SaathiVoice = {
    openModal,
    closeModal,
    toggleListening,
    startListening,
    stopListening,
    autoCreateScenario,
    fillAssessmentForm,
    useSamplePreset,
    parseVoiceTranscript
  };
  if (typeof window !== 'undefined') window.SaathiVoice = root.SaathiVoice;
  if (typeof globalThis !== 'undefined') globalThis.SaathiVoice = root.SaathiVoice;
})(typeof window !== 'undefined' ? window : globalThis);
