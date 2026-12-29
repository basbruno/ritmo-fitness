# Ritmo 2.0.0 · Corrida e caminhada

Novo painel de percurso GPS, distância, duração ativa, ritmo, velocidades, passos e cadência média. Pausa automática opcional após GPS confiável indicar baixa velocidade por 12 segundos e aviso de parciais por síntese de voz em português (quando disponível). O percurso fica temporariamente no aparelho. O usuário pode optar por registrá-lo no histórico e sincronizá-lo com a conta. O mapa é um traçado GPS offline, sem ruas. Metas semanais/mensais, distância dos últimos 7 dias e recordes usam o histórico existente. O serviço e os sensores nativos continuam responsáveis pela sessão em segundo plano. Teste físico ainda necessário. A assinatura permanente e a revisão da sincronização permanecem na branch separada.

# Ritmo 1.3.2 · correção do monitor Android

O monitor nativo é exibido como principal no APK. O monitor web fica disponível em uma seção de rascunhos antigos, com a indicação de que pausa ao perder visibilidade. A detecção nativa seleciona contador cumulativo, detector e, se necessário, aceleração estimada. O serviço em primeiro plano tenta recuperar a atividade se o Android o reiniciar. Parada forçada e restrições do fabricante ainda podem interromper a sessão. Os passos medidos são da atividade iniciada, não de um pedômetro diário automático.

# Ritmo 1.3.0

Na ficha e no treino, os 50 exercícios oferecem uma demonstração feminina em 2D e o vídeo original. A escolha fica salva no dispositivo. A animação pode ser pausada e reproduzida a 0,5× ou 1×. Com movimento reduzido, a reprodução começa pausada. Nas posturas fixas, apenas o indicador de respiração se move.

# Ritmo 1.2.0

Os 50 exercícios têm demonstrações locais em vídeo na ficha e durante o treino. São 49 clipes com aparência 3D gerados por IA, com uma sequência compartilhada entre as flexões comum e lenta. O agachamento com pausa tem uma parada no ponto baixo. Os vídeos são ilustrativos e podem apresentar pequenas variações anatômicas. A postura do assoalho pélvico é acompanhada de orientação textual.

# Ritmo 1.1.2

Três animações pré-renderizadas de aparência 3D geradas por IA, com câmera fixa. Flexão comum e lenta compartilham a mesma sequência com velocidades distintas. Agachamento livre e ponte possuem cada um seu clipe. Os 46 demais exercícios conservam o esquema opcional. Os MP4 e as capas em demos/ são locais, sem licenças externas ou serviços de vídeo.

# Ritmo 1.1.1

A tela inicial usa a ilustração original. Flexão no chão e flexão lenta compartilham um MP4 local em estilo HQ com velocidades iniciais diferentes. Os outros 48 exercícios mantêm as instruções e permitem abrir o esquema antigo sob demanda. Nenhum fornecedor externo de vídeo foi ativado.

# Ritmo Shinobi · 1.1.0
- 50 exercícios animados: 29 existentes e 21 novos, com IDs estáveis para preservar registros e rascunhos.
- Identidade visual original: traço HQ, coque, uniforme de treino escuro, faixas de punho e tapete verde. As demonstrações são ilustrações Canvas articuladas, geradas pelo código; não usam personagens, imagens ou outros recursos de jogos.
- Os desenhos são demonstrações esquemáticas; a técnica deve ser conferida pelas instruções textuais e adaptada à capacidade individual. Não são vídeos de profissionais.
- Pesquisa por nome, grupo muscular e equipamento (sem acentos); categorias de treino livre e carga opcional ampliadas.
- Controle de velocidade e pausa nas demonstrações em detalhes e durante a execução. Mantém a configuração de movimento reduzido do aparelho.
- Registros de treino, alimentação, perfil, corrida, passos, autenticação e sincronização preservam o formato anterior.
- Testes: node tests/activity.test.cjs e node tests/access.test.cjs. O segundo verifica 50 IDs únicos, 50 demonstrações em vários instantes, detalhes, sessões e busca.
- Android 1.1.0, versionCode 2. O APK de depuração é assinado pela chave do ambiente de build; se a assinatura do APK anterior for diferente, faça backup dos registros e sincronize antes de desinstalar.

# Ritmo 2.1.0 · Cardio em casa

- 22 movimentos de cardio novos (72 exercícios no total), com instruções em português, variações de menor impacto e demonstrações femininas articuladas em 2D. As demonstrações são esquemáticas, locais e funcionam sem conexão; não são novos vídeos 3D.
- Cinco rotinas prontas com exercícios por tempo, descanso e combinações de cardio e força. A ficha e a sessão permitem pausar ou reduzir a velocidade da animação.
- Coach com objetivo e preferência de impacto, preservando a seleção por tempo e check-in de recuperação. A opção redução de gordura combina cardio e força, sem prometer resultados com base no suor.
- Mantidos corrida, passos, registros, autenticação e formato persistido. A assinatura definitiva e as mudanças adicionais de sincronização permanecem em espera. Faça backup antes de desinstalar.
- Android versionCode 10. Testes incluem catálogo, trajetórias das demonstrações, filtros, planos e preferências do Coach.

# Ritmo 2.1.1 · Personagens por perfil
- Modelos originais masculino e feminino, em 2D com recortes texturizados de aparência humana e movimentos articulados. Os dois modelos compartilham as 72 trajetórias de exercício e funcionam offline.
- A demonstração padrão e a capa do catálogo seguem o sexo cadastrado (Feminino: personagem feminina; Masculino: personagem masculina). Outros/sem informação usam o modelo masculino inicial, com seleção manual na ficha. A escolha manual vale para a ficha aberta, sem interferir em outras contas.
- Os 49 vídeos originais continuam disponíveis nos 50 exercícios existentes. As animações texturizadas são 2D, não novas filmagens nem movimentos capturados de uma pessoa.
- Versão Android 2.1.1, versionCode 11. Mantidos os IDs de exercícios, registros, corrida e configuração de sincronização/assinatura anterior.
