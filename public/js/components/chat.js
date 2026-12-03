/**
 * Saathi Gemini AI Copilot & Emergency Financial Chat Advisor Component
 * Supports:
 * - Real-time 1-on-1 counseling via Google Gemini API
 * - Built-in Natural Language Deterministic Financial Reasoner (Never gives canned responses)
 * - Live in-app API Key Configurator & Connection Tester
 * - Dynamic Scenario Grounding & Blank Slate Mode
 * - Multi-session chat history persistence
 */
(function(root) {
  'use strict';

  let currentConversationId = null;
  let conversations = [];
  let currentMessages = [];
  let selectedModel = 'gemini-3.5-flash-lite';
  let isLoading = false;
  let linkedScenarioMode = 'none'; // 'none' | 'active' | scenarioId
  let showSettingsModal = false;
  let isDrawerOpen = false;
  let activeDrawerTab = 'history'; // 'history' | 'model' | 'scenario'
  let keyStatus = { configured: false, isGoogleStudioFormat: false, maskedKey: 'None', testMessage: '' };

  const MODELS = [
    { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', badge: 'Active & Verified', desc: 'Google Gemini 3.5 Lite primary model' },
    { id: 'gemini-flash-lite-latest', name: 'Gemini Flash-Lite Latest', badge: 'Latest', desc: 'Latest Gemini Flash Lite' },
    { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', badge: 'Rich', desc: 'Google Gemini 3.5 Flash model' },
    { id: 'gemini-flash-latest', name: 'Gemini Flash Latest', badge: 'Stable', desc: 'Latest release of Gemini Flash' }
  ];

  async function checkKeyStatus() {
    try {
      const res = await fetch('/api/chat/key-status');
      if (res.ok) {
        const json = await res.json();
        keyStatus = json;
      }
    } catch (e) {
      console.warn('Failed to check API key status:', e);
    }
  }

  async function testAndSaveKey() {
    const inputEl = document.getElementById('settings-api-key-input');
    const newKey = (inputEl ? inputEl.value : '').trim();
    const resultBox = document.getElementById('settings-key-result');

    if (!newKey) {
      if (resultBox) {
        resultBox.innerHTML = '<span style="color:#ef4444;">Please paste an API key before testing.</span>';
      }
      return;
    }

    if (resultBox) {
      resultBox.innerHTML = '<span style="color:#2563eb;">Testing key against Google Gemini API...</span>';
    }

    try {
      const res = await fetch('/api/chat/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: newKey })
      });

      if (res.ok) {
        const json = await res.json();
        await checkKeyStatus();
        const testRes = json.testResult || {};
        if (resultBox) {
          if (testRes.valid) {
            resultBox.innerHTML = `<span style="color:#059669; font-weight:700;">✓ Connected! ${testRes.message}</span>`;
            SaathiApp.showToast('Gemini API Key verified and saved!', 'success');
          } else {
            resultBox.innerHTML = `<span style="color:#dc2626; font-weight:600;">⚠️ Key saved, but Google responded: ${escapeHtml(testRes.message || 'Status ' + testRes.status)}.<br><small style="color:var(--text-muted)">The advisor will use Saathi\'s built-in intelligent natural language counselor until a valid key is provided.</small></span>`;
            SaathiApp.showToast('Key saved (offline counselor active)', 'info');
          }
        }
      }
    } catch (err) {
      if (resultBox) {
        resultBox.innerHTML = `<span style="color:#dc2626;">Network error testing key: ${escapeHtml(err.message)}</span>`;
      }
    }
  }

  function toggleSettings(forceState) {
    showSettingsModal = forceState !== undefined ? forceState : !showSettingsModal;
    SaathiApp.renderView();
  }

  async function loadConversations() {
    try {
      const res = await fetch('/api/chat/conversations');
      if (res.ok) {
        const json = await res.json();
        conversations = json.conversations || [];
        if (conversations.length === 0) {
          currentConversationId = null;
          currentMessages = [];
          localStorage.removeItem('saathi_chat_conversations');
        } else if (!currentConversationId || !conversations.some(c => c.id === currentConversationId)) {
          currentConversationId = conversations[0].id;
        }
      }
      await checkKeyStatus();
    } catch (e) {
      console.warn('Failed to load chat conversations from server:', e);
      const local = localStorage.getItem('saathi_chat_conversations');
      if (local) conversations = JSON.parse(local);
    }
  }

  async function clearAllHistory() {
    if (!confirm('Are you sure you want to delete all saved chat sessions? This cannot be undone.')) {
      return;
    }
    try {
      const res = await fetch('/api/chat/conversations/clear-all', { method: 'POST' });
      if (res.ok) {
        conversations = [];
        currentConversationId = null;
        currentMessages = [];
        localStorage.removeItem('saathi_chat_conversations');
        SaathiApp.showToast('All chat history cleared permanently.', 'success');
        SaathiApp.renderView();
      }
    } catch (e) {
      console.error('Error clearing chats:', e);
      SaathiApp.showToast('Failed to clear chats: ' + e.message, 'error');
    }
  }

  async function selectConversation(id) {
    currentConversationId = id;
    isLoading = true;
    SaathiApp.renderView();

    try {
      const res = await fetch(`/api/chat/conversations/${id}`);
      if (res.ok) {
        const json = await res.json();
        currentMessages = json.messages || [];
        if (json.conversation) {
          if (json.conversation.model) {
            selectedModel = json.conversation.model;
          }
          if (json.conversation.scenario_id) {
            linkedScenarioMode = json.conversation.scenario_id;
          }
        }
      }
    } catch (e) {
      console.warn('Failed to fetch conversation messages:', e);
      currentMessages = [];
    } finally {
      isLoading = false;
      SaathiApp.renderView();
      scrollToBottom();
    }
  }

  async function createNewConversation(initialTitle = 'New Advisory Session', startBlank = true) {
    try {
      if (startBlank) {
        linkedScenarioMode = 'none';
      }
      const appState = SaathiApp.getState();
      const scenarioId = linkedScenarioMode !== 'none' && appState.currentScenario ? appState.currentScenario.id : null;

      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: initialTitle,
          model: selectedModel,
          scenarioId
        })
      });

      if (res.ok) {
        const json = await res.json();
        await loadConversations();
        await selectConversation(json.conversation.id);
        SaathiApp.showToast(startBlank ? 'Fresh advisory session started (Blank Slate)' : 'New advisory session started', 'success');
        return json.conversation.id;
      }
    } catch (e) {
      console.warn('Failed to create new conversation:', e);
    }
  }

  async function renameConversation(id, currentTitle) {
    const newTitle = prompt('Rename Advisory Session:', currentTitle);
    if (!newTitle || newTitle.trim() === currentTitle) return;

    try {
      const res = await fetch(`/api/chat/conversations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle.trim() })
      });
      if (res.ok) {
        await loadConversations();
        SaathiApp.showToast('Session renamed', 'success');
        SaathiApp.renderView();
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function deleteConversation(id) {
    if (!confirm('Are you sure you want to permanently delete this chat history session?')) return;

    try {
      const res = await fetch(`/api/chat/conversations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await loadConversations();
        if (currentConversationId === id) {
          currentConversationId = conversations.length > 0 ? conversations[0].id : null;
          if (currentConversationId) {
            await selectConversation(currentConversationId);
          } else {
            currentMessages = [];
          }
        }
        SaathiApp.showToast('Chat history session deleted', 'info');
        SaathiApp.renderView();
      }
    } catch (e) {
      console.error(e);
    }
  }

  function setModel(modelId) {
    selectedModel = modelId;
    SaathiApp.renderView();
  }

  function setLinkedScenario(mode) {
    linkedScenarioMode = mode;
    if (mode === 'none') {
      SaathiApp.showToast('Switched to Blank Slate mode: No old scenario bias', 'info');
    } else {
      SaathiApp.showToast('Scenario context linked to AI advisor', 'success');
    }
    SaathiApp.renderView();
  }

  function unlinkScenario() {
    setLinkedScenario('none');
  }

  function linkActiveScenario() {
    setLinkedScenario('active');
  }

  function getActiveContextData(appState) {
    if (linkedScenarioMode === 'none') return null;

    if (linkedScenarioMode === 'active') {
      return appState.currentScenario || null;
    }

    if (appState.savedScenarios && appState.savedScenarios.length > 0) {
      const found = appState.savedScenarios.find(s => s.id === linkedScenarioMode);
      if (found) return found;
    }

    return appState.currentScenario || null;
  }

  let chatRecognition = null;
  let isChatListening = false;
  let activeSpeechMsgId = null;

  function cleanTextForSpeech(text) {
    if (!text) return '';
    return text
      .replace(/\|[^\n]+\|/g, ' ')
      .replace(/```[\s\S]*?```/g, ' Code snippet omitted. ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/#+\s+([^\n]+)/g, '$1. ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[-*+]\s+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSpeechMsgId) {
      const btn = document.getElementById(`tts-btn-${activeSpeechMsgId}`);
      if (btn) {
        btn.classList.remove('speaking');
        const icon = btn.querySelector('.tts-icon');
        const label = btn.querySelector('.tts-label');
        if (icon) icon.textContent = '🔊';
        if (label) label.textContent = 'Listen';
      }
      activeSpeechMsgId = null;
    }
  }

  function toggleSpeech(msgId, optionalText) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (typeof SaathiApp !== 'undefined' && SaathiApp.showToast) {
        SaathiApp.showToast('Text-to-speech is not supported in this browser.', 'warning');
      }
      return;
    }

    if (activeSpeechMsgId === msgId) {
      stopSpeech();
      return;
    }

    stopSpeech();

    let rawText = optionalText;
    if (!rawText && currentMessages && currentMessages.length) {
      const found = currentMessages.find(m => m.id === msgId);
      if (found) rawText = found.content;
    }

    const spokenText = cleanTextForSpeech(rawText);
    if (!spokenText) return;

    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const inVoice = voices.find(v => v.lang === 'en-IN') || voices.find(v => v.lang.startsWith('en')) || voices[0];
    if (inVoice) {
      utterance.voice = inVoice;
    }

    activeSpeechMsgId = msgId;
    const btn = document.getElementById(`tts-btn-${msgId}`);
    if (btn) {
      btn.classList.add('speaking');
      const icon = btn.querySelector('.tts-icon');
      const label = btn.querySelector('.tts-label');
      if (icon) icon.textContent = '⏹️';
      if (label) label.textContent = 'Stop';
    }

    utterance.onend = function() {
      if (activeSpeechMsgId === msgId) {
        stopSpeech();
      }
    };

    utterance.onerror = function() {
      stopSpeech();
    };

    window.speechSynthesis.speak(utterance);
  }

  function toggleVoiceInput() {
    const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) {
      // Mobile fallback: Open Voice AI modal or focus input for keyboard mic dictation
      if (typeof SaathiVoice !== 'undefined' && SaathiVoice.openModal) {
        SaathiVoice.openModal();
        return;
      }
      const inputEl = document.getElementById('chat-message-input');
      if (inputEl) {
        inputEl.focus();
        if (typeof SaathiApp !== 'undefined' && SaathiApp.showToast) {
          SaathiApp.showToast('Tap your phone keyboard mic 🎙️ to dictate seamlessly.', 'info');
        }
      }
      return;
    }

    const micBtn = document.getElementById('chat-voice-btn');
    const statusEl = document.getElementById('chat-voice-status');
    const inputEl = document.getElementById('chat-message-input');

    if (isChatListening) {
      if (chatRecognition) {
        chatRecognition.stop();
      }
      isChatListening = false;
      if (micBtn) micBtn.classList.remove('listening');
      if (statusEl) statusEl.innerHTML = 'Press <kbd style="background:#f1f5f9; padding:2px 5px; border-radius:4px; border:1px solid #cbd5e1; font-family:inherit;">Enter</kbd> to send or tap 🎙️ to speak';
      return;
    }

    try {
      if (chatRecognition) chatRecognition.abort();
      chatRecognition = new SpeechRecognition();
      chatRecognition.continuous = false;
      chatRecognition.interimResults = true;
      chatRecognition.lang = 'en-IN';

      chatRecognition.onstart = function() {
        isChatListening = true;
        if (micBtn) micBtn.classList.add('listening');
        if (statusEl) statusEl.innerHTML = '<strong style="color: #dc2626; animation: pulse 1s infinite;">🔴 Saathi is listening... Speak your question now (click 🎙️ to finish)</strong>';
      };

      chatRecognition.onresult = function(event) {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        if (inputEl) {
          inputEl.value = final || interim;
          inputEl.scrollTop = inputEl.scrollHeight;
        }
      };

      chatRecognition.onerror = function(event) {
        console.warn('Chat voice error:', event.error);
        isChatListening = false;
        if (micBtn) micBtn.classList.remove('listening');
        if (statusEl) statusEl.textContent = 'Voice capture paused. You can edit your question above.';
      };

      chatRecognition.onend = function() {
        isChatListening = false;
        if (micBtn) micBtn.classList.remove('listening');
        if (statusEl) statusEl.innerHTML = 'Press <kbd style="background:#f1f5f9; padding:2px 5px; border-radius:4px; border:1px solid #cbd5e1; font-family:inherit;">Enter</kbd> to send or tap 🎙️ to speak';
        if (inputEl) inputEl.focus();
      };

      chatRecognition.start();
    } catch (err) {
      console.error('Error starting chat voice:', err);
      isChatListening = false;
      if (micBtn) micBtn.classList.remove('listening');
    }
  }

  async function sendMessage(textToSend) {
    stopSpeech();
    const inputEl = document.getElementById('chat-message-input');
    const message = (textToSend || (inputEl ? inputEl.value : '')).trim();
    if (!message || isLoading) return;

    if (inputEl) inputEl.value = '';

    // If no active conversation, create one
    if (!currentConversationId) {
      const newId = await createNewConversation(message.slice(0, 40) + '...', linkedScenarioMode === 'none');
      if (!newId) return;
    }

    // Optimistically append user message
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: message,
      model: selectedModel,
      created_at: new Date().toISOString()
    };
    currentMessages.push(tempUserMsg);
    isLoading = true;
    SaathiApp.renderView();
    scrollToBottom();

    // Prepare scenario context only if explicitly linked
    const appState = SaathiApp.getState();
    const activeCtx = getActiveContextData(appState);
    const scenarioContext = activeCtx ? {
      id: activeCtx.id,
      title: activeCtx.title,
      category: activeCtx.category,
      emergencyAmount: activeCtx.emergencyAmount,
      deadlineDays: activeCtx.deadlineDays,
      availableSavings: activeCtx.availableSavings,
      protectedReserve: activeCtx.protectedReserve,
      expectedIncome: activeCtx.expectedIncome,
      incomeDay: activeCtx.incomeDay,
      isIncomeUncertain: activeCtx.isIncomeUncertain,
      essentialExpenses: activeCtx.essentialExpenses,
      existingDebts: activeCtx.existingDebts
    } : null;

    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentConversationId,
          message,
          model: selectedModel,
          scenarioContext
        })
      });

      if (res.ok) {
        const json = await res.json();
        if (json.conversationId) {
          currentConversationId = json.conversationId;
        }
        const replyText = json.message || json.reply || json.response || 'Advice received.';
        currentMessages.push({
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          model: json.model || selectedModel,
          created_at: new Date().toISOString()
        });
        SaathiApp.renderView();
        scrollToBottom();
        if (json.isFallback) {
          SaathiApp.showToast('Grounded via Saathi Natural Language Financial Reasoner', 'info');
        } else {
          SaathiApp.showToast('Response generated by Google Gemini API', 'success');
        }
        loadConversations().catch(() => {});
      } else {
        throw new Error('Server returned error status');
      }
    } catch (err) {
      console.error('Chat error:', err);
      currentMessages.push({
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ I encountered an issue connecting to the AI service. Please verify your connection or try again.`,
        model: selectedModel,
        created_at: new Date().toISOString()
      });
      SaathiApp.renderView();
    } finally {
      isLoading = false;
      SaathiApp.renderView();
      scrollToBottom();
    }
  }

  function sendQuickPrompt(promptText) {
    sendMessage(promptText);
  }

  function scrollToBottom() {
    setTimeout(() => {
      const container = document.getElementById('chat-messages-container');
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 50);
  }

  function copyMessageText(btnEl, msgIdOrText) {
    let text = msgIdOrText;
    if (currentMessages && currentMessages.length) {
      const found = currentMessages.find(m => m.id === msgIdOrText);
      if (found) text = found.content;
    }
    navigator.clipboard.writeText(text || '').then(() => {
      const original = btnEl.innerHTML;
      btnEl.innerHTML = '✓ Copied';
      btnEl.style.backgroundColor = '#d1fae5';
      setTimeout(() => {
        btnEl.innerHTML = original;
        btnEl.style.backgroundColor = '';
      }, 2000);
    }).catch(() => {
      if (typeof SaathiApp !== 'undefined' && SaathiApp.showToast) {
        SaathiApp.showToast('Copied to clipboard', 'info');
      }
    });
  }

  function toggleDrawer(forceState, tab) {
    if (tab) {
      activeDrawerTab = tab;
    }
    isDrawerOpen = forceState !== undefined ? forceState : !isDrawerOpen;
    const drawerEl = document.getElementById('chat-control-drawer');
    const backdropEl = document.getElementById('chat-drawer-backdrop');
    if (drawerEl && backdropEl) {
      if (isDrawerOpen) {
        drawerEl.classList.add('open');
        backdropEl.classList.add('open');
        updateDrawerDom();
      } else {
        drawerEl.classList.remove('open');
        backdropEl.classList.remove('open');
      }
    } else {
      SaathiApp.renderView();
    }
  }

  function setDrawerTab(tab) {
    activeDrawerTab = tab;
    updateDrawerDom();
  }

  function updateDrawerDom() {
    const contentEl = document.getElementById('chat-drawer-content-box');
    if (contentEl) {
      const appState = (typeof SaathiApp !== 'undefined' && SaathiApp.getState) ? SaathiApp.getState() : {};
      const activeCtx = getActiveContextData(appState);
      const currentScen = appState.currentScenario;
      const savedScens = appState.savedScenarios || [];
      contentEl.innerHTML = renderDrawerTabContent(activeDrawerTab, activeCtx, currentScen, savedScens);
    }
    document.querySelectorAll('.chat-drawer-tab-btn').forEach(btn => {
      if (btn.dataset.tab === activeDrawerTab) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function renderDrawerTabContent(tab, activeCtx, currentScen, savedScens) {
    if (tab === 'history') {
      return `
        <div style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong style="font-size: 0.88rem; color: #0F172A;">Saved Sessions (${conversations.length})</strong>
            <button class="btn btn-mint btn-sm" onclick="SaathiChat.createNewConversation('New Advisory Session', true); SaathiChat.toggleDrawer(false);" style="font-weight: 700; border-radius: 9999px; padding: 0.35rem 0.75rem;">
              + New Session
            </button>
          </div>

          <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 420px; overflow-y: auto; padding-right: 0.2rem;">
            ${conversations.length === 0 ? `
              <div style="text-align: center; color: #64748B; padding: 2.5rem 1rem; font-size: 0.84rem;">
                <div style="font-size: 2rem; margin-bottom: 0.4rem;">💬</div>
                No saved history yet.<br>Click <strong>+ New Session</strong> to start fresh!
              </div>
            ` : conversations.map(c => `
              <div class="history-item ${c.id === currentConversationId ? 'active' : ''}" 
                   onclick="SaathiChat.selectConversation('${c.id}'); SaathiChat.toggleDrawer(false);"
                   style="padding: 0.75rem 0.9rem; border-radius: 14px; border: 1.5px solid ${c.id === currentConversationId ? '#10B981' : '#E2E8F0'}; background: ${c.id === currentConversationId ? '#ECFDF5' : '#FFFFFF'}; cursor: pointer; transition: all 0.2s ease;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem;">
                  <div style="font-weight: 700; font-size: 0.86rem; color: #0F172A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1;">
                    ${escapeHtml(c.title)}
                  </div>
                  <div style="display: flex; gap: 0.25rem;" onclick="event.stopPropagation()">
                    <button class="btn-icon-subtle" onclick="SaathiChat.renameConversation('${c.id}', '${escapeHtml(c.title).replace(/'/g, "\\'")}')" title="Rename Session" style="padding: 2px 4px; font-size: 0.8rem; border: none; background: transparent; cursor: pointer;">
                      ✏️
                    </button>
                    <button class="btn-icon-subtle" onclick="SaathiChat.deleteConversation('${c.id}')" title="Delete Session" style="padding: 2px 4px; font-size: 0.8rem; border: none; background: transparent; cursor: pointer;">
                      🗑️
                    </button>
                  </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.45rem; font-size: 0.72rem; color: #64748B;">
                  <span>${formatTimestamp(c.updated_at || c.created_at)}</span>
                  <span class="badge" style="background:#F1F5F9; color:#065F46; font-size: 0.65rem; padding: 0.15rem 0.45rem; border-radius: 9999px;">
                    ${c.model ? c.model.replace('models/', '').replace('gemini-', '') : 'flash-lite'}
                  </span>
                </div>
              </div>
            `).join('')}
          </div>

          ${conversations.length > 0 ? `
            <div style="border-top: 1px solid #E2E8F0; padding-top: 0.85rem; margin-top: 0.5rem;">
              <button class="btn btn-danger btn-sm" onclick="SaathiChat.clearAllHistory()" style="width: 100%; border-radius: 10px; font-weight: 700; padding: 0.45rem;">
                🗑️ Clear All Chat History
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (tab === 'model') {
      return `
        <div style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <strong style="font-size: 0.88rem; color: #0F172A;">Select AI Model</strong>
            <p style="font-size: 0.76rem; color: #475569; margin: 0.2rem 0 0.75rem;">
              Powered by live Google Gemini models & deterministic reasoner.
            </p>
          </div>

          <div style="display: flex; flex-direction: column; gap: 0.6rem;">
            ${MODELS.map(m => `
              <div onclick="SaathiChat.setModel('${m.id}')"
                   style="padding: 0.85rem 1rem; border-radius: 14px; border: 1.5px solid ${selectedModel === m.id ? '#10B981' : '#E2E8F0'}; background: ${selectedModel === m.id ? '#ECFDF5' : '#FFFFFF'}; cursor: pointer; transition: all 0.2s ease;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <strong style="font-size: 0.88rem; color: #0F172A;">${escapeHtml(m.name)}</strong>
                  <span class="badge ${selectedModel === m.id ? 'badge-verified' : ''}" style="font-size: 0.68rem; padding: 0.15rem 0.5rem; border-radius: 9999px;">
                    ${selectedModel === m.id ? '✓ Active' : escapeHtml(m.badge)}
                  </span>
                </div>
                <div style="font-size: 0.76rem; color: #475569; margin-top: 0.35rem; line-height: 1.4;">
                  ${escapeHtml(m.desc)}
                </div>
              </div>
            `).join('')}
          </div>

          <!-- API Key Status / Tester -->
          <div style="margin-top: 0.75rem; background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 14px; padding: 0.9rem 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
              <span style="font-size: 0.76rem; font-weight: 700; color: #0F172A;">Google Gemini API Status</span>
              <span class="badge ${keyStatus.configured ? 'badge-verified' : 'badge-confirm'}" style="font-size: 0.65rem;">
                ${keyStatus.configured ? '✓ Online' : 'Active Offline'}
              </span>
            </div>
            <p style="font-size: 0.72rem; color: #64748B; margin: 0 0 0.5rem;">
              Key: ${escapeHtml(keyStatus.maskedKey || 'Configured')}
            </p>
            <div id="settings-key-result" style="font-size: 0.72rem; margin-bottom: 0.45rem;"></div>
            <div style="display: flex; gap: 0.4rem;">
              <input type="password" id="settings-api-key-input" placeholder="Paste custom Gemini API key..." 
                     style="flex: 1; padding: 0.35rem 0.55rem; border-radius: 8px; border: 1.5px solid #CBD5E1; font-size: 0.76rem; background: #FFFFFF;">
              <button class="btn btn-mint btn-sm" onclick="SaathiChat.testAndSaveKey()" style="padding: 0.35rem 0.75rem; font-size: 0.74rem; font-weight: 700;">
                Save
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (tab === 'scenario') {
      return `
        <div style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <strong style="font-size: 0.88rem; color: #0F172A;">Emergency Scenario Context</strong>
            <p style="font-size: 0.76rem; color: #475569; margin: 0.2rem 0 0.75rem;">
              Link scenario numbers to ground AI counsel, or choose Blank Slate.
            </p>
          </div>

          <!-- Blank Slate Option -->
          <div onclick="SaathiChat.setLinkedScenario('none')"
               style="padding: 0.85rem 1rem; border-radius: 14px; border: 1.5px solid ${linkedScenarioMode === 'none' ? '#10B981' : '#E2E8F0'}; background: ${linkedScenarioMode === 'none' ? '#ECFDF5' : '#FFFFFF'}; cursor: pointer; transition: all 0.2s ease;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <strong style="font-size: 0.88rem; color: #0F172A;">⚪ Blank Slate Mode</strong>
              ${linkedScenarioMode === 'none' ? '<span class="badge badge-verified" style="font-size: 0.68rem;">✓ Active</span>' : ''}
            </div>
            <p style="font-size: 0.76rem; color: #475569; margin: 0.35rem 0 0; line-height: 1.4;">
              Fresh topic: AI evaluates questions independently without assuming prior scenario numbers.
            </p>
          </div>

          <!-- Active Assessment Option -->
          ${currentScen ? `
            <div onclick="SaathiChat.setLinkedScenario('active')"
                 style="padding: 0.85rem 1rem; border-radius: 14px; border: 1.5px solid ${linkedScenarioMode === 'active' ? '#10B981' : '#E2E8F0'}; background: ${linkedScenarioMode === 'active' ? '#ECFDF5' : '#FFFFFF'}; cursor: pointer; transition: all 0.2s ease;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong style="font-size: 0.88rem; color: #0F172A;">📋 Current Assessment Plan</strong>
                ${linkedScenarioMode === 'active' ? '<span class="badge badge-verified" style="font-size: 0.68rem;">✓ Linked</span>' : ''}
              </div>
              <p style="font-size: 0.76rem; color: #065F46; font-weight: 700; margin: 0.35rem 0 0.2rem;">
                ${escapeHtml(currentScen.title)} • ₹${Number(currentScen.emergencyAmount).toLocaleString('en-IN')}
              </p>
              <div style="font-size: 0.72rem; color: #64748B;">
                Due in ${currentScen.deadlineDays}d • Savings: ₹${Number(currentScen.availableSavings).toLocaleString('en-IN')}
              </div>
            </div>
          ` : `
            <div style="padding: 0.85rem 1rem; border-radius: 14px; border: 1px dashed #CBD5E1; background: #F8FAFC; font-size: 0.78rem; color: #64748B;">
              No active assessment loaded yet. Fill out the Assessment wizard or pick a demo preset on the dashboard.
            </div>
          `}

          <!-- Saved Scenarios -->
          ${savedScens.length > 0 ? `
            <div>
              <label style="font-size: 0.76rem; font-weight: 700; color: #0F172A; display: block; margin-bottom: 0.35rem;">
                Or Link a Saved Scenario:
              </label>
              <select class="form-control" style="font-size: 0.82rem; padding: 0.4rem 0.75rem; border-radius: 10px;" onchange="SaathiChat.setLinkedScenario(this.value)">
                <option value="none">Choose saved plan...</option>
                ${savedScens.map(s => `
                  <option value="${s.id}" ${linkedScenarioMode === s.id ? 'selected' : ''}>
                    💾 ${escapeHtml(s.title)} (₹${Number(s.emergencyAmount).toLocaleString('en-IN')})
                  </option>
                `).join('')}
              </select>
            </div>
          ` : ''}

          ${activeCtx ? `
            <div style="border-top: 1px solid #E2E8F0; padding-top: 0.85rem; margin-top: 0.5rem;">
              <button class="btn btn-secondary btn-sm" onclick="SaathiChat.unlinkScenario()" style="width: 100%; border-radius: 10px; font-weight: 700;">
                ✖ Detach Scenario (Return to Blank Slate)
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }

    return '';
  }

  function renderChat(appState) {
    if (!appState && typeof SaathiApp !== 'undefined' && SaathiApp.getState) {
      appState = SaathiApp.getState();
    }
    appState = appState || {};
    const activeCtx = getActiveContextData(appState);
    const currentScen = appState.currentScenario;
    const savedScens = appState.savedScenarios || [];

    return `
      <div class="chat-page-container">
        
        <!-- Backdrop for Drawer -->
        <div id="chat-drawer-backdrop" class="chat-drawer-backdrop ${isDrawerOpen ? 'open' : ''}" onclick="SaathiChat.toggleDrawer(false)"></div>

        <!-- Main Chat Workspace Card -->
        <main class="chat-workspace">
          
          <!-- Top Banner: Rich Emerald Green with Top-Right Hamburger -->
          <div class="chat-top-banner">
            <div class="chat-banner-left">
              <div class="chat-banner-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </div>
              <div>
                <h2 class="chat-banner-title">Gemini AI Financial Copilot</h2>
                <p class="chat-banner-subtitle">Ask me anything about emergency expenses, loans, debt relief, or cash-flow</p>
              </div>
            </div>

            <div class="chat-banner-actions">
              <!-- Status Pill: Model -->
              <span class="chat-status-pill" onclick="SaathiChat.toggleDrawer(true, 'model')" title="Click to view or switch model">
                ⚡ ${selectedModel.replace('gemini-', '')}
              </span>

              <!-- Status Pill: Scenario Grounding -->
              <span class="chat-status-pill" onclick="SaathiChat.toggleDrawer(true, 'scenario')" title="Click to view or switch emergency context">
                ${activeCtx ? '🔗 ' + escapeHtml(activeCtx.title.slice(0, 16)) : '⚪ Blank Slate'}
              </span>

              <!-- Top-Right Hamburger Button for History, Model, and Scenario -->
              <button id="chat-hamburger-btn" class="chat-hamburger-btn" onclick="SaathiChat.toggleDrawer()" title="History, Model & Scenario Menu" aria-label="Open Advisory Menu">
                <span></span>
                <span></span>
                <span></span>
              </button>
            </div>
          </div>

          <!-- Slideout Drawer for History, Model, and Scenario -->
          <div id="chat-control-drawer" class="chat-drawer ${isDrawerOpen ? 'open' : ''}">
            <div class="chat-drawer-header">
              <strong style="font-size: 0.95rem; color: #0F172A; display: flex; align-items: center; gap: 0.4rem;">
                <span>⚙️</span> Advisory Control Center
              </strong>
              <button onclick="SaathiChat.toggleDrawer(false)" 
                      style="background: transparent; border: none; font-size: 1.15rem; cursor: pointer; color: #64748B; padding: 4px;"
                      title="Close Drawer">
                ✕
              </button>
            </div>

            <!-- Drawer Tabs -->
            <div class="chat-drawer-tabs">
              <button class="chat-drawer-tab-btn ${activeDrawerTab === 'history' ? 'active' : ''}" data-tab="history" onclick="SaathiChat.setDrawerTab('history')">
                💬 History (${conversations.length})
              </button>
              <button class="chat-drawer-tab-btn ${activeDrawerTab === 'model' ? 'active' : ''}" data-tab="model" onclick="SaathiChat.setDrawerTab('model')">
                🧠 Model
              </button>
              <button class="chat-drawer-tab-btn ${activeDrawerTab === 'scenario' ? 'active' : ''}" data-tab="scenario" onclick="SaathiChat.setDrawerTab('scenario')">
                📋 Scenario
              </button>
            </div>

            <!-- Drawer Content Box -->
            <div id="chat-drawer-content-box" class="chat-drawer-content">
              ${renderDrawerTabContent(activeDrawerTab, activeCtx, currentScen, savedScens)}
            </div>
          </div>

          <!-- Messages Container -->
          <div id="chat-messages-container" style="flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem;">
            ${currentMessages.length === 0 ? renderWelcomeState(activeCtx) : currentMessages.map(renderMessageItem).join('')}
            ${isLoading ? renderTypingIndicator() : ''}
          </div>

          <!-- Bottom Input Bar matching uploaded screenshot -->
          <div class="chat-input-bar">
            
            <div class="chat-input-pill-wrapper">
              <textarea id="chat-message-input" 
                        class="chat-pill-textarea" 
                        rows="1" 
                        placeholder="Type your question here... (or tap 🎙️ to speak)"
                        onkeydown="if(event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); SaathiChat.sendMessage(); }"></textarea>

              <!-- Chat Voice Command Microphone Button -->
              <button id="chat-voice-btn" 
                      class="chat-mic-circle-btn" 
                      onclick="SaathiChat.toggleVoiceInput()" 
                      title="Speak your question (Voice Command)" 
                      type="button">
                🎙️
              </button>

              <!-- Circular Green Send Button -->
              <button class="chat-send-circle-btn" 
                      onclick="SaathiChat.sendMessage()" 
                      title="Send Message" 
                      type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              </button>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; padding: 0 0.5rem; font-size: 0.74rem; color: #475569;">
              <div>
                <span>Context: </span>
                <strong style="color: ${activeCtx ? '#047857' : '#334155'};">
                  ${activeCtx ? `Linked to ${escapeHtml(activeCtx.title)}` : 'Blank Slate (Independent evaluation)'}
                </strong>
              </div>
              <span id="chat-voice-status">Press <kbd style="background:#F1F5F9; padding:2px 6px; border-radius:4px; border:1px solid #CBD5E1; color:#0F172A; font-family:inherit; font-weight:700;">Enter</kbd> to send or tap 🎙️</span>
            </div>
          </div>

        </main>
      </div>
    `;
  }

  function renderWelcomeState(activeCtx) {
    return `
      <div class="chat-welcome-container">
        
        <!-- Large Avatar with Smiley Icon matching uploaded screenshot -->
        <div class="chat-welcome-avatar">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
            <line x1="9" y1="9" x2="9.01" y2="9"></line>
            <line x1="15" y1="9" x2="15.01" y2="9"></line>
          </svg>
        </div>

        <h3 class="chat-welcome-title">Hello! I'm your AI Assistant</h3>
        
        <p class="chat-welcome-desc">
          I can help you model emergency expenses, navigate debt-free alternatives, audit loan traps, and protect your cash buffer.<br>
          Try asking me questions using the suggestions below!
        </p>

        ${activeCtx ? `
          <div style="background: #F0FDF4; border: 1.5px solid #BBF7D0; border-radius: 16px; padding: 0.85rem 1.25rem; text-align: left; margin: 0 auto 1.5rem; max-width: 680px; font-size: 0.84rem; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.08);">
            <div style="color: #064E3B;">
              <strong>🔗 Grounded Context:</strong> ${escapeHtml(activeCtx.title)} • Need: ₹${Number(activeCtx.emergencyAmount).toLocaleString('en-IN')} (${activeCtx.deadlineDays}d) • Buffer: ₹${Number(activeCtx.protectedReserve).toLocaleString('en-IN')}
            </div>
            <button class="btn btn-secondary btn-sm" onclick="SaathiChat.unlinkScenario()" style="padding: 0.2rem 0.55rem; font-size: 0.72rem; border-radius: 9999px;">
              ✖ Detach
            </button>
          </div>
        ` : ''}

        <!-- Horizontal Suggestion Pills matching uploaded screenshot -->
        <div class="chat-chips-row">
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('Draft a formal 14-day payment extension request letter to freeze upcoming dues with zero penalties')">
            <span>📝</span> Draft Extension Request Letter
          </button>
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('Calculate the interest, upfront fees, and true APR on borrowing ₹25,000 for 30 days')">
            <span>🧮</span> Calculate APR & Borrowing Cost
          </button>
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('Explain why draining my emergency reserve cushion is dangerous')">
            <span>🛡️</span> Buffer Protection Guide
          </button>
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('What are the hidden traps in instant loan apps, processing fees, and BNPL?')">
            <span>🔍</span> Audit Loan Traps & Hidden Fees
          </button>
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('My expected income is delayed by 15 days. How do I prioritize bills safely?')">
            <span>⏳</span> Delayed Paycheck Action Plan
          </button>
          <button class="chat-chip" onclick="SaathiChat.sendQuickPrompt('How do I negotiate hospital bill triage or institutional hardship fee waivers in India?')">
            <span>💡</span> Hardship & Fee Waivers
          </button>
        </div>
      </div>
    `;
  }

  function renderMessageItem(msg) {
    const isUser = msg.role === 'user';

    return `
      <div class="message-row ${isUser ? 'user-row' : 'assistant-row'}" style="display: flex; gap: 0.85rem; justify-content: ${isUser ? 'flex-end' : 'flex-start'}; align-items: flex-start;">
        ${!isUser ? `
          <div style="width: 36px; height: 36px; border-radius: 12px; background: linear-gradient(135deg, var(--primary-800), var(--primary-600)); color: white; display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0; box-shadow: 0 2px 8px rgba(15, 79, 56, 0.25);">
            ✨
          </div>
        ` : ''}

        <div class="message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'}" 
             style="max-width: 82%; background: ${isUser ? 'linear-gradient(135deg, var(--primary-800) 0%, var(--primary-700) 100%)' : '#ffffff'}; color: ${isUser ? '#ffffff' : 'var(--text-main)'}; border: 1.5px solid ${isUser ? 'transparent' : 'rgba(226, 232, 240, 0.85)'}; padding: 1.1rem 1.35rem; border-radius: ${isUser ? '20px 20px 4px 20px' : '20px 20px 20px 4px'}; box-shadow: ${isUser ? '0 4px 16px rgba(15, 79, 56, 0.2)' : 'var(--shadow-card)'}; font-size: 0.9rem; line-height: 1.6;">
          
          ${!isUser ? `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; padding-bottom: 0.45rem; border-bottom: 1px solid var(--border-subtle); font-size: 0.74rem; color: var(--text-light);">
              <span style="font-weight: 700; color: var(--primary-800); display: flex; align-items: center; gap: 0.35rem;">
                <span>✨ Saathi AI Copilot</span>
                <span class="badge badge-demo" style="font-size: 0.62rem; padding: 0.1rem 0.4rem;">${msg.model || selectedModel}</span>
              </span>
              <div style="display: flex; gap: 0.4rem; align-items: center;">
                <button id="tts-btn-${msg.id}" 
                        class="tts-btn btn btn-secondary btn-sm" 
                        style="padding: 0.2rem 0.55rem; font-size: 0.72rem; border-radius: var(--radius-full); display: inline-flex; align-items: center; gap: 0.25rem;" 
                        onclick="SaathiChat.toggleSpeech('${msg.id}')" 
                        title="Listen to Saathi read this aloud">
                  <span class="tts-icon">🔊</span>
                  <span class="tts-label">Listen</span>
                </button>
                <button class="btn btn-secondary btn-sm" style="padding: 0.2rem 0.55rem; font-size: 0.72rem; border-radius: var(--radius-full);" onclick="SaathiChat.copyMessageText(this, '${msg.id}')">
                  Copy
                </button>
              </div>
            </div>
          ` : ''}

          <div class="message-content">
            ${isUser ? escapeHtml(msg.content).replace(/\n/g, '<br>') : formatMarkdown(msg.content)}
          </div>

          <div style="text-align: right; margin-top: 0.45rem; font-size: 0.68rem; color: ${isUser ? 'rgba(255,255,255,0.7)' : 'var(--text-light)'};">
            ${formatTimestamp(msg.created_at)}
          </div>
        </div>

        ${isUser ? `
          <div style="width: 36px; height: 36px; border-radius: 12px; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; font-size: 0.88rem; flex-shrink: 0; font-weight: 700; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.2);">
            U
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderTypingIndicator() {
    return `
      <div class="message-row assistant-row" style="display: flex; gap: 0.85rem; align-items: center;">
        <div style="width: 36px; height: 36px; border-radius: 12px; background: linear-gradient(135deg, var(--primary-800), var(--primary-600)); color: white; display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0;">
          ✨
        </div>
        <div style="background: #ffffff; border: 1.5px solid rgba(226, 232, 240, 0.85); padding: 0.85rem 1.35rem; border-radius: 20px 20px 20px 4px; font-size: 0.86rem; color: var(--text-muted); display: flex; align-items: center; gap: 0.5rem; box-shadow: var(--shadow-sm);">
          <span>Saathi AI is formulating tailored counsel...</span>
          <span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--primary-600); animation: pulse 1s infinite;"></span>
        </div>
      </div>
    `;
  }

  // Lightweight Markdown Formatter with styled callouts and tables
  function formatMarkdown(text) {
    if (!text) return '';
    let html = escapeHtml(text);

    // Markdown tables
    html = html.replace(/\|(.+)\|/g, function(match) {
      const cells = match.split('|').filter((_, i, arr) => i > 0 && i < arr.length - 1);
      if (cells.every(c => /^[\s-:]+$/.test(c))) {
        return ''; // delimiter row
      }
      return '<div class="table-row" style="display:flex; justify-content:space-between; border-bottom:1px solid #e2e8f0; padding:4px 0;">' + 
        cells.map(c => `<span style="flex:1; padding:2px 8px;">${c.trim()}</span>`).join('') + '</div>';
    });

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h4 style="font-size: 1.05rem; font-weight: 800; color: var(--primary-900); margin: 0.85rem 0 0.4rem; letter-spacing: -0.01em;">$1</h4>');
    html = html.replace(/^## (.*$)/gim, '<h3 style="font-size: 1.15rem; font-weight: 800; color: var(--primary-900); margin: 1rem 0 0.5rem; letter-spacing: -0.015em;">$1</h3>');

    // Bold & Italic
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Horizontal Rule
    html = html.replace(/^---$/gim, '<hr style="border: 0; border-top: 1px solid var(--border-subtle); margin: 1rem 0;">');

    // Unordered lists
    html = html.replace(/^\s*[-•]\s+(.*)$/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem;">$1</li>');

    // Numbered lists
    html = html.replace(/^\s*(\d+)\.\s+(.*)$/gim, '<li style="margin-left: 1.25rem; margin-bottom: 0.25rem;">$2</li>');

    // Paragraph gaps
    html = html.replace(/\n\n/g, '<div style="margin-bottom: 0.65rem;"></div>');
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  function formatTimestamp(isoStr) {
    if (!isoStr) return '';
    const date = new Date(isoStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    if (typeof window !== 'undefined' && window.escapeHtml) return window.escapeHtml(str);
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function escapeJsQuotes(str) {
    if (!str) return '';
    return String(str).replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  }

  root.SaathiChat = {
    render: renderChat,
    loadConversations,
    selectConversation,
    createNewConversation,
    renameConversation,
    deleteConversation,
    clearAllHistory,
    setModel,
    setLinkedScenario,
    unlinkScenario,
    linkActiveScenario,
    sendMessage,
    sendQuickPrompt,
    copyMessageText,
    toggleVoiceInput,
    toggleSpeech,
    stopSpeech,
    toggleSettings,
    testAndSaveKey,
    toggleDrawer,
    setDrawerTab
  };
})(typeof window !== 'undefined' ? window : globalThis);
