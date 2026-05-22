/* ==========================================================================
   JOBFLOW AUTO - LÓGICA E INTEGRAÇÃO DO FRONTEND DASHBOARD (VANILLA JS ES6)
   ========================================================================== */

// Estado Global da Aplicação
const state = {
  jobs: [],
  settings: {
    fullName: '',
    email: '',
    linkedIn: '',
    resumePath: '',
    keywords: [],
    isRemote: true
  },
  history: [],
  botStatus: 'idle', // 'idle', 'scraping', 'applying'
  currentTab: 'dashboard',
  currentFilter: 'all',
  searchQuery: ''
};

// Configurações e Cabeçalhos Dinâmicos das Abas
const tabMetadata = {
  dashboard: {
    title: 'Painel Geral',
    desc: 'Monitore a captação de vagas e configure suas automações.'
  },
  jobs: {
    title: 'Vagas Capturadas',
    desc: 'Pesquise, filtre e aplique candidaturas automatizadas.'
  },
  console: {
    title: 'Console de Automação',
    desc: 'Acompanhe as ações do motor Playwright em tempo real.'
  },
  settings: {
    title: 'Configurações de Automação',
    desc: 'Defina seus dados para preenchimento de formulários e chaves de busca.'
  },
  history: {
    title: 'Histórico de Atividades',
    desc: 'Linha do tempo das ações executadas pelo sistema.'
  }
};

// === INICIALIZAÇÃO ===
document.addEventListener('DOMContentLoaded', async () => {
  setupNavigation();
  setupTheme();
  setupEventSource();
  
  // Carrega os dados iniciais das APIs REST
  await refreshAllData();
  
  setupSearchAndFilters();
  setupSettingsForm();
  setupKeywordActions();
  setupGeneralActions();
  
  // Consulta de status inicial do bot
  checkBotStatus();
  setInterval(checkBotStatus, 4000); // Polling leve a cada 4s apenas para checar status de repouso
});

// Atualiza Vagas, Histórico e Configurações
async function refreshAllData() {
  await Promise.all([
    fetchSettings(),
    fetchJobs(),
    fetchHistory()
  ]);
}

// === API CLIENT: OPERAÇÕES REST ===

// Obter configurações do backend
async function fetchSettings() {
  try {
    const response = await fetch('/api/settings');
    const data = await response.json();
    state.settings = data;
    populateSettingsForm();
    renderKeywords();
  } catch (error) {
    console.error('Erro ao buscar configurações:', error);
  }
}

// Obter todas as vagas do banco
async function fetchJobs() {
  try {
    const response = await fetch('/api/jobs');
    const data = await response.json();
    state.jobs = data;
    renderStats();
    renderJobsGrid();
    renderRecentJobs();
  } catch (error) {
    console.error('Erro ao buscar vagas:', error);
  }
}

// Obter histórico de atividades
async function fetchHistory() {
  try {
    const response = await fetch('/api/history');
    const data = await response.json();
    state.history = data;
    renderHistoryTimeline();
  } catch (error) {
    console.error('Erro ao buscar histórico:', error);
  }
}

// Alternar favorita
async function toggleFavorite(jobId) {
  try {
    const response = await fetch(`/api/jobs/${jobId}/favorite`, { method: 'POST' });
    if (response.ok) {
      await fetchJobs();
      await fetchHistory();
    }
  } catch (error) {
    console.error('Erro ao alternar favorita:', error);
  }
}

// Chamar raspagem do Bot
async function triggerScraper() {
  try {
    const response = await fetch('/api/bot/scrape', { method: 'POST' });
    if (response.ok) {
      switchTab('console');
      updateBotUIState('scraping');
    } else {
      const err = await response.json();
      alert(`Aviso: ${err.error}`);
    }
  } catch (error) {
    console.error('Erro ao acionar varredura do bot:', error);
  }
}

// Chamar candidatura automatizada do Bot
async function triggerAutoApply(jobId) {
  try {
    const response = await fetch(`/api/bot/apply/${jobId}`, { method: 'POST' });
    if (response.ok) {
      switchTab('console');
      updateBotUIState('applying');
    } else {
      const err = await response.json();
      alert(`Aviso: ${err.error}`);
    }
  } catch (error) {
    console.error('Erro ao acionar auto-apply do bot:', error);
  }
}

// Chamar candidatura automatizada em lote do Bot
async function triggerAutoApplyAll() {
  try {
    const response = await fetch('/api/bot/apply-all', { method: 'POST' });
    if (response.ok) {
      switchTab('console');
      updateBotUIState('applying');
    } else {
      const err = await response.json();
      alert(`Aviso: ${err.error}`);
    }
  } catch (error) {
    console.error('Erro ao acionar auto-apply em lote do bot:', error);
  }
}

// Consultar o status atual do bot em memória
async function checkBotStatus() {
  try {
    const response = await fetch('/api/bot/status');
    const data = await response.json();
    if (data && data.status) {
      updateBotUIState(data.status);
    }
  } catch (error) {
    console.error('Erro ao verificar status do bot:', error);
  }
}

// === EVENT SOURCE (SSE) PARA LOGS EM TEMPO REAL ===
function setupEventSource() {
  const source = new EventSource('/api/bot/logs');
  
  const miniConsole = document.getElementById('miniConsole');
  const fullConsole = document.getElementById('fullConsole');
  
  source.onmessage = (event) => {
    const log = JSON.parse(event.data);
    const formattedLine = createLogLine(log);
    
    // Insere no mini console (Dashboard) e console principal
    miniConsole.appendChild(formattedLine.cloneNode(true));
    fullConsole.appendChild(formattedLine);
    
    // Auto-scroll para acompanhar novos logs
    miniConsole.scrollTop = miniConsole.scrollHeight;
    fullConsole.scrollTop = fullConsole.scrollHeight;
    
    // Detecção inteligente de fim de processos por string de logs
    if (log.message.includes('FIM DO PROCESSO') || log.message.includes('FINALIZADO') || log.message.includes('CONCLUÍDA COM SUCESSO')) {
      refreshAllData();
      updateBotUIState('idle');
    }
  };

  source.onerror = (err) => {
    console.error('Conexão com servidor de logs perdida. Tentando reconectar...');
  };
}

function createLogLine(log) {
  const line = document.createElement('div');
  line.className = `console-line ${log.type}`;
  
  const time = new Date(log.timestamp).toLocaleTimeString();
  line.innerHTML = `<span style="color: var(--text-muted)">[${time}]</span> ${log.message}`;
  
  return line;
}

// === RENDERIZAÇÃO DA UI ===

// Exibir estatísticas gerais no dashboard
function renderStats() {
  const total = state.jobs.length;
  const favorites = state.jobs.filter(j => j.isFavorite).length;
  const applied = state.jobs.filter(j => j.status === 'Applied').length;
  
  document.getElementById('statTotalJobs').textContent = total;
  document.getElementById('statFavorites').textContent = favorites;
  document.getElementById('statApplied').textContent = applied;
  
  const rate = total > 0 ? Math.round((applied / total) * 100) : 0;
  document.getElementById('statApplyRate').textContent = `Taxa de candidatura: ${rate}%`;
}

// Exibir lista de vagas no grid principal
function renderJobsGrid() {
  const grid = document.getElementById('jobsGrid');
  const emptyState = document.getElementById('jobsEmptyState');
  grid.innerHTML = '';
  
  // Aplica filtros de busca e categoria
  const filteredJobs = state.jobs.filter(job => {
    const matchesSearch = 
      job.title.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      job.location.toLowerCase().includes(state.searchQuery.toLowerCase());
      
    let matchesCategory = true;
    if (state.currentFilter === 'favorites') {
      matchesCategory = job.isFavorite;
    } else if (state.currentFilter === 'applied') {
      matchesCategory = job.status === 'Applied';
    } else if (state.currentFilter === 'found') {
      matchesCategory = job.status === 'Found';
    }
    
    return matchesSearch && matchesCategory;
  });
  
  if (filteredJobs.length === 0) {
    grid.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  filteredJobs.forEach(job => {
    const card = document.createElement('div');
    card.className = 'job-card';
    
    // Mapeamento de badges por status da vaga
    let statusBadge = '';
    if (job.status === 'Applied') {
      statusBadge = '<span class="badge badge-success">Candidatado</span>';
    } else if (job.status === 'Failed') {
      statusBadge = '<span class="badge badge-danger">Falhou</span>';
    } else {
      statusBadge = '<span class="badge badge-info">Disponível</span>';
    }
    
    const isSandbox = job.source === 'Sandbox Board' || job.id.startsWith('sandbox');
    const isFavorite = job.isFavorite ? 'favorited' : '';
    
    // Tagging inteligente
    const titleLower = job.title.toLowerCase();
    const tagJunior = titleLower.includes('junior') || titleLower.includes('jr') ? '<span class="job-tag junior">Júnior</span>' : '';
    const tagEstagio = titleLower.includes('estágio') || titleLower.includes('estagio') || titleLower.includes('intern') ? '<span class="job-tag estagio">Estágio</span>' : '';
    const tagRemote = job.location.toLowerCase().includes('remoto') || job.location.toLowerCase().includes('remote') ? '<span class="job-tag remote">Remoto</span>' : '';

    card.innerHTML = `
      <div class="job-card-header">
        <span class="job-card-source">${job.source}</span>
        <div style="display: flex; gap: 8px; align-items: center;">
          ${statusBadge}
          <button class="job-card-favorite-btn ${isFavorite}" onclick="handleFavoriteClick('${job.id}')" title="Favoritar">
            <svg viewBox="0 0 24 24" fill="${job.isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
      </div>
      
      <h3 class="job-card-title">${job.title}</h3>
      <div class="job-card-company">${job.company}</div>
      
      <div class="job-card-details">
        <div class="job-detail-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>${job.location}</span>
        </div>
        <div class="job-detail-row">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>Capturada em: ${new Date(job.dateFound).toLocaleDateString()}</span>
        </div>
        <div class="job-tag-group">
          ${tagJunior}
          ${tagEstagio}
          ${tagRemote}
        </div>
      </div>
      
      <div class="job-card-actions">
        <a class="btn btn-secondary btn-sm" href="${job.url}" target="_blank">Acessar Link</a>
        ${
          job.status === 'Applied' && isSandbox
            ? `<button class="btn btn-primary btn-sm" style="background-color: var(--color-success); box-shadow: none;" onclick="openScreenshotModal('${job.id}')">Ver Comprovante</button>`
            : `<button class="btn btn-primary btn-sm" onclick="handleApplyClick('${job.id}')">${isSandbox ? 'Candidatar-se' : 'Visualizar Auto'}</button>`
        }
      </div>
    `;
    grid.appendChild(card);
  });
}

// Exibir lista compacta de vagas recentes (Dashboard)
function renderRecentJobs() {
  const container = document.getElementById('recentJobList');
  container.innerHTML = '';
  
  const recents = state.jobs.slice(0, 4);
  
  if (recents.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-muted); font-size: 14px; padding: 20px;">Nenhuma vaga no momento.</p>';
    return;
  }
  
  recents.forEach(job => {
    const item = document.createElement('div');
    item.className = 'job-item-compact';
    item.innerHTML = `
      <div class="job-compact-info">
        <span class="job-compact-title">${job.title}</span>
        <span class="job-compact-company">${job.company}</span>
        <span class="job-compact-source">${job.source}</span>
      </div>
      <button class="btn btn-secondary btn-sm" onclick="switchTab('jobs')">Visualizar</button>
    `;
    container.appendChild(item);
  });
}

// Exibir histórico em timeline
function renderHistoryTimeline() {
  const container = document.getElementById('historyTimeline');
  const emptyState = document.getElementById('historyEmptyState');
  container.innerHTML = '';
  
  if (state.history.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  state.history.forEach(item => {
    const div = document.createElement('div');
    
    // Mapeia classes por tipo de ação
    let categoryClass = 'sistema';
    if (item.action.toLowerCase().includes('candidatura')) categoryClass = 'candidatura';
    if (item.action.toLowerCase().includes('favorito')) categoryClass = 'favorito';
    
    div.className = `history-item ${categoryClass}`;
    
    const time = new Date(item.timestamp).toLocaleString();
    
    div.innerHTML = `
      <span class="history-time">${time}</span>
      <span class="history-title">${item.action}</span>
      <span class="history-desc">${item.jobTitle ? `Vaga: <strong>${item.jobTitle}</strong> (${item.company})` : 'Ação de sistema'}</span>
    `;
    container.appendChild(div);
  });
}

// === CONTROLE DE ESTADOS DO BOT E TEMA ===

// Atualiza a visualização com base no estado do bot
function updateBotUIState(botStatus) {
  state.botStatus = botStatus;
  
  const pulse = document.getElementById('botStatusPulse');
  const label = document.getElementById('botStatusText');
  const consoleStatus = document.getElementById('consoleBotStatus');
  
  pulse.className = 'status-pulse';
  
  if (botStatus === 'scraping') {
    pulse.classList.add('scraping');
    label.textContent = 'Bot: Varrendo Vagas...';
    consoleStatus.textContent = 'Buscando Vagas...';
    setButtonsDisabledState(true);
  } else if (botStatus === 'applying') {
    pulse.classList.add('applying');
    label.textContent = 'Bot: Candidatando...';
    consoleStatus.textContent = 'Candidatando via Playwright...';
    setButtonsDisabledState(true);
  } else {
    pulse.classList.add('idle');
    label.textContent = 'Bot: Ocioso';
    consoleStatus.textContent = 'Ocioso';
    setButtonsDisabledState(false);
  }
}

// Desativa botões durante ações do bot
function setButtonsDisabledState(disabled) {
  const selectors = [
    '#quickScrapeBtn', '#miniScrapeBtn', '#consoleScrapeBtn', 
    '#saveSettingsBtn', '#addKeywordBtn',
    '#quickApplyAllBtn', '#consoleApplyAllBtn'
  ];
  selectors.forEach(sel => {
    const btn = document.querySelector(sel);
    if (btn) btn.disabled = disabled;
  });
}

// Configuração de Tabulações (Swapping Tabs)
function setupNavigation() {
  const menuButtons = document.querySelectorAll('.menu-item');
  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      switchTab(tabName);
    });
  });
  
  // Atalhos rápidos do painel
  document.getElementById('goToConsoleTabBtn').addEventListener('click', () => switchTab('console'));
  document.getElementById('viewAllJobsLink').addEventListener('click', () => switchTab('jobs'));
}

function switchTab(tabName) {
  state.currentTab = tabName;
  
  // Atualiza botões da sidebar
  document.querySelectorAll('.menu-item').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-tab') === tabName) {
      btn.classList.add('active');
    }
  });
  
  // Alterna seções de conteúdo
  document.querySelectorAll('.tab-content').forEach(section => {
    section.classList.remove('active');
  });
  document.getElementById(`tab-${tabName}`).classList.add('active');
  
  // Atualiza metadados do cabeçalho
  const meta = tabMetadata[tabName];
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageDescription').textContent = meta.desc;
}

// Configuração do Tema Escuro/Claro
function setupTheme() {
  const btn = document.getElementById('themeToggleBtn');
  const body = document.body;
  const sunIcon = btn.querySelector('.sun-icon');
  const moonIcon = btn.querySelector('.moon-icon');
  const text = document.getElementById('themeToggleText');
  
  // Verifica preferência anterior no LocalStorage
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    body.classList.remove('dark-theme');
    body.classList.add('light-theme');
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
    text.textContent = 'Dark Mode';
  }
  
  btn.addEventListener('click', () => {
    if (body.classList.contains('dark-theme')) {
      body.classList.remove('dark-theme');
      body.classList.add('light-theme');
      sunIcon.style.display = 'none';
      moonIcon.style.display = 'block';
      text.textContent = 'Dark Mode';
      localStorage.setItem('theme', 'light');
    } else {
      body.classList.remove('light-theme');
      body.classList.add('dark-theme');
      sunIcon.style.display = 'block';
      moonIcon.style.display = 'none';
      text.textContent = 'Light Mode';
      localStorage.setItem('theme', 'dark');
    }
  });
}

// === CONFIGURAÇÕES E FORMULÁRIOS ===

// Preencher formulário de dados pessoais
function populateSettingsForm() {
  document.getElementById('settingsName').value = state.settings.fullName || '';
  document.getElementById('settingsEmail').value = state.settings.email || '';
  document.getElementById('settingsLinkedIn').value = state.settings.linkedIn || '';
  document.getElementById('settingsResume').value = state.settings.resumePath || '';
  document.getElementById('settingsRemote').checked = state.settings.isRemote !== false;
}

// Salvar formulário
function setupSettingsForm() {
  const form = document.getElementById('settingsForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const payload = {
      fullName: document.getElementById('settingsName').value,
      email: document.getElementById('settingsEmail').value,
      linkedIn: document.getElementById('settingsLinkedIn').value,
      resumePath: document.getElementById('settingsResume').value,
      isRemote: document.getElementById('settingsRemote').checked
    };
    
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        alert('Configurações pessoais atualizadas com sucesso!');
        await refreshAllData();
      }
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error);
    }
  });
}

// Renderizar tags de palavras-chave
function renderKeywords() {
  const container = document.getElementById('keywordsContainer');
  container.innerHTML = '';
  
  const keywords = state.settings.keywords || [];
  
  if (keywords.length === 0) {
    container.innerHTML = '<span style="color: var(--text-muted); font-size: 13px;">Nenhuma palavra-chave configurada.</span>';
    return;
  }
  
  keywords.forEach(keyword => {
    const tag = document.createElement('span');
    tag.className = 'keyword-tag';
    tag.innerHTML = `
      <span>${keyword}</span>
      <button class="keyword-tag-remove" onclick="handleRemoveKeyword('${keyword}')">&times;</button>
    `;
    container.appendChild(tag);
  });
}

// Gerenciamento de adições e remoções de palavras-chave
function setupKeywordActions() {
  const input = document.getElementById('newKeywordInput');
  const btn = document.getElementById('addKeywordBtn');
  
  btn.addEventListener('click', async () => {
    const value = input.value.trim();
    if (!value) return;
    
    const keywords = [...(state.settings.keywords || [])];
    if (keywords.includes(value)) {
      alert('Esta palavra-chave já existe!');
      return;
    }
    
    keywords.push(value);
    await saveKeywords(keywords);
    input.value = '';
  });
}

async function handleRemoveKeyword(keyword) {
  const keywords = (state.settings.keywords || []).filter(k => k !== keyword);
  await saveKeywords(keywords);
}

async function saveKeywords(keywordsArray) {
  try {
    const response = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keywords: keywordsArray })
    });
    
    if (response.ok) {
      state.settings.keywords = keywordsArray;
      renderKeywords();
    }
  } catch (error) {
    console.error('Erro ao salvar palavras-chave:', error);
  }
}

// === BUSCA E FILTROS ===
function setupSearchAndFilters() {
  // Filtro por texto
  const searchInput = document.getElementById('jobSearchInput');
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderJobsGrid();
  });
  
  // Filtro por categoria (Todas, Encontradas, Candidatadas, Favoritas)
  const filterTags = document.querySelectorAll('.filter-tag');
  filterTags.forEach(tag => {
    tag.addEventListener('click', () => {
      filterTags.forEach(t => t.classList.remove('active'));
      tag.classList.add('active');
      
      state.currentFilter = tag.getAttribute('data-filter');
      renderJobsGrid();
    });
  });
}

// === MODAL DE COMPROVANTES (SCREENSHOTS) ===
function openScreenshotModal(jobId) {
  const modal = document.getElementById('screenshotModal');
  const img = document.getElementById('modalScreenshotImg');
  
  img.src = `/screenshots/${jobId}-success.png?v=${Date.now()}`;
  modal.classList.remove('hidden');
}

function closeScreenshotModal() {
  const modal = document.getElementById('screenshotModal');
  modal.classList.add('hidden');
}

// === ATIVADORES GERAIS ===
function setupGeneralActions() {
  // Botões de acionamento do bot
  document.getElementById('quickScrapeBtn').addEventListener('click', triggerScraper);
  document.getElementById('miniScrapeBtn').addEventListener('click', triggerScraper);
  document.getElementById('consoleScrapeBtn').addEventListener('click', triggerScraper);
  document.getElementById('emptyStateScrapeBtn').addEventListener('click', triggerScraper);
  
  // Botões de auto-apply em lote
  const quickApplyAllBtn = document.getElementById('quickApplyAllBtn');
  if (quickApplyAllBtn) {
    quickApplyAllBtn.addEventListener('click', () => {
      if (confirm('Deseja iniciar o motor Playwright para preencher e enviar o formulário de TODAS as vagas locais Sandbox automaticamente em lote?')) {
        triggerAutoApplyAll();
      }
    });
  }
  const consoleApplyAllBtn = document.getElementById('consoleApplyAllBtn');
  if (consoleApplyAllBtn) {
    consoleApplyAllBtn.addEventListener('click', () => {
      if (confirm('Deseja iniciar o motor Playwright para preencher e enviar o formulário de TODAS as vagas locais Sandbox automaticamente em lote?')) {
        triggerAutoApplyAll();
      }
    });
  }

  // Ações de console
  document.getElementById('clearConsoleBtn').addEventListener('click', () => {
    document.getElementById('fullConsole').innerHTML = '<div class="console-line system">[SISTEMA] Console limpo pelo usuário.</div>';
    document.getElementById('miniConsole').innerHTML = '<div class="console-line system">[SISTEMA] Console limpo.</div>';
  });
  
  // Fechamento modal
  document.getElementById('closeModalBtn').addEventListener('click', closeScreenshotModal);
  document.getElementById('screenshotModal').addEventListener('click', (e) => {
    if (e.target.id === 'screenshotModal') closeScreenshotModal();
  });
  
  // Refresh Histórico
  document.getElementById('refreshHistoryBtn').addEventListener('click', fetchHistory);
}

// Globals exportados para os onclick HTML
window.handleFavoriteClick = (jobId) => {
  toggleFavorite(jobId);
};

window.handleApplyClick = (jobId) => {
  if (confirm('Deseja iniciar o motor Playwright para preencher e enviar o formulário desta vaga automaticamente?')) {
    triggerAutoApply(jobId);
  }
};

window.handleRemoveKeyword = (keyword) => {
  handleRemoveKeyword(keyword);
};

window.openScreenshotModal = (jobId) => {
  openScreenshotModal(jobId);
};
