# Endossos e refinamento visual
- [x] Substituir o escudo pulsante do carregamento inicial pela barra crescente com ícone do sidebar.
- [x] Classificar propostas/endossos em Endossos e cálculos em Em emissão, preservando a confirmação de cobertura.
- [x] Corrigir miniaturas para categorias no plural, como Carros e Caminhões.
- [x] Criar e aplicar miniaturas 3D por categoria (caminhão, carro e moto) nas listas de veículos.
- [x] Integrar abas compartilhadas de endossos em Apólices e Gestão de Frotas.
- [x] Implementar PDF/CSV com vínculo obrigatório, extração e conferência editável.
- [x] Implementar confirmação atômica, inclusões/exclusões históricas e documentos privados.
- [x] Refinar botões/abas e iniciar Iconly na navegação principal e no módulo.
- [x] Testar validações e extração real com documento fictício; tela pública sem erros.
- [ ] Validar importação e navegação autenticadas — Supabase externo não disponibiliza sessão de teste.
- [ ] Concluir substituição sistêmica por Iconly Pro — depende dos arquivos/licença comercial do usuário.
# Redesenho pelo protótipo (prototipo-smartcontrol.zip)
- [x] (a) Nova logo/favicon, tokens de cor (#0B63F3) e tipografia SF Pro Display.
- [x] (b) Página principal e login/cadastro (2 etapas, voltar) com cena 3D sob demanda e fallback.
- [x] (c) Casca do painel (menu lateral, cabeçalho, tema) e cartões/alertas do dashboard.
- [ ] (d) Demais módulos: cores/botões/cartões/abas/janelas já no novo tema; faltam formulários em seções com contador de obrigatórios (apólice, colaborador), menu "⋯" nas linhas, cabeçalhos/abas de cada módulo no layout do protótipo, gráficos novos (bolhas de sinistros por tipo, waffle/duo de relatórios, anéis de benefícios, FIPE) e gráfico de evolução mensal no novo estilo.
- [x] (e) Upload de apólices em etapas (enviar, leitura, resultado). Etapa "conferir dados antes de salvar" e "usar um exemplo" ficaram de fora: não existem no sistema.
- [x] (f) Veículo 3D só no modal do veículo, pela categoria, com fallback sem WebGL e descarte ao fechar; miniaturas da lista geradas dos mesmos modelos.
- [ ] Conferir as telas internas com login real (sem sessão de teste disponível).
# Tela única de entrada (tela-unica.zip)
- [x] Rota inicial e rota de login na mesma tela, com cadastro no mesmo painel e botão Voltar.
- [x] Cena 3D portada por inteiro, animando sempre, com pausar/retomar, carga sob demanda, fallback sem WebGL e descarte ao sair.
