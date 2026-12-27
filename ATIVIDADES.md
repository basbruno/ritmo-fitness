# Ritmo — força, hipertrofia e monitor de atividades

## Como usar no celular
1. Abra o Ritmo por HTTPS; use o Chrome/Android ou outro navegador com acesso a sensores.
2. Em **Corrida**, habilite GPS e/ou contador de passos. A opção de manter a tela
   acesa é independente e só funciona se o navegador conceder suporte.
3. Selecione caminhada ou corrida, então toque em **Iniciar atividade**. Autorize
   os sensores que quer usar. Aguarde posição GPS com precisão aceitável; não
   considere o trajeto completo se houve perda de sinal.
4. Pause ou finalize para revisar. Toque em **Salvar atividade** para incluir
   distância, duração, passos, esforço e parciais no histórico. As medições
   durante o rascunho não entram nos totais de atividades salvas.
5. Se os sensores não estiverem disponíveis, pause e desative-os para registrar
   distância e passos manualmente. O campo **Passos fora das atividades**
   permite adicionar somente passos ainda não contados nas sessões.

O rastreador de movimento é experimental: usa aceleração do dispositivo e estima
picos separados no tempo. A posição do celular e o tipo de movimento afetam
a contagem. Não é o contador de passos nativo do Android, não mede o dia todo
em segundo plano e não integra Google Fit ou Health Connect. O GPS usa
distância geodésica entre posições aceitas, filtro de precisão e ruído e
rejeita saltos muito rápidos. Perdas de sinal e pausas deixam lacunas em
vez de inventar distância.

A versão web pausa quando uma mudança de visibilidade é observada, quando
se sai da tela de corrida ou quando se abre a conta. Se o navegador for
encerrado de forma abrupta, pode perder os segundos desde o último checkpoint
(dez segundos, aproximadamente, além do tempo de sincronização). Nunca retoma
a leitura de sensores automaticamente após recarregar. Mantenha a tela de
corrida visível, solicite tela acesa se disponível e só manipule o celular
quando estiver parado em local seguro.

## Privacidade e armazenamento
As coordenadas são utilizadas somente em memória para desenhar o traçado
da sessão. Não são incluídas nos dados de conta, backup ou histórico, nem
enviadas a um serviço de mapa. O traçado não mostra ruas e é perdido quando
a sessão é salva, redefinida ou a página é recarregada. São sincronizados os
dados agregados e rascunhos através da estrutura existente do Ritmo. O login,
MFA e políticas RLS continuam iguais; não há migração SQL nova.

## Força e hipertrofia
As duas rotinas sugeridas começam com duas séries por movimento e têm
tempo de descanso diferente. Selecione uma variação apropriada, não use
carga máxima, não force falha muscular e ajuste a rotina à recuperação.
O botão **Montar treino** cria uma sessão livre com até seis exercícios;
a carga da mochila é um registro opcional, não uma prescrição. As rotinas
não exigem barra fixa nem equipamento comprado. Para aumentar a resistência
de forma segura, adapte a dificuldade e a carga gradualmente. Há referências
de saúde e técnica na biblioteca.

## QA
Testes locais:
- \`node tests/activity.test.cjs\`
- \`node tests/access.test.cjs\`

Os testes reproduzem sinais GPS e aceleração sintéticos; não comprovam
precisão em cada aparelho. Antes de confiar nas medições, compare uma
caminhada curta e conhecida em seu próprio celular, verifique os estados de
permissão e pausa, e confira as parciais e os passos salvos.

Referências:
- [adidas Running — funcionalidades de monitoramento](https://www.adidas.com/us/running-app)
- [MDN — Geolocation.watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition)
- [MDN — DeviceMotionEvent](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent)
- [MDN — Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)
- [ACSM — recomendações de treino de resistência](https://acsm.org/resistance-training-guidelines-update-2026/)
