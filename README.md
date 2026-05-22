# JobFlow Auto 💼🤖

O **JobFlow Auto** é um sistema completo e de nível profissional para automação, agregação e candidatura automática a vagas de desenvolvedor front-end júnior e estágio. 

Projetado como um **projeto de destaque para portfólio de Desenvolvedor Full-Stack Júnior**, este sistema une conceitos avançados de desenvolvimento de software em uma interface web espetacular com estética **Glassmorphic/Acrylic**, suporte nativo a temas (Dark/Light) e console em tempo real.

---

## 🌟 Recursos Principais

1. **Dashboard Moderno (Aesthetics Wow)**: Painel responsivo desenhado em HSL de alto contraste com efeito vidro, estatísticas automáticas de conversão, tags dinâmicas e transições suaves.
2. **Playwright Automation Bot**: Motor que executa automação de navegador real (`headless: false`) para demonstrar visualmente a um recrutador o preenchimento de campos de texto, cliques, seleção de termos e anexação física do arquivo de currículo em PDF.
3. **Sandbox Career Portal**: Um portal de carreiras fictício embutido no próprio servidor (`http://localhost:3000/sandbox`). Isso garante que a demonstração de candidatura automática seja **100% confiável, rápida e visual**, sem o risco de falhar por bloqueios e CAPTCHAs agressivos de portais corporativos reais.
4. **Varredura Real de Oportunidades**: Coleta de vagas reais de front-end por consumo direto de APIs públicas robustas (como Remotive), mesclado com simulação inteligente de rastreamento do LinkedIn/Indeed.
5. **Console em Tempo Real via SSE**: Canal unidirecional ultra-leve baseado em **Server-Sent Events (SSE)** que transmite os logs detalhados do robô backend diretamente para um terminal dinâmico na tela do usuário.
6. **Gerenciador de Preferências**: Painel para salvar dados pessoais (Nome, E-mail, LinkedIn, Caminho do Currículo) e gerenciar dinamicamente as palavras-chave da pesquisa.
7. **Banco de Dados Portátil**: Estrutura portátil baseada em arquivo JSON (`database/db.json`), facilitando a execução imediata em qualquer máquina sem dependência de bancos locais complexos.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend**: HTML5 Semântico, CSS3 Moderno (Glassmorphic, Variáveis HSL, Flexbox/Grid, Keyframe Animations), Vanilla ES6 JavaScript (State management local, consumo de APIs, SSE Streams).
- **Backend**: Node.js, Express, Server-Sent Events (SSE).
- **Banco de Dados**: JSON File-based DB estruturado com isolamento de CRUD.
- **Automação**: Playwright (Chromium).

---

## 📂 Estrutura do Projeto

```
vagas-automation-system/
├── backend/
│   ├── server.js          # Express Server, rotas estáticas e Sandbox Portal
│   ├── routes.js          # REST Endpoints (jobs, settings, bot control) e SSE logs
│   └── logger.js          # Emissor compartilhado de logs em memória
├── frontend/
│   ├── index.html         # Dashboard HTML5
│   ├── styles.css         # UI Premium CSS3 (Glassmorphism & CRT Console)
│   ├── app.js             # Controlador de estado e chamadas de API
│   └── screenshots/       # Capturas de tela feitas pelo Playwright (comprovantes)
├── database/
│   ├── db.json            # Banco de dados de vagas, histórico e preferências
│   └── db.js              # Módulo CRUD assíncrono (FS Promises)
├── bot/
│   ├── index.js           # Orquestrador de tarefas do robô
│   └── scrapers/
│       ├── publicScrapers.js  # Coletor Remotive API e simulação LinkedIn
│       └── sandboxApplier.js  # Robô Playwright preenchedor de formulário Sandbox
├── package.json           # Dependências unificadas do ecossistema
└── README.md              # Guia do projeto
```

---

## 🚀 Como Executar o Projeto

Certifique-se de ter o [Node.js](https://nodejs.org/) instalado em sua máquina.

### 1. Instalar Dependências e Navegadores de Teste
No terminal, navegue até a pasta raiz do projeto (`vagas-automation-system`) e execute:
```bash
npm install
```
*Nota: O script de pós-instalação irá baixar automaticamente o binário do Chromium necessário para o Playwright operar, poupando passos adicionais.*

### 2. Iniciar o Servidor
Com as dependências instaladas, inicie o backend e o portal web rodando:
```bash
npm start
```

### 3. Acessar o Dashboard
Abra seu navegador favorito e acesse:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 📝 Como Demonstrar no seu Portfólio

Para causar o melhor impacto visual ao apresentar o projeto a um recrutador ou em um vídeo de demonstração do LinkedIn, siga o seguinte roteiro:

1. **Mostrar o Dashboard**: Destaque a interface escura elegante com efeito de vidro, troque o tema para Light Mode clicando no botão no canto inferior esquerdo para provar o suporte a temas.
2. **Configurar as Palavras-Chave**: Vá em "Configurações" e remova ou adicione tags (ex: *React Junior*, *Estágio Front-end*). Altere os dados pessoais simulados.
3. **Acionar o Bot de Varredura**: Clique em "Pesquisar Vagas". O sistema o redirecionará ao Console e você verá os logs surgindo com cores e efeito "glow" em tempo real, informando o que está acontecendo no backend. As vagas serão importadas instantaneamente.
4. **Executar a Automação Visual (Candidatura)**: Vá até a aba "Vagas Capturadas", filtre por "Encontradas", localize uma das vagas do **Sandbox Board** e clique em **Candidatar-se**. O Playwright irá:
   - Abrir o navegador Chromium visível (`headless: false`).
   - Carregar o formulário da vaga Sandbox local.
   - Digitar seu nome completo, e-mail e LinkedIn de forma realista (com intervalos aleatórios de milissegundos simulando digitação humana).
   - Anexar fisicamente seu currículo PDF.
   - Enviar a candidatura e aguardar a tela final de sucesso.
   - Tirar um printscreen de comprovante e fechar o navegador.
5. **Verificar o Comprovante**: No painel de vagas, note que a vaga agora consta como "Candidatada" com um botão verde escrito **Ver Comprovante**. Ao clicar, o painel abrirá um modal exibindo o exato print tirado pelo robô!
6. **Consultar o Histórico**: Vá à aba de Histórico para mostrar toda a trilha de auditoria do sistema em uma timeline interativa e estilizada.

---

## 💎 Destaques de Arquitetura (O que falar nas entrevistas!)

- **Server-Sent Events (SSE)**: Explique que optou por SSE ao invés de WebSockets para o terminal pois o fluxo de logs é estritamente unidirecional (do servidor para a tela), reduzindo o consumo de recursos e eliminando bibliotecas externas pesadas (como Socket.io), mantendo o código leve e com excelente latência.
- **Digitação Humanizada**: Explique a implementação de um loop assíncrono para digitar caractere por caractere com atrasos variados (`Math.random()`), uma técnica padrão no mercado para evitar o bloqueio de formulários por detecção de comportamento de máquina.
- **Isolamento e Segurança de Contas**: Demonstre consciência profissional ao pontuar que o bot redireciona vagas de plataformas externas restritivas com segurança ou as executa em Sandbox controlado, evitando o banimento de contas pessoais do usuário por robôs de redes sociais.
