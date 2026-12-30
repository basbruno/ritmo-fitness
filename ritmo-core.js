window.bootRitmo = function(accessContext){

'use strict';
const $=id=>document.getElementById(id);
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const parseDate=s=>new Date(s+'T12:00:00');
let today=dateKey();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state={records:[],habits:{},draft:null,run:{elapsed:0,start:null},food:[],water:[],profile:{name:'',sex:'Prefiro não informar',age:32,height:180,weight:86,waterGoal:2500},...(accessContext.initialState||{})};
$('dataModeText').textContent=accessContext.mode==='account'?'Sua conta usa sincronização privada na nuvem. O indicador no cabeçalho mostra se há dados pendentes. Exporte um backup JSON para manter sua própria cópia.':'Modo local: os registros ficam neste navegador, sem conta nem sincronização. Exporte uma cópia JSON para fazer backup.';
state.drafts=state.drafts&&typeof state.drafts==='object'?state.drafts:{};state.formDrafts=state.formDrafts&&typeof state.formDrafts==='object'?state.formDrafts:{};if(state.draft)state.drafts[state.draft.date+'|'+state.draft.plan]=state.draft;
function save(){try{if(state.draft)state.drafts[state.draft.date+'|'+state.draft.plan]=state.draft;if(!accessContext.save(state))throw new Error('storage');return true}catch(e){$('storageWarning').hidden=false;return false}}
function say(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600)}let toastTimer;
function persist(msg){const ok=save();renderHome();renderHistory();if(msg)say(ok?msg+(accessContext.mode==='account'?' · sincronização pendente':''):'Registro mantido apenas nesta sessão; exporte o backup.')}
const exercises=[
{id:'push',name:'Flexão inclinada',cat:'Superiores',muscle:'Peitoral · tríceps',sets:2,reps:8,unit:'reps',anim:'push',desc:'Use uma superfície alta, firme e estável, como uma bancada fixa.',steps:['Apoie as mãos um pouco além da largura dos ombros.','Mantenha o corpo alinhado e dobre os cotovelos.','Empurre de volta sem elevar o quadril.'],easy:'Faça na parede se ainda estiver difícil.'},
{id:'row',name:'Remada com mochila',cat:'Superiores',muscle:'Costas · bíceps',sets:2,reps:10,unit:'reps',anim:'row',desc:'Mochila fechada com poucos livros ou garrafas, bem distribuídos.',steps:['Flexione levemente os joelhos e incline o tronco pelo quadril.','Puxe a mochila em direção à cintura com os cotovelos para trás.','Desça devagar, mantendo a coluna neutra.'],easy:'Comece com a mochila vazia ou bem leve.'},
{id:'curl',name:'Rosca com mochila',cat:'Superiores',muscle:'Bíceps',sets:2,reps:10,unit:'reps',anim:'curl',desc:'Segure uma mochila leve pelas duas alças.',steps:['Fique de pé com cotovelos junto ao tronco.','Dobre os cotovelos, elevando a carga.','Desça com controle, sem balançar.'],easy:'Use menos peso.'},
{id:'angel',name:'Anjo invertido',cat:'Superiores',muscle:'Costas · ombros',sets:2,reps:8,unit:'reps',anim:'angel',desc:'Deite de barriga para baixo em um tapete.',steps:['Mantenha a testa próxima ao piso.','Eleve levemente os braços e desenhe um arco lento.','Retorne sem forçar o pescoço ou a lombar.'],easy:'Faça arcos menores.'},
{id:'squat',name:'Agachamento livre',cat:'Pernas',muscle:'Quadríceps · glúteos',sets:2,reps:10,unit:'reps',anim:'squat',desc:'Use apenas o peso do corpo.',steps:['Pés aproximadamente na largura dos ombros.','Leve o quadril para trás e dobre os joelhos.','Suba apoiando o pé inteiro no chão.'],easy:'Faça sentar e levantar de uma cadeira firme.'},
{id:'lunge',name:'Afundo estático',cat:'Pernas',muscle:'Pernas · equilíbrio',sets:2,reps:6,unit:'reps por lado',anim:'lunge',desc:'Posicione um pé à frente e outro atrás.',steps:['Mantenha os pés afastados lateralmente para ter equilíbrio.','Dobre os dois joelhos até uma amplitude confortável.','Suba controlando o movimento e troque de lado.'],easy:'Segure em uma parede firme para equilíbrio.'},
{id:'bridge',name:'Elevação pélvica',cat:'Pernas',muscle:'Glúteos · posterior',sets:2,reps:12,unit:'reps',anim:'bridge',desc:'Deite de costas, com os pés apoiados no chão.',steps:['Flexione os joelhos e mantenha os braços no chão.','Eleve o quadril contraindo os glúteos.','Desça sem arquear a lombar.'],easy:'Reduza a amplitude.'},
{id:'calf',name:'Elevação de panturrilha',cat:'Pernas',muscle:'Panturrilhas',sets:2,reps:12,unit:'reps',anim:'calf',desc:'Fique em pé sobre piso plano, perto de uma parede.',steps:['Eleve os calcanhares lentamente.','Mantenha o equilíbrio na ponta dos pés.','Desça de forma controlada.'],easy:'Apoie as mãos na parede.'},
{id:'plank',name:'Prancha com joelhos',cat:'Core',muscle:'Abdômen · estabilidade',sets:2,reps:20,unit:'seg',anim:'plank',desc:'Apoie os antebraços e joelhos em um tapete.',steps:['Cotovelos abaixo dos ombros.','Mantenha ombros, quadril e joelhos alinhados.','Respire normalmente e sustente a posição.'],easy:'Sustente por menos tempo.'},
{id:'wallpush',name:'Flexão na parede',cat:'Superiores',muscle:'Peitoral · tríceps',sets:2,reps:8,unit:'reps',anim:'wallpush',desc:'Use uma parede firme e uma distância confortável dos pés.',steps:['Apoie as mãos na parede na altura dos ombros.','Dobre os cotovelos, aproximando o corpo alinhado da parede.','Empurre suavemente para retornar, sem prender a respiração.'],easy:'Fique mais perto da parede.'},
{id:'chairsquat',name:'Sentar e levantar',cat:'Pernas',muscle:'Quadríceps · glúteos',sets:2,reps:8,unit:'reps',anim:'chairsquat',desc:'Escolha uma cadeira firme, sem rodas, apoiada contra a parede.',steps:['Posicione os pés no chão à frente da cadeira.','Leve o quadril para trás até encostar suavemente no assento.','Levante com controle, apoiando os pés completos.'],easy:'Use o apoio dos braços se necessário.'},
{id:'birddog',name:'Bird dog alternado',cat:'Core',muscle:'Estabilidade · costas',sets:2,reps:6,unit:'reps por lado',anim:'birddog',desc:'Em quatro apoios sobre o tapete, escolha uma amplitude confortável.',steps:['Mãos abaixo dos ombros e joelhos abaixo do quadril.','Estenda o braço e a perna opostos sem girar o tronco.','Retorne devagar e alterne o lado.'],easy:'Mova apenas um braço ou uma perna de cada vez.'} ,
{id:'march',name:'Marcha ativa no lugar',cat:'Workout',muscle:'Cardio leve · coordenação',sets:2,reps:30,unit:'seg',anim:'march',desc:'Aqueça sem correr nem saltar. Escolha um ritmo em que ainda consiga falar.',steps:['Fique em pé com o olhar à frente.','Eleve um joelho de cada vez e mova o braço oposto.','Apoie o pé suavemente antes de trocar de lado.'],easy:'Eleve menos os joelhos ou caminhe devagar.'},
{id:'deadbug',name:'Dead bug alternado',cat:'Workout',muscle:'Abdômen · controle do tronco',sets:2,reps:6,unit:'reps por lado',anim:'deadbug',desc:'Deite de costas com braços para cima, quadris e joelhos flexionados.',steps:['Mantenha as costelas relaxadas e a lombar confortável.','Estenda lentamente o braço e a perna opostos, sem arquear a lombar.','Retorne ao centro e alterne; expire durante a extensão.'],easy:'Toque o calcanhar no chão mantendo os braços parados.'},
{id:'fullplank',name:'Prancha nos antebraços',cat:'Workout',muscle:'Core · estabilidade',sets:2,reps:15,unit:'seg',anim:'fullplank',desc:'Variação da prancha com apoio nas pontas dos pés, para quem já domina a versão com joelhos.',steps:['Apoie cotovelos abaixo dos ombros e pontas dos pés no tapete.','Mantenha cabeça, tronco e pernas alinhados.','Respire normalmente; pare se perder o alinhamento.'],easy:'Volte à prancha com joelhos apoiados.'},
{id:'kneetuck',name:'Abdominal sentado (joelhos ao peito)',cat:'Workout',muscle:'Abdômen · flexores do quadril',sets:2,reps:6,unit:'reps',anim:'kneetuck',desc:'Sente com as mãos apoiadas atrás do corpo em um tapete firme.',steps:['Incline levemente o tronco, sem deixar os ombros encolherem.','Aproxime os joelhos do peito sem balançar.','Estenda as pernas somente até onde controla o tronco; retorne devagar.'],easy:'Mantenha um pé apoiado e mova uma perna por vez.'},
{id:'catcow',name:'Gato e vaca',cat:'Mobilidade',muscle:'Coluna · controle e respiração',sets:1,reps:8,unit:'reps',anim:'catcow',desc:'Em quatro apoios, movimente a coluna em amplitude confortável.',steps:['Coloque mãos abaixo dos ombros e joelhos abaixo do quadril.','Ao expirar, arredonde suavemente as costas; deixe a cabeça acompanhar.','Ao inspirar, retorne e abra o peito sem forçar a lombar.'],easy:'Faça movimentos pequenos e lentos.'},
{id:'childpose',name:'Postura da criança',cat:'Mobilidade',muscle:'Costas · quadril',sets:1,reps:30,unit:'seg',anim:'childpose',desc:'Alongamento suave para relaxar entre treinos.',steps:['A partir de quatro apoios, leve o quadril em direção aos calcanhares.','Deixe os braços estendidos e a cabeça apoiada, se confortável.','Respire lentamente; não force a flexão dos joelhos.'],easy:'Apoie o peito em uma almofada ou reduza a amplitude.'},
{id:'hipflexor',name:'Mobilidade do flexor do quadril',cat:'Mobilidade',muscle:'Quadril · parte anterior da coxa',sets:1,reps:20,unit:'seg por lado',anim:'hipflexor',desc:'Com um joelho apoiado em um tapete, coloque o outro pé à frente.',steps:['Mantenha o tronco ereto e o abdômen relaxado.','Desloque a pelve ligeiramente à frente, sem arquear a lombar.','Sustente sem dor, retorne e repita com a outra perna.'],easy:'Use uma almofada sob o joelho ou faça em pé, com apoio.'},
{id:'butterfly',name:'Borboleta sentada',cat:'Mobilidade',muscle:'Adutores · quadril',sets:1,reps:30,unit:'seg',anim:'butterfly',desc:'Sente no chão com as plantas dos pés juntas e os joelhos abertos.',steps:['Mantenha a coluna confortável e segure os pés sem puxar.','Deixe os joelhos descerem pelo próprio peso, sem pressioná-los.','Respire com calma; não faça movimentos de mola.'],easy:'Apoie os joelhos em almofadas ou sente sobre uma almofada.'},
{id:'pelvictilt',name:'Inclinação pélvica deitada',cat:'Saúde pélvica',muscle:'Pelve · controle lombo-pélvico',sets:1,reps:8,unit:'reps',anim:'pelvictilt',desc:'Movimento pequeno para perceber a posição da pelve, diferente de elevar o quadril.',steps:['Deite de costas com joelhos flexionados e pés apoiados.','Expire e incline a pelve suavemente até reduzir o espaço sob a lombar.','Inspire, relaxe e retorne à posição neutra. Não levante o quadril.'],easy:'Reduza o movimento ou apenas observe a respiração.'},
{id:'diaphragm',name:'Respiração diafragmática',cat:'Saúde pélvica',muscle:'Respiração · relaxamento',sets:1,reps:60,unit:'seg',anim:'diaphragm',desc:'Deite ou sente confortavelmente. A respiração lenta ajuda a relaxar e perceber a região pélvica.',steps:['Apoie uma mão no abdômen e outra no peito.','Inspire pelo nariz sem esforço, sentindo o abdômen expandir e o assoalho pélvico relaxar.','Expire naturalmente, sem prender o ar nem contrair com força.'],easy:'Respire no seu próprio ritmo. Pare se sentir tontura.'},
{id:'pelvicfloor',name:'Consciência do assoalho pélvico',cat:'Saúde pélvica',muscle:'Coordenação · relaxamento',sets:1,reps:4,unit:'reps',anim:'pelvicfloor',desc:'Exercício opcional, não faz parte automática da rotina. Faça contrações somente se um profissional de saúde indicar que são apropriadas para você.',steps:['Deite com joelhos flexionados e encontre uma posição confortável.','Ao expirar, se indicado, contraia suavemente a região como se quisesse segurar gases por 2 segundos, sem apertar glúteos ou prender o ar.','Relaxe completamente por pelo menos 4 segundos entre repetições. Não pratique interrompendo o jato de urina.'],easy:'Se houver dor pélvica, dificuldade para urinar ou sensação de tensão, evite contrações e procure avaliação. Faça apenas respiração confortável.'}
,
{id:'floorpush',name:'Flexão no chão',cat:'Superiores',muscle:'Peitoral · tríceps · core',sets:2,reps:6,unit:'reps',anim:'floorpush',desc:'Para quem já faz a flexão inclinada com boa técnica. Use um tapete firme.',steps:['Apoie mãos abaixo ou pouco além dos ombros, pés juntos ou afastados.','Desça com cotovelos em diagonal, corpo alinhado e abdômen firme.','Empurre sem deixar o quadril cair. Pare antes de perder a técnica.'],easy:'Use uma bancada fixa ou apoie os joelhos.'},
{id:'slowpush',name:'Flexão com descida lenta',cat:'Superiores',muscle:'Peitoral · tríceps · estabilidade',sets:2,reps:6,unit:'reps',anim:'slowpush',desc:'Versão controlada da flexão para aumentar a dificuldade sem peso externo.',steps:['Comece na posição de flexão, na parede, bancada ou chão conforme sua capacidade.','Desça em cerca de três segundos; mantenha o tronco alinhado.','Suba com controle e sem prender a respiração.'],easy:'Faça a versão inclinada em uma superfície fixa.'},
{id:'pausesquat',name:'Agachamento com pausa',cat:'Pernas',muscle:'Quadríceps · glúteos · controle',sets:2,reps:6,unit:'reps',anim:'pausesquat',desc:'Uma pausa confortável aumenta o controle do agachamento, sem necessidade de carga.',steps:['Mantenha os pés firmes e os joelhos acompanhando a direção dos pés.','Desça até uma amplitude confortável e pause por um a dois segundos.','Suba sem impulso; mantenha a respiração normal.'],easy:'Reduza a amplitude ou use uma cadeira firme.'},
{id:'baghinge',name:'Terra romeno com mochila',cat:'Pernas',muscle:'Posterior da coxa · glúteos',sets:2,reps:8,unit:'reps',anim:'baghinge',load:true,desc:'Use uma mochila firme, fechada e leve, segurando pelas alças com ambas as mãos.',steps:['Fique em pé, joelhos levemente flexionados, mochila junto às coxas.','Leve o quadril para trás e incline o tronco com coluna neutra.','Retorne contraindo glúteos, sem arredondar ou arquear a lombar.'],easy:'Aprenda o movimento sem peso ou com a mochila vazia.'},
{id:'bagrow',name:'Remada unilateral com mochila',cat:'Superiores',muscle:'Costas · bíceps · controle',sets:2,reps:8,unit:'reps por lado',anim:'bagrow',load:true,desc:'Use mochila bem fechada com carga leve e apoio da mão livre na coxa ou bancada fixa.',steps:['Afaste suavemente os pés e incline o tronco pelo quadril.','Puxe a mochila em direção à cintura sem girar o tronco.','Baixe devagar, mantenha o pescoço neutro e repita do outro lado.'],easy:'Use pouca carga ou faça a remada com as duas mãos.'},
{id:'bagsquat',name:'Agachamento abraçando mochila',cat:'Pernas',muscle:'Quadríceps · glúteos',sets:2,reps:10,unit:'reps',anim:'bagsquat',load:true,desc:'Mochila leve, zíper fechado e peso bem distribuído. Segure junto ao peito.',steps:['Mantenha pés firmes e mochila perto do corpo.','Desça levando o quadril para trás, sem forçar a amplitude.','Suba com controle e sem prender a respiração.'],easy:'Faça sem mochila ou com mochila vazia.'},
{"id":"kneepush","name":"Flexão com joelhos","cat":"Superiores","muscle":"Peitoral · tríceps","sets":2,"reps":8,"unit":"reps","anim":"kneepush","level":"Iniciante","equipment":"Tapete","desc":"Apoie mãos e joelhos em um tapete firme.","steps":["Mãos pouco além da largura dos ombros.","Alinhe ombros, quadril e joelhos e dobre os cotovelos em diagonal.","Empurre de volta mantendo a linha do tronco."],"easy":"Faça a flexão inclinada em bancada fixa."},
{"id":"pressbag","name":"Desenvolvimento com mochila","cat":"Superiores","muscle":"Ombros · tríceps","sets":2,"reps":8,"unit":"reps","anim":"pressbag","level":"Intermediário","equipment":"Mochila","desc":"Use uma mochila leve, fechada e segura, que possa segurar pelas duas alças.","steps":["Segure a mochila à altura do peito.","Eleve acima da cabeça sem arquear as costas, dentro de amplitude confortável.","Retorne lentamente ao peito."],"easy":"Pratique sem carga ou use garrafas leves.","load":true},
{"id":"latraise","name":"Elevação lateral","cat":"Superiores","muscle":"Deltoides","sets":2,"reps":10,"unit":"reps","anim":"latraise","level":"Iniciante","equipment":"Garrafas","desc":"Use duas garrafas leves, ou faça sem carga.","steps":["Fique ereto, braços ao lado e cotovelos ligeiramente flexionados.","Eleve os braços para os lados até a altura confortável dos ombros.","Baixe devagar, sem impulso."],"easy":"Diminua a amplitude e retire a carga.","load":true},
{"id":"frontraise","name":"Elevação frontal","cat":"Superiores","muscle":"Ombros","sets":2,"reps":10,"unit":"reps","anim":"frontraise","level":"Iniciante","equipment":"Garrafas","desc":"Use garrafas leves e seguras, ou nenhuma carga.","steps":["Mantenha pés firmes e braços à frente das coxas.","Eleve os braços até a altura confortável dos ombros.","Desça sem balançar o tronco."],"easy":"Alterne os braços sem carga.","load":true},
{"id":"tricep","name":"Extensão de tríceps acima da cabeça","cat":"Superiores","muscle":"Tríceps","sets":2,"reps":8,"unit":"reps","anim":"tricep","level":"Intermediário","equipment":"Garrafa","desc":"Segure uma garrafa leve e fechada com ambas as mãos.","steps":["Erga os braços, mantendo a posição confortável dos ombros.","Dobre os cotovelos lentamente e leve a garrafa atrás da cabeça.","Estenda os cotovelos sem arquear a lombar."],"easy":"Faça sem carga ou retorne à flexão na parede.","load":true},
{"id":"reversefly","name":"Crucifixo inverso em pé","cat":"Superiores","muscle":"Costas · deltoide posterior","sets":2,"reps":10,"unit":"reps","anim":"reversefly","level":"Iniciante","equipment":"Nenhum","desc":"Faça sem carga para aprender o movimento.","steps":["Incline o tronco pelo quadril, com joelhos soltos e coluna neutra.","Abra os braços lateralmente com cotovelos suaves.","Retorne com controle, sem elevar os ombros."],"easy":"Reduza a abertura dos braços."},
{"id":"goodmorning","name":"Bom dia sem carga","cat":"Pernas","muscle":"Glúteos · posterior da coxa","sets":2,"reps":10,"unit":"reps","anim":"goodmorning","level":"Iniciante","equipment":"Nenhum","desc":"Aprenda a dobrar o quadril antes de adicionar carga.","steps":["Fique em pé com joelhos ligeiramente flexionados e mãos junto ao peito.","Leve o quadril para trás enquanto inclina o tronco em bloco.","Volte à posição inicial sem hiperestender a lombar."],"easy":"Faça com amplitude menor."},
{"id":"reverselunge","name":"Afundo reverso alternado","cat":"Pernas","muscle":"Quadríceps · glúteos","sets":2,"reps":6,"unit":"reps por lado","anim":"reverselunge","level":"Intermediário","equipment":"Nenhum","desc":"Faça sobre piso firme e mantenha uma parede à mão para equilíbrio.","steps":["Dê um passo controlado para trás.","Dobre os dois joelhos mantendo o pé da frente apoiado.","Retorne ao centro e troque de lado."],"easy":"Use apoio e faça o afundo estático com pouca amplitude."},
{"id":"sidelunge","name":"Afundo lateral","cat":"Pernas","muscle":"Adutores · glúteos · quadríceps","sets":2,"reps":6,"unit":"reps por lado","anim":"sidelunge","level":"Intermediário","equipment":"Nenhum","desc":"Use piso plano e espaço lateral suficiente.","steps":["Dê um passo lateral e leve o quadril para trás sobre a perna que dobra.","Mantenha o outro pé apoiado e o joelho alinhado com o pé.","Empurre o chão para voltar e alterne."],"easy":"Dê um passo menor e use apoio se necessário."},
{"id":"wallsit","name":"Cadeira na parede","cat":"Pernas","muscle":"Quadríceps · glúteos","sets":2,"reps":15,"unit":"seg","anim":"wallsit","level":"Iniciante","equipment":"Parede","desc":"Use uma parede livre, firme e piso não escorregadio.","steps":["Encoste as costas na parede e afaste os pés.","Deslize até uma flexão confortável dos joelhos.","Respire normalmente durante a sustentação e suba com controle."],"easy":"Fique mais alto na parede e sustente menos tempo."},
{"id":"seatedcalf","name":"Panturrilha sentada","cat":"Pernas","muscle":"Panturrilhas","sets":2,"reps":12,"unit":"reps","anim":"seatedcalf","level":"Iniciante","equipment":"Cadeira","desc":"Sente numa cadeira firme, sem rodas.","steps":["Coloque ambos os pés no chão, joelhos confortavelmente flexionados.","Eleve os calcanhares mantendo os dedos apoiados.","Baixe lentamente e repita."],"easy":"Faça uma perna de cada vez, sem carga."},
{"id":"bridgemarch","name":"Ponte com marcha","cat":"Pernas","muscle":"Glúteos · estabilidade","sets":2,"reps":6,"unit":"reps por lado","anim":"bridgemarch","level":"Intermediário","equipment":"Tapete","desc":"Domine primeiro a elevação pélvica bilateral.","steps":["Eleve o quadril com os dois pés apoiados.","Levante um pé alguns centímetros, mantendo a pelve nivelada.","Retorne e troque de lado sem balançar."],"easy":"Faça a ponte comum, sem tirar os pés do chão."},
{"id":"hipabduct","name":"Abdução de quadril deitada","cat":"Pernas","muscle":"Glúteo médio","sets":2,"reps":10,"unit":"reps por lado","anim":"hipabduct","level":"Iniciante","equipment":"Tapete","desc":"Deite de lado com o quadril alinhado.","steps":["Apoie a cabeça, mantenha a perna inferior confortável.","Eleve a perna de cima estendida sem rodar a pelve.","Baixe lentamente e repita do outro lado."],"easy":"Eleve menos a perna."},
{"id":"clamshell","name":"Concha deitada","cat":"Pernas","muscle":"Glúteos · rotadores do quadril","sets":2,"reps":10,"unit":"reps por lado","anim":"clamshell","level":"Iniciante","equipment":"Tapete","desc":"Deite de lado com joelhos e quadris levemente flexionados.","steps":["Mantenha os pés juntos e a pelve estável.","Abra o joelho de cima sem girar o tronco para trás.","Feche lentamente e repita do outro lado."],"easy":"Faça um arco menor, sem elástico."},
{"id":"sideplank","name":"Prancha lateral com joelhos","cat":"Core","muscle":"Oblíquos · estabilidade","sets":2,"reps":15,"unit":"seg por lado","anim":"sideplank","level":"Intermediário","equipment":"Tapete","desc":"Deite de lado com joelhos dobrados e antebraço apoiado.","steps":["Posicione o cotovelo abaixo do ombro.","Eleve o quadril até alinhar ombro, quadril e joelhos.","Respire enquanto sustenta; troque de lado."],"easy":"Sustente menos tempo ou faça prancha com joelhos."},
{"id":"heeltap","name":"Toque nos calcanhares","cat":"Core","muscle":"Oblíquos · abdômen","sets":2,"reps":8,"unit":"reps por lado","anim":"heeltap","level":"Iniciante","equipment":"Tapete","desc":"Deite de costas com joelhos dobrados e pés apoiados.","steps":["Eleve ligeiramente os ombros, mantendo o pescoço relaxado.","Aproxime a mão de um calcanhar com pequena inclinação lateral.","Volte ao centro e alterne sem puxar o pescoço."],"easy":"Reduza a amplitude ou mantenha a cabeça apoiada."},
{"id":"crunch","name":"Abdominal curto","cat":"Core","muscle":"Abdômen","sets":2,"reps":8,"unit":"reps","anim":"crunch","level":"Iniciante","equipment":"Tapete","desc":"Deite de costas com joelhos dobrados.","steps":["Mantenha braços cruzados sobre o peito.","Expire e eleve apenas cabeça e ombros, sem puxar o pescoço.","Retorne devagar com os pés apoiados."],"easy":"Faça uma elevação menor ou apenas expire contraindo suavemente o abdômen."},
{"id":"crossknee","name":"Joelho ao cotovelo em pé","cat":"Workout","muscle":"Core · coordenação","sets":2,"reps":8,"unit":"reps por lado","anim":"crossknee","level":"Iniciante","equipment":"Nenhum","desc":"Movimento de baixo impacto, sem saltar.","steps":["Eleve um joelho em direção ao cotovelo oposto, sem forçar a rotação.","Retorne o pé ao chão mantendo o equilíbrio.","Alterne os lados mantendo ritmo confortável."],"easy":"Eleve pouco o joelho, sem encostar no cotovelo."},
{"id":"stepjack","name":"Polichinelo sem salto","cat":"Workout","muscle":"Cardio leve · coordenação","sets":2,"reps":30,"unit":"seg","anim":"stepjack","level":"Iniciante","equipment":"Nenhum","desc":"Faça em piso firme e com espaço para abrir os braços.","steps":["Dê um passo lateral enquanto eleva os braços.","Volte ao centro e baixe os braços.","Alterne o lado, mantendo sempre um pé em contato com o chão."],"easy":"Abra os braços só até a altura confortável."},
{"id":"openbook","name":"Rotação torácica livro aberto","cat":"Mobilidade","muscle":"Coluna torácica · ombros","sets":1,"reps":6,"unit":"reps por lado","anim":"openbook","level":"Iniciante","equipment":"Tapete","desc":"Deite de lado com os joelhos flexionados e juntos.","steps":["Estenda os braços à frente, mãos juntas.","Abra o braço superior e acompanhe com o olhar de forma confortável.","Retorne sem deixar os joelhos se separarem; troque de lado."],"easy":"Abra menos e use uma almofada sob os joelhos."},
{"id":"anklemobility","name":"Mobilidade de tornozelo na parede","cat":"Mobilidade","muscle":"Tornozelo · panturrilha","sets":1,"reps":8,"unit":"reps por lado","anim":"anklemobility","level":"Iniciante","equipment":"Parede","desc":"Posicione um pé perto da parede e use-a como apoio.","steps":["Mantenha o calcanhar de frente apoiado e leve o joelho em direção à parede.","Deixe o joelho acompanhar a direção do pé, sem forçar dor.","Retorne e repita com o outro pé."],"easy":"Aproxime o pé da parede e faça um movimento menor."}
];
exercises.push(...[{"id":"runkick","name":"Corrida no lugar + chutes frontais","cat":"Cardio","muscle":"Pernas · abdômen · cardio","sets":1,"reps":25,"unit":"seg","anim":"runkick","desc":"Alterne pequenos passos de corrida com chutes baixos e controlados.","steps":["Faça quatro passos leves no lugar, com cotovelos flexionados.","Eleve um joelho e estenda a perna à frente sem travar o joelho.","Recolha o pé, retome os passos e chute com a outra perna."],"easy":"Troque os passos de corrida por marcha e faça chutes abaixo da cintura.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"marchkick","name":"Marcha com chutes à frente","cat":"Cardio","muscle":"Pernas · equilíbrio · cardio","sets":1,"reps":30,"unit":"seg","anim":"marchkick","desc":"Chutes alternados com apoio de pelo menos um pé.","steps":["Marche em um espaço livre e permaneça ereto.","Eleve um joelho e faça um chute baixo e lento.","Volte com o pé ao chão e alterne o lado."],"easy":"Use apoio firme e reduza a altura do chute.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"jogplace","name":"Corrida estacionária","cat":"Cardio","muscle":"Cardio · pernas","sets":1,"reps":25,"unit":"seg","anim":"jogplace","desc":"Corrida no lugar com passadas curtas.","steps":["Mantenha os pés sob os quadris.","Eleve os calcanhares alternadamente, com aterrissagem suave.","Balance os braços e mantenha um ritmo que você controla."],"easy":"Faça marcha rápida sem saltar.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"highmarch","name":"Marcha com joelhos elevados","cat":"Cardio","muscle":"Core · quadril · cardio","sets":1,"reps":30,"unit":"seg","anim":"highmarch","desc":"Marcha alternada com elevação confortável dos joelhos.","steps":["Fique ereto com o abdômen firme.","Eleve um joelho enquanto o outro pé permanece apoiado.","Alterne os lados sem inclinar excessivamente o tronco."],"easy":"Eleve os joelhos menos e faça devagar.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"highknees","name":"Corrida com joelhos elevados","cat":"Cardio","muscle":"Core · quadril · cardio","sets":1,"reps":20,"unit":"seg","anim":"highknees","desc":"Passos rápidos com joelhos elevados de forma confortável.","steps":["Comece com corrida leve no lugar.","Eleve o joelho alternado conforme sua mobilidade.","Aterrisse suavemente e reduza o ritmo se perder o controle."],"easy":"Faça marcha com joelhos elevados.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"heelmarch","name":"Calcanhares em direção aos glúteos sem salto","cat":"Cardio","muscle":"Posteriores · cardio","sets":1,"reps":30,"unit":"seg","anim":"heelmarch","desc":"Flexão alternada dos joelhos, sem tirar os dois pés do solo.","steps":["Mantenha o tronco ereto e os joelhos próximos.","Dobre um joelho levando o calcanhar para trás.","Apoie o pé e repita do outro lado."],"easy":"Dobre menos o joelho e use apoio.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"heelrun","name":"Corrida com calcanhares atrás","cat":"Cardio","muscle":"Posteriores · cardio","sets":1,"reps":20,"unit":"seg","anim":"heelrun","desc":"Corrida leve com flexão alternada de joelhos.","steps":["Comece com passos curtos no lugar.","Leve os calcanhares para trás sem forçar contato com os glúteos.","Aterrisse macio e mantenha os joelhos alinhados."],"easy":"Faça a versão de marcha sem salto.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"jackjump","name":"Polichinelo com salto baixo","cat":"Cardio","muscle":"Cardio · ombros · pernas","sets":1,"reps":20,"unit":"seg","anim":"jackjump","desc":"Abra e feche pernas e braços em saltos baixos.","steps":["Comece com os pés próximos e joelhos relaxados.","Salte pouco, afaste os pés e eleve os braços.","Retorne com amortecimento e repita."],"easy":"Faça polichinelo sem salto, um pé de cada vez.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"lateralreach","name":"Passo lateral com alcance","cat":"Cardio","muscle":"Cardio · ombros · quadril","sets":1,"reps":30,"unit":"seg","anim":"lateralreach","desc":"Passos de um lado ao outro com alcance dos braços.","steps":["Dê um passo lateral curto.","Alcance para cima com o braço do mesmo lado.","Volte ao centro e alterne o lado."],"easy":"Dê passos menores e alcance até a altura do ombro.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"skaterstep","name":"Patinador sem salto","cat":"Cardio","muscle":"Glúteos · pernas · cardio","sets":1,"reps":30,"unit":"seg","anim":"skaterstep","desc":"Desloque o peso lateralmente, tocando um pé atrás.","steps":["Dê um passo confortável para um lado.","Toque o outro pé atrás sem cruzar demais.","Retorne e alterne, com joelho de apoio alinhado."],"easy":"Faça apenas o toque lateral atrás com apoio.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"skaterhop","name":"Patinador com salto curto","cat":"Cardio","muscle":"Glúteos · equilíbrio · cardio","sets":1,"reps":20,"unit":"seg","anim":"skaterhop","desc":"Deslocamentos laterais curtos com aterrissagem controlada.","steps":["Flexione levemente os joelhos.","Faça um salto lateral pequeno, aterrissando em um pé com o outro próximo.","Alterne somente quando estiver equilibrado."],"easy":"Use o patinador sem salto.","equipment":"Nenhum","level":"Intermediário","impact":"moderado","cardio":true},{"id":"shadowjab","name":"Boxe no ar · jab e direto","cat":"Cardio","muscle":"Ombros · core · cardio","sets":1,"reps":30,"unit":"seg","anim":"shadowjab","desc":"Soco alternado no ar sem equipamento.","steps":["Mantenha os pés afastados e as mãos à frente do peito.","Estenda um braço sem travar o cotovelo, girando o tronco suavemente.","Recolha a mão e alterne com o outro braço."],"easy":"Faça sentado ou com amplitude menor.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"shadowupper","name":"Boxe no ar · uppercut","cat":"Cardio","muscle":"Braços · core · cardio","sets":1,"reps":30,"unit":"seg","anim":"shadowupper","desc":"Golpes ascendentes alternados, sem impacto externo.","steps":["Flexione os joelhos levemente e mantenha as mãos na guarda.","Eleve um punho em arco curto, com cotovelo flexionado.","Recolha e alterne os braços."],"easy":"Mantenha os pés firmes e reduza o arco.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"squatpunch","name":"Agachamento com soco alternado","cat":"Cardio","muscle":"Pernas · glúteos · braços","sets":1,"reps":25,"unit":"seg","anim":"squatpunch","desc":"Combine agachamento confortável e um soco no ar ao subir.","steps":["Afaste os pés na largura confortável.","Desça pouco, levando os quadris para trás.","Suba e estenda um braço; alterne na próxima repetição."],"easy":"Faça meio agachamento e soco curto.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"squatreach","name":"Agachamento com alcance acima","cat":"Cardio","muscle":"Pernas · ombros · cardio","sets":1,"reps":25,"unit":"seg","anim":"squatreach","desc":"Agache e alcance acima ao retornar, sem salto.","steps":["Afaste os pés e mantenha joelhos alinhados.","Dobre quadris e joelhos em amplitude confortável.","Suba e alcance os braços para cima sem arquear a lombar."],"easy":"Alcance à frente ou até os ombros.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"kneepunch","name":"Joelho alternado com soco cruzado","cat":"Cardio","muscle":"Core · quadril · braços","sets":1,"reps":30,"unit":"seg","anim":"kneepunch","desc":"Eleve o joelho e estenda o braço oposto no ar.","steps":["Fique ereto, com mãos perto do peito.","Eleve um joelho e faça um soco curto com o braço oposto.","Volte ao chão e alterne o lado."],"easy":"Reduza a elevação e faça o soco bem leve.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"stepforward","name":"Passos à frente e para trás","cat":"Cardio","muscle":"Cardio · pernas · coordenação","sets":1,"reps":30,"unit":"seg","anim":"stepforward","desc":"Pequenos passos à frente e retorno ao ponto inicial.","steps":["Mantenha espaço livre à frente e atrás.","Dê um passo curto à frente e junte os pés.","Volte ao ponto inicial e alterne o pé que inicia."],"easy":"Faça apenas toque à frente, mantendo o pé de apoio.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"floorclimb","name":"Escalador no chão sem salto","cat":"Cardio","muscle":"Core · ombros · quadril","sets":1,"reps":20,"unit":"seg","anim":"floorclimb","desc":"Prancha alta com avanço alternado de um joelho.","steps":["Apoie mãos sob ombros em uma superfície firme.","Aproxime um joelho do tronco sem elevar muito o quadril.","Retorne o pé à posição inicial e alterne lentamente."],"easy":"Faça escalador na parede para reduzir a carga.","equipment":"Nenhum","level":"Intermediário","impact":"baixo","cardio":true},{"id":"wallclimb","name":"Escalador na parede","cat":"Cardio","muscle":"Core · quadril · cardio","sets":1,"reps":30,"unit":"seg","anim":"wallclimb","desc":"Elevação alternada de joelhos com apoio firme na parede.","steps":["Apoie as mãos na parede à altura do peito.","Incline o corpo suavemente, com um pé firme no chão.","Eleve um joelho, volte ao chão e alterne."],"easy":"Fique mais perto da parede e eleve menos.","equipment":"Parede firme","level":"Iniciante","impact":"baixo","cardio":true},{"id":"shufflestep","name":"Deslocamento lateral rápido sem salto","cat":"Cardio","muscle":"Cardio · pernas · coordenação","sets":1,"reps":30,"unit":"seg","anim":"shufflestep","desc":"Dois passos curtos de lado com retorno, sem cruzar os pés.","steps":["Flexione levemente os joelhos.","Dê dois passos curtos de lado, mantendo controle.","Volte para o outro lado sem saltar."],"easy":"Dê um passo de cada vez em ritmo lento.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"squatknee","name":"Agachamento com elevação de joelho","cat":"Cardio","muscle":"Glúteos · core · pernas","sets":1,"reps":25,"unit":"seg","anim":"squatknee","desc":"Agache de forma confortável e eleve um joelho ao subir.","steps":["Inicie com pés afastados e joelhos relaxados.","Faça um agachamento curto.","Suba e eleve um joelho; apoie e alterne na repetição seguinte."],"easy":"Faça meio agachamento e toque o pé à frente.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true},{"id":"recoverstep","name":"Marcha de recuperação com respiração","cat":"Cardio","muscle":"Cardio leve · coordenação","sets":1,"reps":45,"unit":"seg","anim":"recoverstep","desc":"Passos suaves para aquecer ou desacelerar entre movimentos.","steps":["Marche devagar, com passos curtos.","Solte os ombros e respire normalmente.","Diminua o ritmo gradualmente conforme se sentir confortável."],"easy":"Fique parado e recupere a respiração naturalmente.","equipment":"Nenhum","level":"Iniciante","impact":"baixo","cardio":true}]);
const plans={A:{name:'Superiores',desc:'Peito, costas e braços',time:'20–25 min',image:'row',ids:['push','row','curl','angel','plank']},B:{name:'Pernas + core',desc:'Força e estabilidade',time:'20–25 min',image:'squat',ids:['squat','lunge','bridge','calf','plank']},C:{name:'Corpo completo',desc:'Treino combinado',time:'25–30 min',image:'lunge',ids:['push','row','squat','bridge','plank']},
 D:{name:'Workout funcional',desc:'Cardio de baixo impacto e força',time:'15–20 min',image:'deadbug',ids:['march','squat','push','deadbug','bridge'],category:'Workout'},
 E:{name:'Mobilidade e recuperação',desc:'Coluna, quadril e pernas',time:'5–8 min',image:'childpose',ids:['catcow','childpose','hipflexor','butterfly'],category:'Mobilidade'},
 F:{name:'Bem-estar pélvico',desc:'Mobilidade, respiração e controle',time:'5–8 min',image:'pelvictilt',ids:['diaphragm','pelvictilt','bridge','butterfly'],category:'Saúde pélvica',dose:{bridge:{sets:1,reps:8}}},
 G:{name:'Força bruta',desc:'Corpo inteiro · controle e pausas maiores',time:'20–30 min',image:'pausesquat',category:'Força',ids:['pausesquat','push','bagrow','baghinge','fullplank'],dose:{pausesquat:{sets:2,reps:6},push:{sets:2,reps:6},bagrow:{sets:2,reps:6},baghinge:{sets:2,reps:6},fullplank:{sets:2,reps:15}}},
 H:{name:'Hipertrofia livre',desc:'Estímulo muscular com peso corporal ou mochila',time:'25–35 min',image:'bagsquat',category:'Hipertrofia',ids:['bagsquat','push','bagrow','bridge','curl','calf'],dose:{bagsquat:{sets:2,reps:10},push:{sets:2,reps:8},bagrow:{sets:2,reps:10},bridge:{sets:2,reps:12},curl:{sets:2,reps:10},calf:{sets:2,reps:12}}}};
// Cardio programmes use self-paced timed stations with warm-up and recovery.
const cardioPlans={
 I:{name:'Cardio em casa sem saltos',desc:'Baixo impacto · corpo todo',time:'8–12 min',image:'marchkick',ids:['recoverstep','marchkick','lateralreach','shadowjab','squatreach','heelmarch'],category:'Cardio'},
 J:{name:'Corrida com chutes e boxe',desc:'Passos curtos, chutes baixos e socos no ar',time:'10–15 min',image:'runkick',ids:['recoverstep','runkick','shadowjab','heelmarch','kneepunch','marchkick'],category:'Cardio'},
 K:{name:'Cardio dinâmico',desc:'Saltos opcionais · para quem já tem familiaridade',time:'12–18 min',image:'jackjump',ids:['recoverstep','jogplace','jackjump','skaterhop','shadowupper','highknees','heelrun'],category:'Cardio'},
 L:{name:'Cardio + pernas e abdômen',desc:'Movimento e força com peso corporal · sem saltos',time:'12–18 min',image:'squatpunch',ids:['recoverstep','squatpunch','highmarch','wallclimb','squatknee','floorclimb','skaterstep'],category:'Cardio'},
 M:{name:'Cardio leve para começar',desc:'Passos simples, sem salto e sem equipamento',time:'6–10 min',image:'stepforward',ids:['recoverstep','stepforward','shufflestep','heelmarch','lateralreach'],category:'Cardio'}
};
for(const p of Object.values(cardioPlans)){
 p.dose=Object.fromEntries(p.ids.map(id=>{const e=exercises.find(x=>x.id===id);return [id,{sets:id==='recoverstep'||p===cardioPlans.M?1:2,reps:e.reps,restSeconds:id==='recoverstep'?45:60}]}));
}
Object.assign(plans,cardioPlans);
const freeModes={'free:strength':'Força','free:hypertrophy':'Hipertrofia'};
const strengthEligible=['kneepush', 'pressbag', 'latraise', 'frontraise', 'tricep', 'reversefly', 'goodmorning', 'reverselunge', 'sidelunge', 'wallsit', 'seatedcalf', 'bridgemarch', 'hipabduct', 'clamshell', 'sideplank', 'heeltap', 'crunch','wallpush','push','floorpush','slowpush','row','bagrow','curl','angel','squat','pausesquat','bagsquat','chairsquat','lunge','bridge','baghinge','calf','plank','fullplank','birddog','deadbug'];
const loadIds=new Set(['row','curl','baghinge','bagrow','bagsquat','pressbag','latraise','frontraise','tricep']);
function planCategory(id){return Object.hasOwn(freeModes,id)?freeModes[id]:Object.hasOwn(plans,id)?plans[id].category:undefined}
function workoutItems(ids,category,dose={}){
 return ids.map(id=>{
  const e=exercises.find(x=>x.id===id),strength=category==='Força',hyper=category==='Hipertrofia';
  const target=strength&&!isTimed(e)?Math.min(8,e.reps):hyper&&!isTimed(e)?Math.min(12,Math.max(6,e.reps)):e.reps;
  return {id,sets:dose[id]?.sets??((strength||hyper)?2:e.sets),reps:dose[id]?.reps??target,done:0,...(strength||hyper?{restSeconds:strength?120:90}:e.cardio?{restSeconds:dose[id]?.restSeconds||60}:{}),...(loadIds.has(id)?{loadKg:null}:{})}
 });
}

function modality(r){
 if(r.type==='run')return 'Corrida';
 if(r.category==='Cardio'||r.category==='Mobilidade')return r.category;
 if(planCategory(r.plan))return planCategory(r.plan);
 if(typeof r.plan==='string'&&r.plan.startsWith('single:')){const cat=exercises.find(e=>e.id===r.plan.slice(7))?.cat;if(['Cardio','Workout','Mobilidade','Saúde pélvica'].includes(cat))return cat}
 return 'Calistenia';
}
const strengthRecord=r=>r.type==='strength'&&!['Cardio','Mobilidade','Saúde pélvica'].includes(modality(r));
const categoryInfo={
 'Cardio':'Condicionamento e apoio à redução de gordura. Alterne movimentos e pausas em esforço moderado, em local fresco. O suor não mede a queima de gordura. Se estiver cansado ou com sintomas, pare e recupere-se.',
 'Workout':'Condicionamento, força e estabilidade sem academia. Escolha uma variação confortável.',
 'Força':'Força bruta, com técnica e controle: escolha uma variação que permita completar as repetições sem esforço máximo. Comece com duas séries e 120 s de descanso. Sem teste de carga máxima; priorize movimentos confortáveis.',
 'Hipertrofia':'Hipertrofia livre: peso corporal ou mochila leve, duas séries por exercício para começar e cerca de 90 s de descanso. Evolua gradualmente conforme técnica, recuperação e esforço. Não é necessário treinar até a falha.',
 'Mobilidade':'Movimentos lentos e sem dor. Não force amplitude; use apoio quando precisar.',
 'Saúde pélvica':'Exercício físico pode apoiar circulação, bem-estar e função sexual; não garante aumento de libido, fertilidade ou desempenho. A rotina inclui relaxamento e controle. Contração do assoalho pélvico é opcional e requer orientação, especialmente se houver dor ou tensão.'
};

const habits=[['creatine','Creatina','Se você já usa e está liberado para suplementar.'],['protein','Alimentação equilibrada','Inclua proteína, carboidratos e vegetais.'],['water','Hidratação','Beba água ao longo do dia.'],['sleep','Sono e descanso','Priorize uma boa noite de sono.']];
const schedule=['rest','A','run','B','rest','C','run'];
function monday(d=new Date()){let m=new Date(d);m.setHours(12,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));return m}
function days(start,n=7){return Array.from({length:n},(_,i)=>{let d=new Date(start);d.setDate(d.getDate()+i);return d})}
function sum(rs){return {n:rs.length,km:rs.filter(r=>r.type==='run').reduce((s,r)=>s+Number(r.km||0),0),sets:rs.filter(r=>r.type==='strength').reduce((s,r)=>s+r.exercises.reduce((z,e)=>z+e.done,0),0)}}
function statHTML(rs){let s=sum(rs);return [['Treinos',s.n],['Km percorridos',s.km.toLocaleString('pt-BR',{maximumFractionDigits:2})],['Séries',s.sets]].map(x=>'<div class="card stat"><small>'+x[0]+'</small><strong>'+x[1]+'</strong></div>').join('')}
function cardPlan(id){let p=plans[id];return '<button class="card workout" data-plan="'+id+'"><div><h3>'+p.name+'</h3><small>'+p.desc+'</small><small>'+p.time+' · '+p.ids.length+' exercícios</small></div></button>'}
const runCard='<button class="card workout" data-nav="run"><div><h3>Corrida</h3><small>Tempo e distância</small></div></button>';
function renderHome(){currentActivityTotals();let w=days(monday()),wkeys=w.map(dateKey),rs=state.records.filter(r=>wkeys.includes(r.date));$('week').innerHTML=w.map(d=>{let k=dateKey(d);let has=rs.some(r=>r.date===k);let plan=schedule[d.getDay()];return '<button class="day '+(has?'done ':'')+(k===today?'today':'')+'" data-day="'+k+'"><b>'+['D','S','T','Q','Q','S','S'][d.getDay()]+'</b><span>'+ (has?'✓':d.getDate())+'</span><small>'+(plan==='run'?'Run':plan==='rest'?'Pausa':plan)+'</small></button>'}).join('');$('weekLabel').textContent=w[0].getDate()+'–'+w[6].getDate()+' '+w[6].toLocaleDateString('pt-BR',{month:'short'});$('stats').innerHTML=statHTML(rs);let plan=schedule[new Date().getDay()];$('heroTitle').textContent=state.draft?'Continue seu treino.':plan==='rest'?'Hoje é dia de recuperar.':plan==='run'?'Atividade aeróbica':plans[plan].name;$('heroDesc').textContent=state.draft?'Sua sessão está salva para continuar.':plan==='rest'?'Descanse ou faça uma caminhada confortável.':plan==='run'?'Registre uma atividade liberada e confortável.':plans[plan].desc+' · '+plans[plan].time;$('heroBtn').textContent=state.draft?'Continuar treino →':plan==='rest'?'Ver treinos →':'Começar →';$('heroBtn').onclick=()=>state.draft?openSession():plan==='run'?nav('run'):plan==='rest'?nav('train'):startPlan(plan);let h=state.habits[today]||{};$('habitCount').textContent=habits.filter(x=>h[x[0]]).length+'/4';$('habits').innerHTML=habits.map(x=>'<label class="habit"><span><b>'+x[1]+'</b><small>'+x[2]+'</small></span><input type="checkbox" data-habit="'+x[0]+'" '+(h[x[0]]?'checked':'')+'></label>').join('')}
let filter='Todos',histFilter='Todos',histDate='',exerciseQuery='';
const normalizeExercise=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
$('exerciseSearch').addEventListener('input',e=>{exerciseQuery=e.target.value;renderLibrary()});
function renderLibrary(){
 const cats=['Todos','Cardio','Força','Hipertrofia','Superiores','Pernas','Core','Workout','Mobilidade','Saúde pélvica'];
 $('filters').innerHTML=cats.map(c=>'<button data-filter="'+c+'" class="'+(c===filter?'active':'')+'">'+c+'</button>').join('');
 $('libraryNote').hidden=!categoryInfo[filter];$('libraryNote').textContent=categoryInfo[filter]||'';
 const list=exercises.filter(e=>(filter==='Todos'||e.cat===filter||(['Força','Hipertrofia'].includes(filter)&&strengthEligible.includes(e.id)))&&normalizeExercise([e.name,e.muscle,e.cat,e.equipment||''].join(' ')).includes(normalizeExercise(exerciseQuery.trim())));
 $('libraryCount').textContent=list.length+' de '+exercises.length+' exercícios';
 $('library').innerHTML=list.map(e=>'<button class="card exercise" data-ex="'+e.id+'">'+thumbnail(e)+'<div class="info"><h3>'+e.name+'</h3><small>'+e.muscle+'</small><br><span class="tag" style="margin-top:5px">'+(e.level||'Iniciante')+'</span>'+(e.cardio?' <small>'+ (e.impact==='baixo'?'Sem salto':'Com impacto')+'</small>':'')+(e.equipment&&e.equipment!=='Nenhum'?' <small>'+e.equipment+'</small>':'')+'</div><b>›</b></button>').join('')||'<p class="routine-note">Nenhum exercício encontrado. Tente outro termo.</p>';
}
function renderHistory(){ currentActivityTotals();$('allStats').innerHTML=statHTML(state.records);let start=new Date();start.setDate(start.getDate()-6);let dd=days(start),counts=dd.map(d=>state.records.filter(r=>r.date===dateKey(d)).length),max=Math.max(1,...counts);$('chart').innerHTML=dd.map((d,i)=>'<div class="barcol"><strong>'+counts[i]+'</strong><div class="bar" style="height:'+Math.max(3,counts[i]/max*73)+'px"></div><small>'+d.getDate()+'/'+(d.getMonth()+1)+'</small></div>').join('');$('historyFilters').innerHTML=['Todos','Calistenia','Força','Hipertrofia','Corrida','Cardio','Workout','Mobilidade','Saúde pélvica'].map(x=>'<button data-hfilter="'+x+'" class="'+(histFilter===x?'active':'')+'">'+x+'</button>').join('');let rs=state.records.filter(r=>(!histDate||r.date===histDate)&&(histFilter==='Todos'||modality(r)===histFilter)).sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);$('records').innerHTML=rs.length?rs.map(r=>'<div class="card record"><div class="recicon">'+(r.type==='run'?'↗':'✦')+'</div><button style="border:0;background:none;text-align:left;padding:0" class="description" data-record="'+esc(r.id)+'"><b>'+esc(r.name)+'</b><small>'+parseDate(r.date).toLocaleDateString('pt-BR')+' · '+(r.type==='run'?Number(r.km).toLocaleString('pt-BR')+' km · '+fmtTime(r.seconds)+(Activity.count(r.steps)?' · '+r.steps.toLocaleString('pt-BR')+' passos':''):r.exercises.reduce((s,e)=>s+e.done,0)+' séries realizadas')+'</small></button><button class="del" data-delete="'+esc(r.id)+'" aria-label="Excluir registro">✕</button></div>').join(''):'<div class="card empty">Nenhum treino registrado ainda.</div>'}
$('historyDate').onchange=e=>{histDate=e.target.value;renderHistory();renderDailySummary()};function renderDailySummary(){let el=$('dailySummary');el.hidden=!histDate;if(!histDate)return;const h=state.habits[histDate]||{};el.innerHTML='<h3>'+parseDate(histDate).toLocaleDateString('pt-BR')+'</h3><p style="margin:9px 0">'+foodStats(histDate).count+' alimentos · '+volume(sumWater(histDate))+' em líquidos</p><p style="margin:9px 0">'+decimal(Activity.totals(state.records,state.daySteps,[histDate]).km)+' km registrados · '+(Activity.totals(state.records,state.daySteps,[histDate]).known?Activity.totals(state.records,state.daySteps,[histDate]).steps.toLocaleString('pt-BR')+' passos':'passos não informados')+'</p><div class="stack">'+habits.map(x=>'<label class="habit"><span>'+x[1]+'</span><input type="checkbox" data-historic-habit="'+x[0]+'" '+(h[x[0]]?'checked':'')+'></label>').join('')+'</div><button class="btn ghost full" style="margin-top:12px" id="openDailyFood">Abrir diário deste dia</button>';$('openDailyFood').onclick=()=>{diaryDate=histDate;nav('nutrition')}}
document.addEventListener('change',e=>{if(e.target.dataset.historicHabit&&histDate){state.habits[histDate]={...(state.habits[histDate]||{}),[e.target.dataset.historicHabit]:e.target.checked};save();renderHome()}});
function nav(page){if(page!=='run'&&runActive())pauseRun('Pausado ao mudar de tela.');document.querySelectorAll('.page').forEach(x=>x.hidden=x.id!==page);document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('active',x.dataset.nav===page));window.scrollTo(0,0);if(page==='train')renderDraftList();if(page==='history'){renderHistory();renderDailySummary()}if(page==='home'){renderHome();renderNutritionHome()}if(page==='nutrition')renderNutrition();if(page==='run')currentActivityTotals()}
function modal(tag,html){stopDemo();stopSeriesTimer();$('modalContent').onchange=null;$('modalTag').textContent=tag;$('modalContent').innerHTML=html;$('modal').hidden=false;document.body.style.overflow='hidden';$('closeModal').focus();mountClip()}
function close(){stopDemo();$('modal').hidden=true;document.body.style.overflow='';stopRest();stopSeriesTimer()}
$('closeModal').onclick=close;$('modal').onclick=e=>{if(e.target===$('modal'))close()};document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
function clipPath(id){
 const names={push:'incline',floorpush:'push',slowpush:'push'};
 return 'demos/'+(names[id]||id)
}
const cardioThumbs=new Map();
const shinobiAtlases={woman:null,man:null};
function profileModel(){return state.profile?.sex==='Feminino'?'woman':'man'}
function studio(e){
 if(e.id==='highmarch'||e.id==='march')return profileModel()==='woman'?'demos/highmarchfemale':'demos/march';
 if(e.id==='runkick')return profileModel()==='woman'?'demos/runfemale':'demos/runmale';
 if(e.cardio&&window.RitmoAndroid)return 'demos/'+e.id+(profileModel()==='woman'?'f':'m');
 return !e.cardio&&profileModel()==='man'?clipPath(e.id):null;
}
function thumbnail(e){
 if(studio(e))return '<img class="comic-thumb" loading="lazy" alt="" src="'+studio(e)+'.jpg">';
  const key=profileModel()+':'+e.id;
  if(!cardioThumbs.has(key))try{
    const c=document.createElement('canvas');c.dataset.anim=e.id;c.dataset.model=profileModel();
    const poses={runkick:1950,marchkick:490,jackjump:600,highknees:255,highmarch:490,heelrun:255,heelmarch:490,skaterhop:440,shadowjab:600,shadowupper:600};
    draw(c,poses[e.id]??640,{width:192,height:144});
    if(typeof c.toDataURL==='function')cardioThumbs.set(key,c.toDataURL('image/jpeg',.84));
  }catch{}
  const src=cardioThumbs.get(key);
  return src?'<img class="comic-thumb" alt="" src="'+src+'">':'<span class="comic-thumb cardio-placeholder" aria-hidden="true">▶</span>';
}
function demo(e){
 const src=studio(e)||clipPath(e.id),model=profileModel(),initial=studio(e)?'video':model;
 const cue=e.id==='pelvicfloor'?'A imagem mostra a postura. O movimento interno não é visível. Siga as orientações abaixo.':e.id==='diaphragm'?'Respire no seu ritmo. O ciclo do vídeo é ilustrativo.':e.unit.includes('lado')?'Repita dos dois lados.':'';
 return '<section class="exercise-media" data-exercise-media="'+e.id+'" data-default-view="'+initial+'"><div class="anim-options" style="display:flex;flex-wrap:wrap;margin:12px 0"><button type="button" data-view="man">Masculina · 2D</button><button type="button" data-view="woman">Feminina · 2D</button>'+(e.cardio&&!studio(e)?'':'<button type="button" data-view="video">'+(e.cardio&&!['runkick','highmarch'].includes(e.id)?'Animação 3D':'Vídeo de estúdio')+'</button>')+'</div><canvas width="640" height="420" class="comic demo" style="display:none;aspect-ratio:320/210;height:auto" role="img" data-model="'+model+'" aria-label="Demonstração Shinobi '+(model==='woman'?'feminina':'masculina')+' de '+esc(e.name)+'"></canvas>'+(e.cardio&&!studio(e)?'':'<video class="comic" style="display:none" poster="'+src+'.jpg" src="'+src+'.mp4" playsinline muted loop controls preload="metadata" aria-label="'+e.name+'"></video>')+'<div class="anim-options" style="display:flex;flex-wrap:wrap"><button type="button" data-toggle-demo>Iniciar</button>'+(e.id==='slowpush'?'<button type="button" data-speed=".36">Descida lenta</button>':'')+'<button type="button" data-speed=".5">0,5×</button><button type="button" data-speed="1">1×</button></div>'+(cue?'<small>'+cue+'</small>':'')+'</section>'
}
let disposeDemo=null;
function stopDemo(){disposeDemo?.();disposeDemo=null}
function mountClip(){
 const root=$('modalContent').querySelector('[data-exercise-media]');
 if(!root)return;
 const id=root.dataset.exerciseMedia,video=root.querySelector('video'),canvas=root.querySelector('canvas');
 const toggle=root.querySelector('[data-toggle-demo]'),slow=root.querySelector('[data-speed=".36"]');
 const speeds=root.querySelectorAll('[data-speed]'),views=root.querySelectorAll('[data-view]');
 let speed=1,playing=!reduced,view=root.dataset.defaultView||profileModel();
 canvas.dataset.anim=id;
 canvas.elapsed=0;
 const isCanvas=()=>view!=='video';
 function rate(n){
  speed=n;
  if(video)video.defaultPlaybackRate=video.playbackRate=n;
  speeds.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.speed===n)));
 }
 function refresh(){
  toggle.textContent=playing?'Pausar':'Iniciar';
  canvas.running=isCanvas()&&playing;
  canvas.last=null;
  if(isCanvas())queueFrame();
  else if(playing&&video)video.play().catch(()=>{});
 }
 function select(next){
  view=next==='video'&&video?'video':next==='woman'?'woman':'man';
  if(isCanvas()){
   canvas.dataset.model=view;
   canvas.setAttribute('aria-label','Demonstração Shinobi '+(view==='woman'?'feminina':'masculina'));
   canvas.elapsed=0;
  }
  video?.pause();
  if(video)video.style.maxHeight='none';
  canvas.style.display=isCanvas()?'block':'none';
  canvas.style.maxHeight='none';
  if(video)video.style.display=isCanvas()?'none':'block';
  toggle.hidden=!isCanvas();
  if(slow)slow.hidden=isCanvas();
  views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  rate(!isCanvas()&&slow ? .36 : 1);
  playing=!reduced;
  refresh();
 }
 views.forEach(b=>b.onclick=()=>{
  if(b.dataset.view===view)return;
  select(b.dataset.view);
 });
 speeds.forEach(b=>b.onclick=()=>{rate(+b.dataset.speed);playing=true;refresh()});
 toggle.onclick=()=>{playing=!playing;refresh()};
 const observer=window.ResizeObserver?new ResizeObserver(()=>queueFrame()):null;
 observer?.observe(canvas);
 disposeDemo=()=>{observer?.disconnect();video?.pause();canvas.running=false};
 if(video)video.muted=true;
 select(view);
 function advance(t){
  if(canvas.running&&canvas.last!=null)canvas.elapsed+=Math.min(100,t-canvas.last)*speed;
  canvas.last=t;
  return canvas.elapsed;
 }
 canvas.advance=advance;
}
function explain(e){return (e.cardio?'<p class="routine-note">'+(e.impact==='baixo'?'Sem salto':'Impacto moderado · experimente a adaptação se necessário')+' · movimente-se com controle; descanse se necessário.</p>':'')+(e.equipment?'<p><span class="tag">'+e.equipment+'</span> <span class="tag">'+e.level+'</span></p>':'')+'<p>'+e.desc+'</p><ol class="steps">'+e.steps.map(s=>'<li>'+s+'</li>').join('')+'</ol><div class="notice"><b>Adaptação:</b> '+e.easy+'</div>'}
function showExercise(id){let e=exercises.find(x=>x.id===id);modal(e.cat,'<h2>'+e.name+'</h2>'+demo(e)+explain(e)+'<button class="btn full" style="margin-top:14px" data-single="'+id+'">Registrar este exercício</button>')}
let trainingDate=today;$('trainDate').value=today;$('trainDate').onchange=e=>{if(e.target.value){trainingDate=e.target.value;renderDraftList()}};function renderDraftList(){const list=Object.values(state.drafts).filter(d=>d&&d.date===trainingDate);$('draftList').innerHTML=list.map(d=>'<button class="btn ghost full" data-resume="'+esc(d.date+'|'+d.plan)+'">Continuar '+esc(d.name)+' · '+d.items.reduce((n,x)=>n+x.done,0)+' séries</button>').join('')}
function startPlan(id){let chosen=$('train').hidden?today:trainingDate;let existing=state.drafts[chosen+'|'+id];if(existing){state.draft=existing;save();return openSession()}if(coachSettings(chosen).symptoms==='yes'){say('Não inicie exercício com sintomas informados. Procure avaliação e recupere-se.');return}if(id==='single:pelvicfloor'&&!confirm('Contrações pélvicas são opcionais. Um profissional indicou este exercício para você? Se houver dor ou tensão pélvica, faça apenas relaxamento e procure avaliação.'))return;let p=id.startsWith('single:')?{name:exercises.find(x=>x.id===id.slice(7)).name,ids:[id.slice(7)]}:plans[id];state.draft={plan:id,name:p.name,date:chosen,started:Date.now(),items:workoutItems(p.ids,p.category,p.dose||{})};save();openSession();renderHome();renderDraftList()}
function showFreeWorkout(){
 const chosen=$('train').hidden?today:trainingDate;
 modal('Treino livre','<h2>Monte sua sessão</h2><p>Escolha até seis exercícios adequados à sua familiaridade. Ajuste repetições, séries e carga em cada exercício.</p><label>Objetivo<select id="freeFocus"><option value="free:strength">Força bruta</option><option value="free:hypertrophy">Hipertrofia</option></select></label><div class="free-picker">'+exercises.filter(e=>strengthEligible.includes(e.id)).map(e=>'<label class="free-item"><input type="checkbox" data-free-id="'+e.id+'"><span><b>'+e.name+'</b><small>'+e.muscle+'</small></span></label>').join('')+'</div><p class="footertext" id="freeSelection" role="status">Nenhum exercício selecionado.</p><button class="btn full" id="freeBegin">Criar treino</button>');
 const picked=()=>Array.from($('modalContent').querySelectorAll('[data-free-id]:checked')).map(n=>n.dataset.freeId);
 $('modalContent').onchange=ev=>{if(ev.target.dataset.freeId){if(picked().length>6){ev.target.checked=false;say('Selecione até seis exercícios.')} $('freeSelection').textContent=picked().length+' de 6 exercícios selecionados.'}};
 $('freeBegin').onclick=()=>{const ids=picked(),mode=$('freeFocus').value;if(!ids.length||ids.length>6){say('Selecione de um a seis exercícios.');return}createFreeWorkout(mode,ids,chosen)};
}
function createFreeWorkout(mode,ids,chosen){
 if(!Object.hasOwn(freeModes,mode)||!Array.isArray(ids)||!ids.length||ids.length>6||new Set(ids).size!==ids.length||!ids.every(id=>strengthEligible.includes(id)))return false;
 if(coachSettings(chosen).symptoms==='yes'){say('Não inicie exercício com sintomas informados.');return false}
 const old=state.drafts[chosen+'|'+mode];
 if(old){state.draft=old;save();openSession();say('Você já tem um treino livre deste objetivo nesta data.');return true}
 state.draft={plan:mode,name:freeModes[mode]+' — treino livre',date:chosen,started:Date.now(),items:workoutItems(ids,freeModes[mode])};
 save();openSession();renderHome();renderDraftList();return true;
}
$('freeWorkout').onclick=showFreeWorkout;
function openSession(){stopSeriesTimer();let d=state.draft;if(!d)return;let complete=d.items.reduce((s,x)=>s+x.done,0),total=d.items.reduce((s,x)=>s+x.sets,0);modal('Treino em andamento','<h2>'+esc(d.name)+'</h2>'+(categoryInfo[d.category||planCategory(d.plan)]?'<p class="routine-note">'+esc(categoryInfo[d.category||planCategory(d.plan)])+'</p>':'')+'<div class="row"><small>'+complete+' de '+total+' séries</small><b>'+Math.round(complete/total*100)+'%</b></div><div class="progress" style="margin:10px 0 15px"><i style="width:'+complete/total*100+'%"></i></div><div class="stack sessionlist">'+d.items.map((x,i)=>{let e=exercises.find(y=>y.id===x.id);return '<button class="exercise '+(x.done===x.sets?'done':'')+'" data-session="'+i+'"><div class="info"><b>'+e.name+'</b><small style="display:block">'+x.sets+' × '+x.reps+' '+e.unit+' · '+x.done+' concluídas'+(Number.isFinite(x.loadKg)?' · '+x.loadKg+' kg':'')+(validRpe(x.rpe)?' · esforço '+x.rpe+'/10':'')+'</small></div><b>'+(x.done===x.sets?'✓':'›')+'</b></button>'}).join('')+'</div><label style="margin-top:14px">Data do treino<input type="date" id="sessionDate" value="'+d.date+'"></label><button class="btn full" id="finishSession" style="margin-top:15px" '+(complete?'':'disabled')+'>Salvar treino realizado</button><button class="btn ghost full" id="discardSession" style="margin-top:9px">Descartar sessão</button>');$('sessionDate').onchange=e=>{if(e.target.value){let old=d.date+'|'+d.plan,next=e.target.value+'|'+d.plan;if(next!==old&&state.drafts[next]){e.target.value=d.date;say('Já existe um rascunho deste treino nessa data.');return}delete state.drafts[old];d.date=e.target.value;save();renderDraftList()}};$('finishSession').onclick=finishSession;$('discardSession').onclick=()=>{if(confirm('Descartar este treino não salvo?')){delete state.drafts[d.date+'|'+d.plan];state.draft=null;save();close();renderHome();renderDraftList()}}}
function openSessionExercise(i){stopRest();stopSeriesTimer();let x=state.draft.items[i],e=exercises.find(y=>y.id===x.id);if(e.id==='pelvicfloor'){x.sets=1;x.reps=Math.max(1,Math.min(4,Math.round(x.reps)||1));x.done=Math.min(x.done,1)}modal('Exercício '+(i+1)+' de '+state.draft.items.length,'<div class="row"><h2>'+e.name+'</h2><button class="iconbtn" id="backSession">←</button></div>'+demo(e)+explain(e)+'<div class="inputrow" style="margin:14px 0"><label>Séries planejadas<input id="setQty" type="number" min="1" max="'+(e.id==='pelvicfloor'?1:10)+'" value="'+x.sets+'"></label><label>'+(isTimed(e)?(e.unit.includes('lado')?'Segundos por lado':'Segundos por série'):(e.unit.includes('lado')?'Repetições por lado':'Repetições por série'))+'<input id="repQty" type="number" min="1" max="'+(e.id==='pelvicfloor'?4:300)+'" value="'+x.reps+'"></label></div>'+(loadIds.has(e.id)?loadMarkup(e,x):'')+(isTimed(e)?seriesTimerMarkup(e,x):'')+(e.unit.includes('lado')?'<p class="muted series-note">Uma série inclui os dois lados.</p>':'')+'<h3>Marque as séries feitas</h3><div class="sets" style="margin:10px 0" id="setButtons"></div><div class="row"><small id="setSummary"></small><button class="btn ghost pause" id="restBtn">Descanso 60s</button></div><button class="btn full" style="margin-top:15px" id="nextExercise">'+(i===state.draft.items.length-1?'Voltar ao resumo':'Próximo exercício →')+'</button>');function sets(){ $('setButtons').innerHTML=Array.from({length:x.sets},(_,j)=>'<button class="'+(j<x.done?'on':'')+'" data-set="'+j+'" aria-label="Série '+(j+1)+'" aria-pressed="'+(j<x.done)+'">'+(j<x.done?'✓':j+1)+'</button>').join('');$('setSummary').textContent=x.done+' de '+x.sets+' feitas';save() }sets();$('setButtons').onclick=ev=>{let b=ev.target.closest('[data-set]');if(b){let n=Number(b.dataset.set)+1;x.done=x.done===n?n-1:n;sets()}};$('setQty').onchange=ev=>{x.sets=Math.max(1,Math.min(e.id==='pelvicfloor'?1:10,Math.round(Number(ev.target.value)||1)));x.done=Math.min(x.done,x.sets);ev.target.value=x.sets;sets()};$('repQty').onchange=ev=>{x.reps=Math.max(1,Math.min(e.id==='pelvicfloor'?4:300,Math.round(Number(ev.target.value)||1)));ev.target.value=x.reps;save();if(isTimed(e))mountSeriesTimer(x)};if(isTimed(e))mountSeriesTimer(x);if(loadIds.has(e.id))$('loadKg').onchange=ev=>{const raw=ev.target.value;const n=Number(raw);x.loadKg=raw!==''&&Number.isFinite(n)&&n>=0&&n<=100?Math.round(n*10)/10:null;ev.target.value=x.loadKg??'';save()};$('backSession').onclick=()=>{stopRest();openSession()};$('nextExercise').onclick=()=>{stopRest();i===state.draft.items.length-1?openSession():openSessionExercise(i+1)};$('restBtn').onclick=()=>startRest()}
function loadMarkup(e,x){
 const last=RitmoCoach.samples(state.records,state.draft.date,e.id).find(r=>Number.isFinite(r.loadKg)&&r.loadKg>=0);
 return '<label style="margin:12px 0">'+( ['latraise','frontraise','tricep'].includes(e.id)?'Carga total usada':'Carga total da mochila')+' (kg) · opcional<input id="loadKg" type="number" min="0" max="100" step=".1" placeholder="Sem informação" value="'+(Number.isFinite(x.loadKg)&&x.loadKg>=0?x.loadKg:'')+'"></label><p class="load-note">'+(last?'Último registro com carga: '+last.loadKg.toLocaleString('pt-BR')+' kg · '+last.reps+' '+e.unit+'; use apenas como referência. ':'')+'Registre a carga usada, não uma meta. Comece leve; não aumente peso se a técnica ou a recuperação não estiverem boas.</p>';
}
function isTimed(e){return e.unit.startsWith('seg')}
let seriesInterval=null;
function stopSeriesTimer(){if(seriesInterval!==null)clearInterval(seriesInterval);seriesInterval=null}
function seriesTimerMarkup(e,x){return '<section class="series-timer"><div><small>'+ (e.unit.includes('lado')?'Tempo por lado':'Tempo da série')+'</small><strong id="seriesClock" aria-live="off">'+fmtTime(x.reps)+'</strong></div><div class="series-actions"><button type="button" class="btn ghost" id="seriesReset">Zerar</button><button type="button" class="btn" id="seriesStart">Iniciar</button></div><p class="series-note" id="seriesStatus" role="status">Marque a série somente após concluir'+(e.unit.includes('lado')?' os dois lados':' o tempo')+'.</p></section>'}
function mountSeriesTimer(x){
 stopSeriesTimer();let remaining=x.reps*1000,end=null;
 const clock=$('seriesClock'),start=$('seriesStart'),reset=$('seriesReset'),status=$('seriesStatus');
 if(!clock||!start||!reset||!status)return;
 function paint(){clock.textContent=fmtTime(Math.ceil(remaining/1000));start.textContent=end?'Pausar':remaining===0?'Reiniciar':remaining<x.reps*1000?'Continuar':'Iniciar'}
 function tick(){remaining=Math.max(0,end-Date.now());if(remaining<=0){stopSeriesTimer();end=null;status.textContent='Tempo concluído. Descanse ou troque de lado, se indicado.'}paint()}
 start.onclick=()=>{if(end){tick();stopSeriesTimer();end=null;if(remaining>0)status.textContent='Pausado. Continue quando estiver confortável.';paint();return}if(!remaining)remaining=x.reps*1000;stopRest();const rest=$('restBtn');if(rest)rest.textContent='Descanso '+(x.restSeconds||90)+'s';end=Date.now()+remaining;status.textContent='Em execução. Respire normalmente; pare se houver desconforto.';paint();seriesInterval=setInterval(tick,200)};
 reset.onclick=()=>{stopSeriesTimer();end=null;remaining=x.reps*1000;status.textContent='Cronômetro reiniciado. As séries marcadas continuam salvas.';paint()};
 paint();
}
let restTimer=null;function stopRest(){clearInterval(restTimer);restTimer=null}function startRest(seconds=60){stopRest();let end=Date.now()+Math.max(30,Math.min(180,seconds))*1000;function tick(){let n=Math.max(0,Math.ceil((end-Date.now())/1000)),b=$('restBtn');if(!b){stopRest();return}b.textContent=n?'Descanso '+n+'s':'Descanso concluído ✓';if(!n){stopRest();say('Descanso concluído')}}tick();restTimer=setInterval(tick,250)}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,9)}
function finishSession(){let d=state.draft;let items=d.items.filter(x=>x.done>0);if(!items.length)return;if(items.length!==d.items.length||items.some(x=>x.done<x.sets)){if(!confirm('Salvar apenas as séries realizadas?'))return}state.records.push({id:uid(),type:'strength',name:d.name,date:d.date,created:Date.now(),plan:d.plan,coach:d.coach===true,...(d.category?{category:d.category}:{}),exercises:items});delete state.drafts[d.date+'|'+d.plan];state.draft=null;close();persist('Treino salvo!');renderDraftList();nav('history')}
function fmtTime(s){s=Math.max(0,Math.round(s));let h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')}
const Activity=window.RitmoActivity;
const legacyRun=!state.runDays;
state.runDays=state.runDays&&typeof state.runDays==='object'?state.runDays:{};
state.daySteps=Activity.cleanDaySteps(state.daySteps);
const blankRun=()=>Activity.cleanRun();
let runDay=today;
if(legacyRun&&!state.runDays[runDay]&&state.run&&(state.run.elapsed||state.run.start)){
 const old=state.run;
 state.runDays[runDay]=Activity.cleanRun({...old,elapsed:Number(old.elapsed)||0,mins:(Math.max(0,Number(old.elapsed)||0)/60000).toFixed(2)});
}
state.run=blankRun();
let gpsTracker=new Activity.GpsTracker(),stepDetector=new Activity.StepDetector(),gpsWatch=null,motionHandler=null,wakeLock=null,runEpoch=0,lastCheckpoint=0,motionLast=0,motionFlag='off',sensorStarted=0,routePoints=[];
function elapsed(){return Math.min(86400000,state.run.elapsed+(state.run.start!==null?Math.max(0,Date.now()-state.run.start):0))}
function runActive(){return state.run.start!==null}
function kmValue(){return state.run.gpsEnabled?state.run.gpsMeters/1000:Math.max(0,Number($('runKm').value)||0)}
function stepValue(){const raw=$('runSteps').value;return state.run.motionEnabled?(state.run.motionSeen?state.run.steps:null):(raw!==''&&Activity.count(Number(raw))?Number(raw):null)}
const decimal=(n,d=2)=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
function currentActivityTotals(){
 const day=Activity.totals(state.records,state.daySteps,[today]);
 const week=Activity.totals(state.records,state.daySteps,days(monday()).map(dateKey));
 const date=histDate||today;
 const selected=Activity.totals(state.records,state.daySteps,[runDay]);
 const historyDates=histDate?[histDate]:days(new Date(parseDate(today).getTime()-6*86400000)).map(dateKey);
 const progress=Activity.totals(state.records,state.daySteps,historyDates);
 function card(title,t,foot,link=false){return '<div class="row"><h3>'+title+'</h3><small>'+t.activities+' atividade(s)</small></div><div class="track-total-grid"><div><small>Distância</small><strong>'+decimal(t.km)+' <span>km</span></strong></div><div><small>Passos registrados</small><strong>'+(t.known?t.steps.toLocaleString('pt-BR'):'—')+'</strong></div></div><div class="track-total-foot"><small>'+foot+'</small>'+(link?'<button class="iconbtn" data-nav="run">Registrar →</button>':'')+'</div>'}
 $('homeActivity').innerHTML=card('Sua atividade hoje',day,'Semana: '+decimal(week.km)+' km · '+(week.known?week.steps.toLocaleString('pt-BR')+' passos':'passos não informados'),true);
 $('runDayTotals').innerHTML=card('Atividade de '+parseDate(runDay).toLocaleDateString('pt-BR'),selected,'Atividades salvas + passos adicionais. Não inclui o rascunho.');
 $('activityProgress').innerHTML=card(histDate?'Atividade do dia selecionado':'Atividades nos últimos 7 dias',progress,'Passos medidos ou informados, sem duplicar sessões.');
}
function captureRun(){
 const active=runActive();
 Object.assign(state.run,{mins:$('runMins').value,km:$('runKm').value,kind:$('runKind').value,effort:$('runEffort').value,rpe:$('runRpe').value?Number($('runRpe').value):null,steps:stepValue()});
 // Only checkpoint active time. Loading never resumes tracking or counts time while the page was closed.
 state.runDays[runDay]=Activity.cleanRun({...state.run,elapsed:elapsed(),start:null});
 return save();
}
function autosaveRun(){pace();$('runSaved').textContent=captureRun()?'Rascunho salvo neste dia.':'Armazenamento indisponível; exporte o backup.'}
function stopSensors(){
 runEpoch++;
 if(gpsWatch!==null){try{navigator.geolocation?.clearWatch(gpsWatch)}catch{}gpsWatch=null}
 if(motionHandler){window.removeEventListener?.('devicemotion',motionHandler);motionHandler=null}
 if(wakeLock){try{wakeLock.release().catch(()=>{})}catch{}wakeLock=null}
 gpsTracker.breakSegment();stepDetector.reset();motionFlag='off';
}
function pausedSensorLabels(){
 $('gpsStatus').textContent=state.run.gpsEnabled?(state.run.gpsSeen?'Pausado · '+decimal(state.run.gpsMeters/1000,3)+' km registrados':'Pronto para solicitar localização'):'Desativado · informe km manualmente';
 $('motionStatus').textContent=state.run.motionEnabled?(state.run.motionSeen?'Pausado · '+(state.run.steps??0)+' passos estimados':'Pronto para solicitar movimento'):'Desativado · passos opcionais';
 $('wakeStatus').textContent='Se o navegador oferecer suporte';
}
function renderSensorOptions(){
 const active=runActive();
 $('gpsEnabled').checked=state.run.gpsEnabled;$('motionEnabled').checked=state.run.motionEnabled;
 ['gpsEnabled','motionEnabled','runDate','runKind'].forEach(id=>$(id).disabled=active);
 $('runKm').readOnly=state.run.gpsEnabled;$('runSteps').readOnly=state.run.motionEnabled;$('runMins').readOnly=active;
}
function syncMeasuredFields(){
 if(state.run.gpsEnabled)$('runKm').value=state.run.gpsSeen?(state.run.gpsMeters/1000).toFixed(3):'';
 if(state.run.motionEnabled)$('runSteps').value=state.run.motionSeen?String(state.run.steps??0):'';
}
function pace(){
 const seconds=runActive()||state.run.elapsed>0?elapsed()/1000:Number($('runMins').value)*60;
 const km=kmValue(),steps=stepValue(),val=seconds>0&&km>0?fmtTime(seconds/km):'—';
 $('pace').textContent=val==='—'?'—':val+'/km';$('livePace').textContent=val;
 $('liveKm').textContent=decimal(km);$('liveSteps').textContent=steps===null?'—':steps.toLocaleString('pt-BR');
 $('liveSpeed').textContent=seconds>0&&km>0?decimal(km*3600/seconds,1):'—';
 $('distanceMode').textContent=state.run.gpsEnabled?(state.run.gpsSeen?'Distância estimada por GPS':'GPS aguardando posição'):'Distância informada manualmente';
 $('stepSourceLabel').textContent=steps===null?'não medidos':state.run.motionEnabled?'estimados pelo sensor':'informados';
 $('trackKind').textContent=$('runKind').value||'Corrida leve';
}
function renderSplits(id,splits){
 const clean=Activity.splitList(splits);const el=$(id);if(!el)return;
 if(!clean.length){el.innerHTML='<p class="footertext">As parciais aparecem a cada quilômetro medido pelo GPS.</p>';return}
 const max=Math.max(...clean);
 el.innerHTML='<h3 style="margin-top:12px">Parciais por km</h3><div class="split-table">'+clean.map((sec,i)=>'<div class="split-row"><span>km '+(i+1)+'</span><span class="split-bar"><i style="width:'+Math.max(8,Math.min(100,sec/max*100))+'%"></i></span><b>'+fmtTime(sec)+'</b></div>').join('')+'</div>';
}
function renderRoute(){
 const c=$('routeCanvas'),g=c?.getContext?.('2d'),w=c?.width||640,h=c?.height||290;
 $('routeStatus').textContent=routePoints.length>1?'Traçado atual':state.run.gpsEnabled?'Aguardando percurso':'GPS desativado';
 if(!g)return;
 g.clearRect(0,0,w,h);g.fillStyle='#edf3e7';g.fillRect(0,0,w,h);
 g.strokeStyle='#d8e4d1';g.lineWidth=1;
 for(let x=0;x<w;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
 for(let y=0;y<h;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 if(routePoints.length<2){g.font='600 20px system-ui';g.fillStyle='#536b58';g.textAlign='center';g.fillText('Seu trajeto aparecerá aqui',w/2,h/2);return}
 const lat0=routePoints[0].lat,lon0=routePoints[0].lon,px=routePoints.map(p=>({x:(p.lon-lon0)*Math.cos(lat0*Math.PI/180),y:-(p.lat-lat0),break:p.break}));
 const minX=Math.min(...px.map(p=>p.x)),maxX=Math.max(...px.map(p=>p.x)),minY=Math.min(...px.map(p=>p.y)),maxY=Math.max(...px.map(p=>p.y));
 const scale=Math.min((w-70)/Math.max(maxX-minX,.00001),(h-70)/Math.max(maxY-minY,.00001));
 const X=p=>w/2+(p.x-(minX+maxX)/2)*scale,Y=p=>h/2+(p.y-(minY+maxY)/2)*scale;
 g.strokeStyle='#145b40';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';g.beginPath();px.forEach((p,i)=>i===0||p.break?g.moveTo(X(p),Y(p)):g.lineTo(X(p),Y(p)));g.stroke();
 for(const [p,color] of [[px[0],'#48775a'],[px.at(-1),'#e08759']]){g.beginPath();g.arc(X(p),Y(p),7,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}
}
function runTick(){
 const t=elapsed(),active=runActive();$('runClock').textContent=fmtTime(t/1000);
 $('startRun').textContent=active?'Pausar':t?'Continuar':'Iniciar atividade';$('reviewRun').textContent=active?'Finalizar e revisar':'Revisar e salvar';
 $('trackState').textContent=active?'Em atividade':t?'Pausado':'Pronto';$('trackState').classList.toggle('active',active);
 if(active)$('runMins').value=(t/60000).toFixed(2);
 if(active&&state.run.motionEnabled&&['waiting','active'].includes(motionFlag)&&Date.now()-(motionLast||sensorStarted)>8000)$('motionStatus').textContent='Sem leitura de movimento · confira as permissões ou registre manualmente.';
 if(active&&t>=86400000){pauseRun('Limite de 24 horas atingido. Revise e salve a atividade.');return}
 pace();
 if(active&&Date.now()-lastCheckpoint>=10000){lastCheckpoint=Date.now();autosaveRun()}
}
function loadRun(date){
 stopSensors();runDay=date;state.run=Activity.cleanRun(state.runDays[date]||{});
 // Preserve a manually entered time in old drafts that had no running timer.
 if(!state.run.elapsed&&Number(state.run.mins)>0)state.run.elapsed=Math.min(86400000,Number(state.run.mins)*60000);
 gpsTracker=new Activity.GpsTracker({meters:state.run.gpsMeters,splits:state.run.splits});routePoints=[];
 $('runDate').value=date;$('runMins').value=state.run.mins|| (state.run.elapsed?(state.run.elapsed/60000).toFixed(2):'');
 $('runKm').value=state.run.km;$('runSteps').value=state.run.steps===null?'':String(state.run.steps);
 $('runKind').value=state.run.kind;$('runEffort').value=state.run.effort;$('runRpe').value=state.run.rpe===null?'':String(state.run.rpe);
 $('extraSteps').value=Activity.count(state.daySteps[date])?String(state.daySteps[date]):'';
 $('extraStepsStatus').textContent='';$('trackNotice').textContent=state.run.elapsed?'Rascunho recuperado, sensores pausados.':'Ative os sensores abaixo para medir; ou preencha o registro manual.';
 renderSensorOptions();pausedSensorLabels();syncMeasuredFields();runTick();renderRoute();renderSplits('liveSplits',state.run.splits);currentActivityTotals();
}
function pauseRun(message='Atividade pausada. Continue quando estiver confortável.'){
 if(!runActive())return;
 state.run.elapsed=elapsed();state.run.start=null;stopSensors();$('runMins').value=(state.run.elapsed/60000).toFixed(2);
 $('trackNotice').textContent=message;pausedSensorLabels();renderSensorOptions();syncMeasuredFields();autosaveRun();runTick();
}
async function startWake(epoch){
 if(!$('wakeEnabled').checked||!runActive())return;
 if(!navigator.wakeLock?.request){$('wakeStatus').textContent='Recurso não disponível neste navegador';return}
 try{const lock=await navigator.wakeLock.request('screen');
  if(epoch!==runEpoch||!runActive()||!$('wakeEnabled').checked){await lock.release();return}
  wakeLock=lock;$('wakeStatus').textContent='Tela mantida acesa durante a atividade';
  lock.addEventListener?.('release',()=>{if(wakeLock===lock){wakeLock=null;$('wakeStatus').textContent='Tela não está mais mantida acesa.'}});
 }catch{$('wakeStatus').textContent='Não foi possível manter a tela acesa.'}
}
function startGps(epoch){
 if(!state.run.gpsEnabled)return;
 $('gpsStatus').textContent='Buscando sinal de GPS…';
 if(!navigator.geolocation?.watchPosition){$('gpsStatus').textContent='GPS indisponível. Pause e use o registro manual.';return}
 try{gpsWatch=navigator.geolocation.watchPosition(position=>{
   if(epoch!==runEpoch||!runActive())return;
   const result=gpsTracker.add(position,elapsed()/1000);
   if(['anchor','moved','still'].includes(result.status)){
    state.run.gpsSeen=true;state.run.gpsMeters=gpsTracker.meters;state.run.splits=[...gpsTracker.splits];
    $('gpsStatus').textContent='GPS ativo · precisão aproximada '+result.accuracy+' m';
    if(result.point){routePoints.push({...result.point,break:result.break===true});if(routePoints.length>2500)routePoints.shift();renderRoute()}
    syncMeasuredFields();pace();renderSplits('liveSplits',state.run.splits);
   }else if(result.status==='weak'){$('gpsStatus').textContent='Sinal pouco preciso ('+result.accuracy+' m) · distância não incrementada'}
   else if(result.status==='jump'){$('gpsStatus').textContent='Movimento incompatível com corrida · ponto ignorado'}
 },error=>{
   if(epoch!==runEpoch||!runActive())return;
   $('gpsStatus').textContent=error?.code===1?'Permissão de GPS negada. Pause e desative o GPS para informar km.':'GPS sem sinal · aguardando localização.';
   gpsTracker.breakSegment();
 },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
 }catch{$('gpsStatus').textContent='Não foi possível acessar o GPS. Use registro manual.'}
}
async function startMotion(epoch){
 if(!state.run.motionEnabled)return;
 const Motion=window.DeviceMotionEvent;
 if(!Motion){motionFlag='unsupported';$('motionStatus').textContent='Sensor de movimento não disponível neste navegador.';return}
 try{
  // Called directly by the Iniciar click, before any asynchronous GPS result.
  if(typeof Motion.requestPermission==='function'&&await Motion.requestPermission()!=='granted'){if(epoch===runEpoch){motionFlag='denied';$('motionStatus').textContent='Permissão de movimento negada. Pause e informe passos manualmente.'}return}
  if(epoch!==runEpoch||!runActive())return;
  motionFlag='waiting';motionLast=0;$('motionStatus').textContent='Aguardando movimento do celular…';
  motionHandler=event=>{
   if(epoch!==runEpoch||!runActive())return;
   const r=stepDetector.add(event,Date.now());if(!r.valid)return;
   motionLast=Date.now();motionFlag='active';
   if(!state.run.motionSeen){state.run.motionSeen=true;state.run.steps=0}
   if(r.step)state.run.steps=Math.min(200000,(state.run.steps??0)+1);
   $('motionStatus').textContent='Sensor ativo · contagem estimada';
   if(r.step||$('runSteps').value===''){syncMeasuredFields();pace()}
  };
  window.addEventListener('devicemotion',motionHandler);
 }catch{if(epoch===runEpoch){motionFlag='denied';$('motionStatus').textContent='Não foi possível acessar o sensor de movimento.'}}
}
$('startRun').onclick=()=>{
 if(runActive()){pauseRun();return}
 if(runDay!==dateKey()){say('Sensores ao vivo só estão disponíveis na data de hoje. Use o registro manual para outro dia.');return}
 if(coachSettings(runDay).symptoms==='yes'){say('Você informou sintomas. Não retome a atividade que os provocou sem avaliação.');return}
 if(!state.run.elapsed&&Number($('runMins').value)>0)state.run.elapsed=Math.min(86400000,Number($('runMins').value)*60000);
 state.run.start=Date.now();sensorStarted=Date.now();lastCheckpoint=Date.now();const epoch=++runEpoch;
 gpsTracker=new Activity.GpsTracker({meters:state.run.gpsMeters,splits:state.run.splits});stepDetector.reset();
 $('trackNotice').textContent='Mantenha esta tela aberta. Você pode pausar a qualquer momento.';
 renderSensorOptions();startMotion(epoch);startGps(epoch);startWake(epoch);runTick();autosaveRun();
};
$('reviewRun').onclick=()=>{if(runActive())pauseRun('Atividade pausada para revisão. Confira os dados e salve.');$('runForm').scrollIntoView({behavior:'smooth',block:'start'})};
$('resetRun').onclick=()=>{
 if((elapsed()>0||kmValue()>0||stepValue()>0)&&!confirm('Zerar tempo, distância e passos deste rascunho? Os registros já salvos não serão alterados.'))return;
 stopSensors();const keep={gpsEnabled:state.run.gpsEnabled,motionEnabled:state.run.motionEnabled,kind:$('runKind').value,effort:$('runEffort').value,rpe:state.run.rpe};
 state.runDays[runDay]={...blankRun(),...keep};loadRun(runDay);autosaveRun();
};
$('gpsEnabled').onchange=e=>{
 if(runActive()){renderSensorOptions();return}
 if(e.target.checked&&Number($('runKm').value)>0&&!state.run.gpsEnabled&&!confirm('Ativar GPS substitui a distância manual deste rascunho. Continuar?')){renderSensorOptions();return}
 const old=state.run.gpsEnabled;state.run.gpsEnabled=e.target.checked;
 if(old!==state.run.gpsEnabled){state.run.gpsMeters=0;state.run.gpsSeen=false;state.run.splits=[];routePoints=[];if(state.run.gpsEnabled)$('runKm').value=''}
 gpsTracker=new Activity.GpsTracker();renderSensorOptions();pausedSensorLabels();renderRoute();renderSplits('liveSplits',[]);autosaveRun();
};
$('motionEnabled').onchange=e=>{
 if(runActive()){renderSensorOptions();return}
 if(e.target.checked&&stepValue()>0&&!state.run.motionEnabled&&!confirm('Ativar sensor substitui os passos manuais deste rascunho. Continuar?')){renderSensorOptions();return}
 if(state.run.motionEnabled!==e.target.checked){state.run.motionEnabled=e.target.checked;state.run.motionSeen=false;if(state.run.motionEnabled){state.run.steps=null;$('runSteps').value=''}}
 renderSensorOptions();pausedSensorLabels();autosaveRun();
};
$('wakeEnabled').onchange=e=>{if(e.target.checked&&runActive())startWake(runEpoch);else if(!e.target.checked&&wakeLock){wakeLock.release().catch(()=>{});wakeLock=null;$('wakeStatus').textContent='Desativado'}};
$('runMins').addEventListener('input',()=>{if(!runActive()){
 state.run.elapsed=Math.min(86400000,Math.max(0,Number($('runMins').value)||0)*60000);
 // Changing duration invalidates GPS per-km timings; keep measured distance, no fabricated splits.
 if(state.run.splits.length){state.run.splits=[];gpsTracker=new Activity.GpsTracker({meters:state.run.gpsMeters});renderSplits('liveSplits',[])}
 }runTick();autosaveRun()});
['runKm','runSteps','runKind','runEffort','runRpe'].forEach(id=>$(id).addEventListener('input',autosaveRun));
$('runDate').onchange=e=>{const next=e.target.value;if(!next)return;if(runActive())pauseRun();captureRun();loadRun(next)};
$('extraStepsForm').onsubmit=e=>{
 e.preventDefault();const val=$('extraSteps').value;
 if(val==='')delete state.daySteps[runDay];else if(!Activity.count(Number(val))){say('Informe uma quantidade inteira de passos.');return}else state.daySteps[runDay]=Number(val);
 persist('Passos adicionais salvos.');currentActivityTotals();$('extraStepsStatus').textContent='Registro atualizado para esta data.';
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&runActive())pauseRun('Pausado porque a tela ficou inativa. Retome manualmente.')});
window.addEventListener('pagehide',()=>{if(runActive())pauseRun('Pausado ao sair da página.')});
document.addEventListener('click',e=>{if(e.target.closest?.('#accountButton')&&runActive())pauseRun('Pausado ao abrir a conta.')});
$('runForm').onsubmit=e=>{
 e.preventDefault();
 if(runActive())pauseRun();
 const km=kmValue(),seconds=Math.round(elapsed()/1000),steps=stepValue();
 if(!(seconds>0&&seconds<=86400&&Number.isFinite(km)&&km>=0&&km<=200&&(km>0||steps>0))){say('Informe tempo e distância ou passos válidos antes de salvar.');return}
 const measured=state.run.gpsEnabled&&state.run.gpsSeen;
 const record={id:uid(),type:'run',date:runDay,name:$('runKind').value,km:Math.round(km*1000)/1000,seconds,steps,effort:$('runEffort').value,rpe:$('runRpe').value?Number($('runRpe').value):null,created:Date.now(),distanceSource:measured?'gps':state.run.gpsEnabled?'unavailable':'manual',stepsSource:steps===null?'unavailable':state.run.motionEnabled?'sensor':'manual',splits:measured?Activity.splitList(state.run.splits):[]};
 state.records.push(record);delete state.runDays[runDay];loadRun(runDay);persist('Atividade salva!');nav('history');
};
loadRun(runDay);setInterval(runTick,500);
function showRecord(id){let r=state.records.find(x=>x.id===id);if(!r)return;modal('Registro salvo','<h2>'+esc(r.name)+'</h2><p class="muted">'+parseDate(r.date).toLocaleDateString('pt-BR')+'</p><div class="card stack section">'+(r.type==='run'?'<div class="row"><b>Distância</b><span>'+decimal(r.km,3)+' km · '+(r.distanceSource==='gps'?'GPS':r.distanceSource==='unavailable'?'não medida':'manual')+'</span></div><div class="row"><b>Tempo</b><span>'+fmtTime(r.seconds)+'</span></div><div class="row"><b>Ritmo</b><span>'+(r.km>0?fmtTime(r.seconds/r.km)+'/km':'—')+'</span></div><div class="row"><b>Passos</b><span>'+(Activity.count(r.steps)?r.steps.toLocaleString('pt-BR')+' · '+(r.stepsSource==='native'?'sensor Android':r.stepsSource==='sensor'?'estimados':'manuais'):'Não informados')+'</span></div><div class="row"><b>Esforço</b><span>'+esc(r.effort)+(validRpe(r.rpe)?' · '+r.rpe+'/10':'')+'</span></div>'+'<div id="runRecordVisual"></div>'+(r.splits?.length?'<div id="recordSplits"></div>':''):r.exercises.map(x=>'<div class="row"><b>'+esc(exercises.find(y=>y.id===x.id)?.name||x.id)+'</b><span>'+x.done+' × '+x.reps+' '+(exercises.find(y=>y.id===x.id)?.unit||'')+(Number.isFinite(x.loadKg)?' · '+x.loadKg+' kg':'')+(validRpe(x.rpe)?' · '+x.rpe+'/10':'')+'</span></div>').join(''))+'</div>');if(r.type==='run'){window.RitmoRun?.renderRecord($('runRecordVisual'),r);if(r.splits?.length)renderSplits('recordSplits',r.splits)}}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.nav)nav(d.nav);else if(d.resume){state.draft=state.drafts[d.resume];if(state.draft){save();openSession()}}else if(d.plan)startPlan(d.plan);else if(d.ex)showExercise(d.ex);else if(d.single)startPlan('single:'+d.single);else if(d.session!==undefined)openSessionExercise(Number(d.session));else if(d.filter){filter=d.filter;renderLibrary()}else if(d.hfilter){histFilter=d.hfilter;renderHistory()}else if(d.record)showRecord(d.record);else if(d.delete&&confirm('Excluir este registro?')){state.records=state.records.filter(r=>r.id!==d.delete);persist('Registro excluído.')}else if(d.day){let ds=state.records.filter(r=>r.date===d.day);let p=schedule[parseDate(d.day).getDay()];modal('Agenda', '<h2>'+parseDate(d.day).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'</h2><p>'+ (p==='rest'?'Descanso':p==='run'?'Corrida leve':plans[p].name)+'</p><div class="card section">'+(ds.length?ds.map(r=>'<p>✓ '+esc(r.name)+'</p>').join(''):'<p class="muted">Nenhum registro neste dia.</p>')+'</div>')}});
document.addEventListener('change',e=>{if(e.target.dataset.habit){state.habits[today]={...(state.habits[today]||{}),[e.target.dataset.habit]:e.target.checked};save();$('habitCount').textContent=habits.filter(x=>state.habits[today][x[0]]).length+'/4'}});
$('exportBtn').onclick=()=>{let blob=new Blob([JSON.stringify({format:'ritmo-v1',runGoals:state.runGoals,records:state.records,habits:state.habits,food:state.food,water:state.water,profile:state.profile,mealPlans:state.mealPlans,checkins:state.checkins,coachDays:state.coachDays,coachPrefs:state.coachPrefs,runDays:state.runDays,daySteps:state.daySteps,draft:state.draft,drafts:state.drafts,formDrafts:state.formDrafts},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ritmo-backup-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let j=JSON.parse(await f.text());if(j.format!=='ritmo-v1'||!Array.isArray(j.records)||j.records.length>10000||!j.records.every(r=>r&&typeof r.id==='string'&&typeof r.name==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&Number.isFinite(r.created)&&(r.type==='run'?Number.isFinite(r.km)&&r.km>=0&&r.km<=200&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<=86400&&typeof r.effort==='string'&&(r.steps==null||Activity.count(r.steps))&&(r.km>0||r.steps>0):r.type==='strength'&&Array.isArray(r.exercises)&&r.exercises.every(x=>exercises.some(e=>e.id===x.id)&&Number.isInteger(x.done)&&x.done>0&&Number.isFinite(x.reps)&&x.reps>0))))throw Error();let by=new Map(state.records.map(r=>[r.id,r]));j.records.forEach(r=>{if(r.type==='run'&&r.route){const route=window.RitmoRun?.cleanRoute(r.route)||[];if(route.length>=2)r.route=route;else delete r.route;}by.set(r.id,r);});if(j.runGoals&&window.RitmoRun)state.runGoals=window.RitmoRun.cleanGoals(j.runGoals);state.records=[...by.values()];if(j.habits&&typeof j.habits==='object'&&!Array.isArray(j.habits))state.habits=Object.fromEntries([...new Set([...Object.keys(state.habits),...Object.keys(j.habits)])].map(k=>[k,{...state.habits[k],...j.habits[k]}]));mergeNutrition(j);state.daySteps={...state.daySteps,...Activity.cleanDaySteps(j.daySteps)};if(runActive())pauseRun();if(j.runDays&&typeof j.runDays==='object')for(const [k,v] of Object.entries(j.runDays)){if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&v&&typeof v==='object'&&Number.isFinite(v.elapsed)&&v.elapsed>=0)state.runDays[k]=Activity.cleanRun(v)}if(j.drafts&&typeof j.drafts==='object')for(const d of Object.values(j.drafts)){if(d&&typeof d.name==='string'&&typeof d.plan==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&Array.isArray(d.items)&&d.items.length&&d.items.every(x=>exercises.some(e=>e.id===x.id)&&Number.isInteger(x.sets)&&x.sets>=1&&x.sets<=10&&Number.isFinite(x.reps)&&Number.isInteger(x.done)&&x.done>=0&&x.done<=x.sets))state.drafts[d.date+'|'+d.plan]=d}if(j.formDrafts&&typeof j.formDrafts==='object')state.formDrafts={...j.formDrafts,...state.formDrafts};if(!state.draft&&j.draft&&Array.isArray(j.draft.items)&&j.draft.items.length&&j.draft.items.every(x=>exercises.some(e=>e.id===x.id)&&Number.isInteger(x.sets)&&x.sets>=1&&x.sets<=10&&Number.isFinite(x.reps)&&Number.isInteger(x.done)&&x.done>=0&&x.done<=x.sets))state.draft=j.draft;loadRun(runDay);persist('Backup importado!');renderNutrition()}catch(err){say('Arquivo inválido. Escolha um backup do Ritmo.')}e.target.value=''};
$('todayLabel').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});$('workouts').innerHTML=['I','J','M','K','L'].map(cardPlan).join('')+['A','B','C'].map(cardPlan).join('')+runCard+['D','G','H','E','F'].map(cardPlan).join('');$('trainCards').innerHTML=$('workouts').innerHTML;renderHome();renderLibrary();renderHistory();
// Ilustrações Canvas 2.0: movimento mais fluido, cenário em camadas e renderização eficiente.
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// O relógio de cada demonstração exclui pausas e tempo em segundo plano.
 function draw(c,t,rect=c.getBoundingClientRect()){
 if(!rect.width||!rect.height)return;
 const w=c.clientWidth||rect.width,h=c.clientHeight||rect.height,dpr=Math.min(devicePixelRatio||1,2);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const g=c.getContext('2d');if(!g)return;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const dark=c.hasAttribute('data-dark'),a=c.dataset.anim,model=c.dataset.model||profileModel(),shinobiAtlas=shinobiAtlases[model],male=model==='man';
 g.fillStyle=dark?'#d0d8bd':'#f1ecdc';g.fillRect(0,0,w,h);const scale=Math.min(w/320,h/210);g.save();g.translate((w-320*scale)/2,(h-210*scale)/2);g.scale(scale,scale);
 // Personagem adulta com roupa esportiva e cabelo preso.
 const ink='#302335',skin=['#d9946c','#ae6247'],skinFar=['#bd7657','#884934'],shirt=['#1e9f98','#10636b'],pants=['#48416c','#302a4d'],farPants=['#373255','#211d39'];
 const bg=g.createLinearGradient(0,0,320,210);bg.addColorStop(0,dark?'#dae4db':'#f4f7f3');bg.addColorStop(1,dark?'#a9c5bc':'#d8e5df');g.fillStyle=bg;g.fillRect(0,0,320,210);
 // Paper grain, subtle ink hatching, and a consistent training mat.
 for(let i=0;i<23;i++){let x=(i*71+17)%320,y=(i*37+11)%180;g.fillStyle='#6f74570e';g.fillRect(x,y,2+(i%3),1)}
 g.fillStyle='#9cb3aa';g.fillRect(16,188,288,5);g.fillStyle='#31685d';g.fillRect(16,186,288,4);g.fillStyle='#8ec5ac';g.fillRect(16,186,288,1);
 const ground=188,clock=t/1000;
 const p=(1-Math.cos(clock*2*Math.PI/3.4))/2;
 const V=(x,y)=>[x,y],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),perp=a=>[-a[1],a[0]],mix=(a,b,p)=>add(a,mul(sub(b,a),p)),angle=(a,n,r)=>add(a,[Math.sin(n)*r,Math.cos(n)*r]);
 function oval(x,y,rx,ry,fill){g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
 function stroke(a,b,col,width){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineWidth=width;g.lineCap='round';g.stroke()}
 function shape(points,fill){g.fillStyle=fill;g.beginPath();g.moveTo(...points[0]);points.slice(1).forEach(q=>g.lineTo(...q));g.closePath();g.fill()}
 function segment(a,b,r1,r2,colors){
  const v=unit(sub(b,a)),n=perp(v),x=add(a,mul(n,r1)),y=add(a,mul(n,-r1)),z=add(b,mul(n,-r2)),q=add(b,mul(n,r2));
  g.fillStyle=colors[0];g.strokeStyle=ink;g.lineWidth=1.15;g.lineJoin='round';g.beginPath();g.moveTo(...x);g.quadraticCurveTo(...add(mix(a,b,.42),mul(n,(r1+r2)*.54)),...q);g.quadraticCurveTo(...add(b,mul(v,r2*.72)),...z);g.quadraticCurveTo(...add(mix(a,b,.53),mul(n,-(r1+r2)*.52)),...y);g.quadraticCurveTo(...sub(a,mul(v,r1*.55)),...x);g.closePath();g.fill();g.stroke();
  // Hard-edged shadow on one side, with a small reflected highlight.
  g.fillStyle=colors[1];g.beginPath();g.moveTo(...mix(a,x,.47));g.quadraticCurveTo(...add(mix(a,b,.45),mul(n,r1*.68)),...mix(b,q,.25));g.quadraticCurveTo(...add(b,mul(v,r2*.55)),...z);g.quadraticCurveTo(...mix(a,b,.45),...mix(a,y,.07));g.closePath();g.fill();
  stroke(add(mix(a,b,.17),mul(n,-r1*.58)),add(mix(a,b,.62),mul(n,-r2*.5)),colors===shirt||colors===pants||colors===farPants?'#787b7055':'#f8dfc77a',1);
 }
 function joint(a,b,l1,l2,side){let d=sub(b,a),real=len(d),n=unit(d),r=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,real)),x=(r*r+l1*l1-l2*l2)/(2*r),y=Math.sqrt(Math.max(0,l1*l1-x*x));return add(add(a,mul(n,x)),mul(perp(n),side*y))}
 // Articulated realistic 2D cutouts: all motions reuse the exact same character asset.
 let frontArt=false,faceDir=1;
 function art(i,x,y,w,h){const r=shinobiAtlas.parts[i];g.drawImage(shinobiAtlas.image,...r,x,y,w,h)}
 function part(i,a,b,width,overlap=2,far=false){
   const delta=sub(b,a),length=len(delta);if(length<.1)return;
   g.save();g.translate(...a);g.rotate(Math.atan2(-delta[0],delta[1]));
   if(far)g.globalAlpha=.91;
   if(i===8||i===14||i===16){
    // Rounded tapered knee cap: prevents a visible rectangular edge when the leg bends.
    const r=width*.5,tip=width*.27,end=length+overlap;
    g.beginPath();g.moveTo(-r,-overlap);g.quadraticCurveTo(-r,length*.28,-tip,length*.91);g.quadraticCurveTo(-tip,end,0,end);g.quadraticCurveTo(tip,end,tip,length*.91);g.quadraticCurveTo(r,length*.28,r,-overlap);g.closePath();g.clip();
   }
   art(i,-width/2,-overlap,width,length+2*overlap);g.restore()
 }
 function artShoe(ank,toe,far){
   const d=sub(toe,ank);g.save();g.translate(...ank);
   if(far)g.globalAlpha=.91;
   if(frontArt){art(11,-8,-5,16,10)}
   else{
    g.rotate(Math.atan2(d[1],Math.abs(d[0])||1));if(d[0]<0)g.scale(-1,1);
    art(10,-5,-7,Math.max(15,Math.min(25,len(d)+8)),12);
   }
   g.restore()
 }
 function foot(ank,toe,far){if(shinobiAtlas){artShoe(ank,toe,far);return}const n=unit(sub(toe,ank)),up=perp(n),sc=far?skinFar:skin,back=sub(ank,mul(n,4));segment(back,toe,4.8,3.1,sc);stroke(add(toe,mul(up,-1.6)),sub(toe,mul(n,4)),'#755747',.8);stroke(add(ank,mul(up,2)),add(toe,mul(up,2)),'#71604a',.7)}
 function leg(h,k,f,toe,far=false){if(shinobiAtlas){part(frontArt?(far&&shinobiAtlas.parts[16]?16:14):8,h,k,male?23:21,3,far);part(frontArt?15:9,k,f,13,3,far);artShoe(f,toe,far);return}const cloth=far?farPants:pants,sc=far?skinFar:skin;segment(h,k,12.2,7.4,cloth);segment(k,f,7,3.8,cloth);segment(k,mix(k,f,.32),7.4,6.3,cloth);const n=perp(unit(sub(k,h)));stroke(add(mix(h,k,.15),mul(n,-6)),add(mix(h,k,.72),mul(n,-3)),'#8c8a777a',1.1);stroke(add(mix(k,f,.18),mul(n,-2)),add(mix(k,f,.65),mul(n,-1)),'#916f58',.7);foot(f,toe,far)}
 function arm(s,e,h,far=false){
  if(shinobiAtlas){part(frontArt?12:4,s,e,13.5,2.4,far);part(frontArt?13:5,e,h,9.5,2.3,far);
   const d=unit(sub(h,e));part(6,sub(h,mul(d,2.5)),add(h,mul(d,4.5)),8,1,far);return}
  const sc=far?skinFar:skin;segment(s,e,6.8,4.3,sc);segment(e,h,4.5,3,sc);
  const n=perp(unit(sub(h,e)));stroke(add(mix(s,e,.27),mul(perp(unit(sub(e,s))),-3)),add(mix(s,e,.71),mul(perp(unit(sub(e,s))),-1.8)),'#99745c',.9);
  // Charcoal cloth wraps on wrists: thin overlapping ink lines.
  segment(mix(e,h,.63),mix(e,h,.94),3.9,3.3,['#777569','#484a43']);for(let i=0;i<3;i++){let q=mix(e,h,.67+i*.1);stroke(add(q,mul(n,-3.7)),add(q,mul(n,3.7)),'#303831',.8)}
  oval(h[0],h[1],4.2,3.4,ink);oval(h[0]-.3,h[1]-.4,3.5,2.7,sc[0]);stroke([h[0]-1,h[1]+1.5],[h[0]+2,h[1]+1.5],'#86614d',.65);
 }
 function clothes(hip,sh,front=false){
  if(shinobiAtlas){
   const delta=sub(hip,sh),l=len(delta);g.save();g.translate(...sh);g.rotate(Math.atan2(-delta[0],delta[1]));if(!front&&faceDir<0)g.scale(-1,1);
   const w=front?(male?43:38):(male?33:30);art(front?2:3,-w/2,-7,w,l+17);g.restore();return;
  }
  const n=unit(sub(sh,hip)),side=perp(n),point=(q,x)=>add(mix(hip,sh,q),mul(side,x));
  const waist=point(.37,0),width=front?16:12;
  segment(hip,waist,width,10,pants);
  segment(waist,point(.92,0),10,front?17:13,shirt);
  segment(point(.33,-10),point(.33,10),1.6,1.6,['#96eee1','#5dc4bc']);
  stroke(point(.45,-7),point(.8,-10),'#95ecdc',1.1);
  if(front&&a!=='angel')shape([point(.99,-7),point(.99,7),point(.78,0)],skin[0]);
 }
 function torso(hip,sh,head,dir=1){faceDir=dir;clothes(hip,sh);profileHead(hip,sh,head,dir)}
 function face(head,rotation=0,dir=1,front=false){
  g.save();g.translate(...head);g.rotate(rotation);g.scale(dir,1);
  if(shinobiAtlas){art(front?0:1,front?-12.5:-15,-21,front?25:29,34);g.restore();return}
  const bun=front?0:-8;
  oval(bun,-12,6.9,6.3,ink);oval(bun-1,-14,4.5,2.7,'#614258');
  stroke([bun-4,-10],[bun+4,-9],'#71dacf',2.5);
  oval(0,0,10.6,12,ink);
  oval(front?0:2,1,8.6,10.6,skin[0]);
  if(front){
   shape([[-10,3],[-10,-7],[-4,-11],[5,-11],[10,-6],[10,4],[6,-3],[2,-7],[-7,-2]],ink);
   for(const d of [-1,1]){
    stroke([d*2,-1],[d*6,-1.5],ink,1);
    oval(d*4,1,1,1.15,ink);oval(d*5,4,2,1,'#c67760');
   }
   stroke([-1,2],[0,4],skin[1],.8);stroke([-2,7],[2,7],'#843e41',1.2);
  }else{
   shape([[-10,3],[-9,-7],[0,-12],[8,-8],[10,-5],[3,-7],[-3,0],[-5,7],[-9,5]],ink);
   oval(-4,2,2.4,3,skin[0]);oval(-4,4,1,1,'#ffe1ac');
   shape([[9,-2],[12,3],[9,4]],skin[0]);
   stroke([4,-1],[8,-1.6],ink,1);oval(6,1,1,1.1,ink);
   stroke([6,6],[9,6],'#843e41',1.1);
  }
  if(male){if(front)shape([[-8,4],[-6,9],[0,11],[6,9],[8,4],[5,7],[0,8],[-5,7]],ink);else shape([[2,4],[5,9],[8,10],[10,6],[9,5],[7,7]],ink)}
  stroke([-7,-6],[-2,-9],'#83576a',1.2);
  g.restore();
 }
 function profileHead(hip,sh,head,dir=1){const n=unit(sub(sh,hip));if(shinobiAtlas){part(7,add(head,mul(n,-7)),add(sh,mul(n,-2)),13,1)}else segment(add(sh,mul(n,5)),head,5.8,6.1,skin);face(head,Math.atan2(n[0],-n[1]),dir)}
 function frontTorso(hip,sh,head){clothes(hip,sh,true);if(shinobiAtlas){part(7,add(head,[0,6]),add(sh,[0,1]),14,1)}else segment(add(sh,[0,-4]),head,6,6,skin);face(head,0,1,true)}
 function bottle(h){g.save();g.translate(h[0],h[1]);g.fillStyle='#8ca6a0';g.strokeStyle=ink;g.lineWidth=1;g.beginPath();safeRoundRect(-4,-8,8,18,2);g.fill();g.stroke();g.fillStyle='#4c6057';g.fillRect(-3,-10,6,3);g.fillStyle='#d5e0ca';g.fillRect(-3,-1,6,5);g.restore()}
 function frontRig(hip,sh,head,legs,arms){
  frontArt=true;
  [-1,1].forEach((side,i)=>{const x=legs[i],h=add(hip,[side*9,0]);leg(h,x.k||joint(h,x.f,39,39,side),x.f,x.toe,side<0)});
  frontTorso(hip,sh,head);
  [-1,1].forEach((side,i)=>{const x=arms[i],h=add(sh,[side*15,1]);arm(h,x.e||joint(h,x.h,24,23,-side),x.h,side<0)});
  frontArt=false;
 }
 function safeRoundRect(x,y,w,h,r){if(typeof g.roundRect==='function')g.roundRect(x,y,w,h,r);else {g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()}}
 function backpack(h){const x=h[0],y=h[1]+8;g.fillStyle='#a86b43';g.beginPath();safeRoundRect(x-12,y-5,24,22,5);g.fill();g.strokeStyle='#634b37';g.lineWidth=2;g.beginPath();safeRoundRect(x-5,y-11,10,8,3);g.stroke();stroke([x-7,y+7],[x+7,y+7],'#d19a68',2)}
 function shadow(x,rx){oval(x,ground+2,rx,4,'#333d2826')}
 function rig(hip,sh,head,feet,hands,options={}){
 const far=options.far||[-5,0],a1=feet[0],a2=feet[1],h1=hands[0],h2=hands[1],hfar=add(hip,far),sfar=add(sh,far);
 leg(hfar,a1.k||joint(hfar,a1.f,39,39,a1.side??-1),a1.f,a1.toe,true);arm(sfar,h1.e||joint(sfar,h1.h,24,23,h1.side??1),h1.h,true);
 leg(hip,a2.k||joint(hip,a2.f,39,39,a2.side??-1),a2.f,a2.toe);torso(hip,sh,head,options.dir??1);arm(sh,h2.e||joint(sh,h2.h,24,23,h2.side??1),h2.h)
 }
 const ft=(x,y=181,tx=x+14,ty=y+2,side=-1)=>({f:[x,y],toe:[tx,ty],side});
 const hand=(x,y,side=1)=>({h:[x,y],side});
 if(a==='run'){
   // Stance moves backward on the ground, swing advances forward above it.
   const cycle=(clock/0.72)%1;
   function stride(q,z){q=(q+1)%1;let x,y,tip; if(q<.43){let u=q/.43;x=177-58*u;y=181;tip=[x+13,183]}else{let u=(q-.43)/.57;x=119+58*(.5-.5*Math.cos(Math.PI*u));y=181-42*Math.sin(Math.PI*u);tip=[x+12,y+5*Math.sin(Math.PI*u)]}return {f:[x+z,y],toe:[tip[0]+z,tip[1]],side:-1}}
   let bob=-4*Math.abs(Math.sin(cycle*Math.PI*2)),hip=[151,111+bob],sh=[164,67+bob],head=[175,42+bob];
   function swing(q){let r=Math.sin((q+.12)*2*Math.PI),e=angle(sh,-.35-.85*r,24),h=angle(e,2.05-.65*r,23);return {e,h}}
   shadow(150,55);for(let i=0;i<7;i++){let x=320-((clock*100+i*52)%350);stroke([x,ground],[x+23,ground],dark?'#87ad8650':'#9aaa9255',1.5)}
   rig(hip,sh,head,[stride(cycle+.5,-4),stride(cycle,0)],[swing(cycle),swing(cycle+.5)]);
 }else if(['squat','pausesquat','bagsquat'].includes(a)){
   const cycle=clock%5.6,smooth=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
   const q=a==='pausesquat'?(cycle<1.8?smooth(cycle/1.8):cycle<3.2?1:cycle<4.8?1-smooth((cycle-3.2)/1.6):0):p;
   let hip=[153-37*q,105+25*q],sh=add(hip,[8+24*q,-Math.sqrt(46*46-(8+24*q)**2)]),head=add(sh,[7+6*q,-25]);shadow(150,48);
   if(a==='bagsquat'){
    const h=add(sh,[20,18]);rig(hip,sh,head,[ft(148),ft(158)],[hand(h[0]-4,h[1]-4),{e:add(sh,[14,29]),h}],{far:[-5,0]});backpack(h);
   }else{let h=angle(sh,1.4,43);rig(hip,sh,head,[ft(148),ft(158)],[hand(h[0]-5,h[1]-3),hand(...h)],{far:[-5,0]})}
   if(a==='pausesquat'&&c.classList.contains('demo')){g.font='600 12px system-ui';g.textAlign='center';g.fillStyle='#344c30';g.fillText(cycle<1.8?'Desça com controle':cycle<3.2?'Pausa confortável':cycle<4.8?'Suba com controle':'Respire',237,24)}
 }else if(a==='lunge'){
   let hip=[156-5*p,109+28*p],sh=add(hip,[4,-46]),head=add(sh,[4,-25]);shadow(156,76);
   let rear=ft(105,175,119,183,1),front=ft(195,181,211,183,-1);rig(hip,sh,head,[rear,front],[hand(sh[0]-4,sh[1]+42),hand(sh[0]+6,sh[1]+43)]);
 }else if(a==='push'){
   // A stable bench and fixed hand contact. Body lowers around planted feet.
   g.fillStyle=dark?'#73927c':'#98aa93';g.fillRect(187,120,86,7);g.fillRect(194,127,6,61);g.fillRect(262,127,6,61);shadow(153,106);
   const ankle=[71,176],theta=-.76+.18*p,hip=add(ankle,[Math.cos(theta)*76,Math.sin(theta)*76]),sh=add(hip,[Math.cos(theta)*46,Math.sin(theta)*46]),head=add(sh,[Math.cos(theta)*25,Math.sin(theta)*25-4]),k=mix(hip,ankle,.51);
   rig(hip,sh,head,[{...ft(67,176,54,184),k:add(k,[-4,0])},{...ft(71,176,58,184),k}],[hand(187,120,1),hand(192,120,1)],{far:[-4,0]});
 }else if(a==='floorpush'||a==='slowpush'){
   const cycle=clock%5.4,smooth=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
   const q=a==='slowpush'?(cycle<3?smooth(cycle/3):cycle<4.4?1-smooth((cycle-3)/1.4):0):p;
   const ankle=[65,177],theta=-.34+.22*q,hip=add(ankle,[Math.cos(theta)*76,Math.sin(theta)*76]),sh=add(hip,[Math.cos(theta)*46,Math.sin(theta)*46]),head=add(sh,[Math.cos(theta)*25,Math.sin(theta)*25-3]),k=mix(hip,ankle,.51);
   shadow(153,105);stroke([33,188],[285,188],'#819563',4);
   rig(hip,sh,head,[{...ft(60,177,50,184),k:add(k,[-5,-2])},{...ft(65,177,55,184),k}],[hand(185,181,1),hand(190,182,1)],{far:[-5,-2]});
   if(a==='slowpush'&&c.classList.contains('demo')){g.font='600 13px system-ui';g.textAlign='center';g.fillStyle='#344c30';g.fillText(cycle<3?'Descida lenta':cycle<4.4?'Suba com controle':'Respire',160,35)}
 }else if(a==='baghinge'){
   // The feet stay planted and the trunk rotates at the hips, not through the lumbar spine.
   const theta=.08+1.02*p,hip=[151-23*p,106+5*p],sh=add(hip,[Math.sin(theta)*46,-Math.cos(theta)*46]),head=add(sh,[Math.sin(theta)*25,-Math.cos(theta)*25]);
   const h=add(sh,[3,43]);shadow(153,59);
   rig(hip,sh,head,[ft(145),ft(156)],[hand(h[0]-5,h[1]-2),hand(...h)],{far:[-5,0]});backpack(h);
 }else if(a==='bagrow'){
   const hip=[136,111],sh=add(hip,[38,-26]),head=add(sh,[21,-15]),e=angle(sh,.05-1.5*p,24),h=angle(e,.04+.8*p,23);
   const support={e:add(sh,[-14,22]),h:[149,131]};
   shadow(151,64);rig(hip,sh,head,[ft(137),ft(157)],[support,{e,h}],{far:[-5,-2]});backpack(h);
 }else if(a==='row'){
   let hip=[142,109],sh=add(hip,[38,-26]),head=add(sh,[21,-15]),e=angle(sh,.12-1.55*p,24),h=angle(e,.03+.65*p,23);shadow(150,50);
   rig(hip,sh,head,[ft(141),ft(150)],[{e:add(e,[-5,0]),h:add(h,[-5,0])},{e,h}]);backpack(h);
 }else if(a==='curl'){
   let hip=[150,104],sh=[152,58],head=[155,33],e=angle(sh,.05,24),h=angle(e,.12+2.6*p,23);shadow(157,31);
   rig(hip,sh,head,[ft(146),ft(156)],[{e:add(e,[-5,0]),h:add(h,[-5,0])},{e,h}]);backpack(h);
 }else if(a==='bridge'){
   let sh=[100,174],hip=add(sh,[Math.sqrt(46*46-(5+25*p)**2),-5-25*p]),head=[75,176];shadow(152,100);stroke([43,188],[276,188],'#819563',4);
   rig(hip,sh,head,[ft(177),ft(187)],[hand(141,182),hand(145,183)],{far:[-4,-3],dir:1});
 }else if(a==='calf'){
   let rise=12*p,hip=[151,104-rise],sh=[152,58-rise],head=[155,33-rise];shadow(155,32);
   rig(hip,sh,head,[ft(148,181-rise,162,183),ft(158,181-rise,172,183)],[hand(151,102-rise),hand(160,102-rise)]);
 }else if(a==='plank'){
   let hip=[140,166],sh=[185,157],head=[208,151],k=[104,181],f=[67,181];shadow(151,90);stroke([55,188],[259,188],'#819563',4);
   rig(hip,sh,head,[{...ft(72,181,62,183),k:[100,181]},{...ft(...f,62,183),k}],[{e:[184,180],h:[211,182]},{e:[188,181],h:[215,182]}]);
 }else if(a==='wallpush'){
   g.fillStyle=dark?'#76977e':'#b5c6ad';g.fillRect(249,25,9,163);shadow(207,49);
   const ankle=[181,181],theta=.20+.20*p,hip=add(ankle,[Math.sin(theta)*76,-Math.cos(theta)*76]),sh=add(hip,[Math.sin(theta)*46,-Math.cos(theta)*46]),head=add(sh,[Math.sin(theta)*25+4,-Math.cos(theta)*25]),k=mix(hip,ankle,.5);
   const grip=[247,78];rig(hip,sh,head,[{...ft(177,181,191,183),k:add(k,[-4,0])},{...ft(181,181,195,183),k}],[hand(grip[0]-3,grip[1]-4,1),hand(...grip,1)],{far:[-4,0]});
 }else if(a==='chairsquat'){
   g.fillStyle=dark?'#73927c':'#a7b49d';g.fillRect(80,131,55,7);g.fillRect(80,80,7,56);g.fillRect(83,138,6,48);g.fillRect(126,138,6,48);
   let hip=[153-35*p,105+25*p],sh=add(hip,[8+24*p,-Math.sqrt(46*46-(8+24*p)**2)]),head=add(sh,[7+6*p,-25]);shadow(150,69);
   let h=angle(sh,1.4,43);rig(hip,sh,head,[ft(148),ft(158)],[hand(h[0]-5,h[1]-3),hand(...h)],{far:[-5,0]});
 }else if(a==='birddog'){
   const cycle=(clock/4.4)%1,ext=Math.sin(Math.PI*((cycle*2)%1))**2,near=cycle<.5,hip=[122,143],sh=[168,140],head=[192,136];shadow(145,105);stroke([33,188],[284,188],'#819563',4);
   const kp=[112,181],fp=[78,181],ks=mix(kp,[84,144],ext),fs=mix(fp,[45,144],ext),sp=[168,180],eh=mix([168,160],[194,140],ext),hh=mix(sp,[216,139],ext);
   const fixedLeg={f:fp,toe:[65,183],k:kp},movingLeg={f:fs,toe:[fs[0]-12,fs[1]+2],k:ks};
   const fixedHand={e:[168,160],h:sp},movingHand={e:eh,h:hh};
   rig(hip,sh,head,near?[movingLeg,fixedLeg]:[fixedLeg,movingLeg],near?[fixedHand,movingHand]:[movingHand,fixedHand],{far:[-4,-2]});
 }else if(a==='march'){
   // Alternating low-impact steps: one foot remains planted throughout.
   const cycle=(clock/1.9)%1,q=cycle<.5?cycle*2:(cycle-.5)*2,lift=Math.sin(Math.PI*q)**2;
   const hip=[155,105-2*lift],sh=[157,59-2*lift],head=[161,34-2*lift];
   const raised=angle(hip,1.05*lift,39),ank=angle(raised,-.7*lift,39);
   function marchFoot(k,f,offset){return {...ft(f[0]+offset,f[1],f[0]+offset+12,Math.min(184,f[1]+4)),k:add(k,[offset,0])}}
   const planted={...ft(151),k:[153,144]},moving=marchFoot(raised,ank,0);
   function swing(v){const e=angle(sh,v*.55,24),h=angle(e,v*.9+.18,23);return {e,h}}
   shadow(155,48);
   rig(hip,sh,head,cycle<.5?[planted,moving]:[moving,planted],[swing(lift*(cycle<.5?1:-1)),swing(lift*(cycle<.5?-1:1))]);
 }else if(a==='fullplank'){
   // Isometric hold, neutral line; feet and forearms remain in contact.
   const hip=[139,153],sh=[184,144],head=[209,139],k=[102,166];
   shadow(151,103);stroke([36,188],[282,188],'#819563',4);
   rig(hip,sh,head,[{...ft(64,180,75,185),k:[100,166]},{...ft(69,180,80,185),k}],[{e:[182,180],h:[209,182]},{e:[187,180],h:[214,182]}],{far:[-4,-2]});
 }else if(a==='deadbug'){
   // Supine position: move the opposite arm and leg, keeping the trunk still.
   const cycle=(clock/5.6)%1,ext=Math.sin(Math.PI*((cycle*2)%1))**2,near=cycle<.5;
   const hip=[151,174],sh=[105,174],head=[80,172];
   const fixedK=[151,135],fixedF=[190,135],mk=add(hip,[Math.sin(ext*1.39)*39,-Math.cos(ext*1.39)*39]);
   const mf=add(mk,[Math.cos(ext*.12)*39,Math.sin(ext*.12)*39]);
   const fixedLeg={...ft(...fixedF,190,123),k:fixedK},movingLeg={...ft(...mf,mf[0]+9,mf[1]-6),k:mk};
   const fixedHand={e:[105,150],h:[105,127]},ea=add(sh,[-Math.sin(ext*1.5)*24,-Math.cos(ext*1.5)*24]),ha=add(ea,[-Math.sin(ext*1.5)*23,-Math.cos(ext*1.5)*23]);
   const movingHand={e:ea,h:ha};shadow(158,112);stroke([36,188],[284,188],'#819563',4);
   rig(hip,sh,head,near?[fixedLeg,movingLeg]:[movingLeg,fixedLeg],near?[movingHand,fixedHand]:[fixedHand,movingHand],{far:[-4,-3],dir:1});
 }else if(a==='kneetuck'){
   // Supported sitting: knees tuck in, then extend to a comfortable range.
   const hip=[130,174],sh=[108,134],head=[97,111],theta=-1.16+1.04*p,k=add(hip,[Math.cos(theta)*39,Math.sin(theta)*39]);
   const fa=1.05-1.15*p,f=add(k,[Math.cos(fa)*39,Math.sin(fa)*39]);
   shadow(146,108);stroke([40,188],[280,188],'#819563',4);
   rig(hip,sh,head,[{...ft(f[0]-4,f[1]-3,f[0]+9,f[1]-2),k:add(k,[-4,-3])},{...ft(...f,f[0]+13,f[1]+2),k}],[hand(77,181,1),hand(83,183,1)],{far:[-4,-2]});
 }else if(a==='catcow'){
   const hip=[126,143-4*p],sh=[170,140-9*p],head=[192,129+22*p];
   const farHip=add(hip,[-5,-3]),farSh=add(sh,[-5,-3]);
   shadow(146,90);stroke([41,188],[279,188],'#819563',4);
   leg(farHip,[121,178],[85,179],[73,182],true);arm(farSh,[165,160],[165,181],true);
   leg(hip,[126,181],[88,181],[76,184]);
   // The torso is a curved silhouette rather than a rigid bar.
   const topY=141-44*p,bottomY=topY+26;g.fillStyle=shirt[0];g.beginPath();g.moveTo(hip[0]-9,hip[1]-13);g.quadraticCurveTo(148,topY,sh[0]+5,sh[1]-15);g.lineTo(sh[0]+8,sh[1]+15);g.quadraticCurveTo(148,bottomY,hip[0]-7,hip[1]+13);g.closePath();g.fill();g.strokeStyle=ink;g.lineWidth=1.2;g.stroke();stroke([hip[0]+4,hip[1]-5],[sh[0]-7,sh[1]-3],'#73776c',1);
   segment([hip[0]-7,hip[1]],[hip[0]+7,hip[1]],13,13,pants);
   profileHead(hip,sh,head);arm(sh,[171,161],[172,182]);
 }else if(a==='childpose'){
   // Start in four-point support; hips travel back while hands stay planted.
   const reach=(1-Math.cos(clock*2*Math.PI/6))/2,hip=[132-21*reach,143+16*reach],sh=[178-24*reach,141+28*reach],head=[201-24*reach,138+38*reach];
   shadow(145,93);stroke([38,188],[282,188],'#819563',4);
   rig(hip,sh,head,[{...ft(90,181,78,184),k:[128,179]},{...ft(95,181,83,184),k:[133,181]}],[hand(184,181),hand(190,182)],{far:[-4,-2]});
 }else if(a==='hipflexor'){
   // The rear knee and front foot are fixed, with a small forward shift of the pelvis.
   const hip=[135+13*p,143],sh=[hip[0]+1,hip[1]-46],head=[sh[0]+3,sh[1]-25];
   shadow(148,90);stroke([45,188],[274,188],'#819563',4);
   rig(hip,sh,head,[{...ft(80,181,66,184),k:[117,181]},ft(192,181,206,183,-1)],[hand(hip[0]+15,hip[1]-2),hand(hip[0]+23,hip[1]+6)],{far:[-4,-2]});
 }else if(a==='butterfly'){
   // Front view: soles together; hold the stretch without bouncing the knees.
   const hip=[160,151],sh=[160,105],head=[160,80],left=[115,163],right=[205,163],fl=[151,181],fr=[169,181];
   shadow(160,75);stroke([37,188],[283,188],'#819563',4);
   leg([150,151],left,fl,[159,182],true);leg([170,151],right,fr,[161,182]);
   frontTorso(hip,sh,head);
   arm([145,106],[130,140],[151,174],true);arm([175,106],[190,140],[169,174]);
 }else if(['pelvictilt','diaphragm','pelvicfloor'].includes(a)){
   // The pelvic floor is internal: show a clothed supine posture and timing cue, not a fictitious visible contraction.
   const breathCycle=(clock/8)%1,inhale=breathCycle<.5,breathe=(1-Math.cos(breathCycle*2*Math.PI))/2;
   const tilt=a==='pelvictilt'?p:0,sh=[104,174],hip=[150,169+4*tilt],head=[79,173];shadow(152,108);stroke([35,188],[285,188],'#819563',4);
   const hands=a==='diaphragm'?[{e:[120,180],h:[116,158]},{e:[137,181],h:[137,157-2*breathe]}]:[hand(145,182),hand(146,183)];
   rig(hip,sh,head,[ft(201),ft(211)],hands,{far:[-4,-3],dir:1});
   if(a==='diaphragm'||a==='pelvicfloor'){
     const cycle=(clock/6)%1,contract=cycle<1/3;
     const radius=a==='diaphragm'?14+8*breathe:contract?15:21;
     const center=a==='diaphragm'?[131,145]:[156,147];
     g.beginPath();g.arc(center[0],center[1],radius,0,Math.PI*2);g.strokeStyle='#688a5299';g.lineWidth=2;g.stroke();
     if(c.classList.contains('demo')){
       g.font='600 13px system-ui,sans-serif';g.textAlign='center';g.fillStyle='#344c30';
       g.fillText(a==='diaphragm'?(inhale?'Inspire suavemente':'Expire e relaxe'):(contract?'Contração suave (se indicada)':'Relaxe completamente'),160,34);
       g.font='11px system-ui,sans-serif';g.fillText(a==='diaphragm'?'Sem prender o ar':'Solte o ar, sem forçar',160,50);
     }
   }
 }else if(a==='kneepush'){
   const knee=[102,180],theta=-.48+.32*p,hip=add(knee,[39*Math.cos(theta),39*Math.sin(theta)]),sh=add(hip,[46*Math.cos(theta),46*Math.sin(theta)]),head=add(sh,[25*Math.cos(theta),25*Math.sin(theta)-3]);
   shadow(151,98);rig(hip,sh,head,[{...ft(63,180,51,183),k:[98,180]},{...ft(64,181,52,184),k:knee}],[hand(184,180,1),hand(190,181,1)],{far:[-4,-2]});
 }else if(['pressbag','latraise','tricep'].includes(a)){
   const hip=[160,105],sh=[160,59],head=[160,34],feet=[{...ft(145,181,137,183),k:[148,143]},{...ft(175,181,183,183),k:[172,143]}];
   let hands=[];
   if(a==='latraise'){
     for(const side of [-1,1]){const s=add(sh,[15*side,1]),r=.12+1.42*p,e=add(s,[side*Math.sin(r)*24,Math.cos(r)*24]),h=add(e,[side*Math.sin(r)*23,Math.cos(r)*23]);hands.push({e,h})}
   }else if(a==='pressbag'){
     const y=89-70*p;hands=[hand(147,y,-1),hand(173,y,1)];
   }else{
     hands=[{e:[146,35],h:[157,10+43*p]},{e:[174,35],h:[163,10+43*p]}];
   }
   shadow(160,48);frontRig(hip,sh,head,feet,hands);
   if(a==='pressbag'){backpack([160,80-70*p])}else if(a==='latraise'){hands.forEach(h=>bottle(h.h))}else bottle([160,8+43*p]);
 }else if(a==='frontraise'){
   const hip=[150,105],sh=[152,59],head=[156,34],e=angle(sh,1.48*p,24),h=angle(e,1.48*p,23);
   shadow(155,38);rig(hip,sh,head,[ft(146),ft(158)],[{e:add(e,[-5,-2]),h:add(h,[-5,-2])},{e,h}]);bottle(h);
 }else if(a==='reversefly'){
   // Three-quarter view, with shoulders opening symmetrically about a fixed hinge.
   const hip=[160,109],sh=[160,78],head=[160,53],feet=[{...ft(139,181,130,183),k:[141,145]},{...ft(181,181,190,183),k:[179,145]}];
   const hands=[-1,1].map(side=>{let s=add(sh,[side*15,1]),r=.14+1.37*p,e=add(s,[side*Math.sin(r)*24,Math.cos(r)*24]),h=add(e,[side*Math.sin(r)*23,Math.cos(r)*23]);return {e,h}});
   shadow(160,54);frontRig(hip,sh,head,feet,hands);
 }else if(a==='goodmorning'){
   const theta=.08+.98*p,hip=[153-24*p,105+5*p],sh=add(hip,[46*Math.sin(theta),-46*Math.cos(theta)]),head=add(sh,[25*Math.sin(theta),-25*Math.cos(theta)]);
   const handPos=add(sh,[12,18]);shadow(150,54);rig(hip,sh,head,[ft(146),ft(158)],[hand(handPos[0]-4,handPos[1]-4),hand(...handPos)]);
 }else if(a==='reverselunge'){
   const cycle=(clock/5)%1,side=cycle<.5,q=Math.sin(Math.PI*((cycle*2)%1))**2,hip=[158-8*q,105+27*q],sh=add(hip,[3,-46]),head=add(sh,[4,-25]);
   const rear=ft(154-53*q,181-6*q,168-53*q,183,1),front=ft(166,181,180,183,-1);
   shadow(152,66);rig(hip,sh,head,side?[rear,front]:[front,rear],[hand(sh[0]-6,sh[1]+42),hand(sh[0]+8,sh[1]+43)]);
 }else if(a==='sidelunge'){
   const cycle=(clock/5.6)%1,side=cycle<.5?-1:1,q=Math.sin(Math.PI*((cycle*2)%1))**2,hip=[160+side*36*q,105+26*q],sh=add(hip,[-side*5*q,-46]),head=add(sh,[0,-25]);
   const feet=[ft(145-(side<0?38*q:0),181,137-(side<0?38*q:0),183,-1),ft(175+(side>0?38*q:0),181,183+(side>0?38*q:0),183,1)];
   const knees=[{...feet[0],k:[(hip[0]-9+feet[0].f[0])/2,143+(side<0?11*q:0)]},{...feet[1],k:[(hip[0]+9+feet[1].f[0])/2,143+(side>0?11*q:0)]}];
   shadow(160,76);frontRig(hip,sh,head,knees,[hand(sh[0]-4,sh[1]+20),hand(sh[0]+4,sh[1]+20)]);
 }else if(a==='wallsit'){
   g.fillStyle='#a8ad99';g.fillRect(101,23,9,165);stroke([108,24],[108,188],ink,1);
   const hip=[124,139],sh=[124,93],head=[126,68],k=[162,139];shadow(146,65);
   rig(hip,sh,head,[{...ft(160),k:[158,139]},{...ft(165),k}],[hand(155,133),hand(160,134)]);
 }else if(a==='seatedcalf'){
   g.fillStyle='#a2ab94';g.fillRect(103,128,61,7);g.fillRect(103,72,7,58);g.fillRect(107,135,6,53);g.fillRect(154,135,6,53);
   const hip=[128,121],sh=[128,75],head=[132,50],rise=10*p,k=[166,133];shadow(146,65);
   rig(hip,sh,head,[{...ft(168,181-rise,182,183),k:[162,132]},{...ft(173,181-rise,187,183),k}],[hand(158,124),hand(164,125)]);
 }else if(a==='bridgemarch'){
   const cycle=(clock/4.5)%1,q=Math.sin(Math.PI*((cycle*2)%1))**2,sh=[100,174],hip=[137,146],head=[75,176];
   const planted=ft(189,181,203,183),k=add(hip,[30-16*q,-25-10*q]),f=add(k,[23+6*q,31-13*q]),raised={...ft(...f,f[0]+12,f[1]+3),k};
   shadow(145,100);rig(hip,sh,head,cycle<.5?[raised,planted]:[planted,raised],[hand(141,182),hand(145,183)],{far:[-4,-3]});
 }else if(a==='hipabduct'||a==='clamshell'){
   const hip=[155,167],sh=[109,166],head=[84,165],bend=a==='clamshell',angleLift=-.03-.62*p;
   const lowerK=bend?[185,153]:[193,169],lowerF=bend?[209,181]:[232,171];
   const upperK=bend?[181,153-31*p]:add(hip,[39*Math.cos(angleLift),39*Math.sin(angleLift)]),upperF=bend?lowerF:add(upperK,[39*Math.cos(angleLift),39*Math.sin(angleLift)]);
   const lower={...ft(...lowerF,lowerF[0]+12,lowerF[1]+2),k:lowerK},upper={...ft(...upperF,upperF[0]+12,upperF[1]+2),k:upperK};
   shadow(155,108);rig(hip,sh,head,[lower,upper],[{e:[85,181],h:[76,169]},{e:[128,181],h:[150,181]}],{far:[-3,4]});
 }else if(a==='sideplank'){
   const hip=[144,150],sh=[110,119],head=[91,102],k=[172,177],f=[220,181];shadow(154,97);
   rig(hip,sh,head,[{...ft(216,181,229,183),k:[177,181]},{...ft(...f,232,183),k}],[{e:[110,181],h:[137,182]},{e:[124,143],h:[145,132]}],{far:[-3,-2]});
 }else if(a==='heeltap'){
   // Overhead view: feet fixed, shoulders travel laterally toward the heels.
   const direction=Math.sin(clock*2*Math.PI/3.8),hip=[160,112],sh=[160+direction*12,67],head=[sh[0],43];
   g.fillStyle='#c8d1ae';g.beginPath();safeRoundRect(103,15,114,172,10);g.fill();
   leg([151,112],[141,135],[141,171],[141,181],true);leg([169,112],[179,135],[179,171],[179,181]);frontTorso(hip,sh,head);
   for(const side of [-1,1]){const s=add(sh,[side*15,0]),reach=side*direction;arm(s,[s[0]+side*6,98+reach*4],[s[0]+side*8,120+reach*13],side<0)}
 }else if(a==='crunch'){
   const hip=[155,171],theta=.06+.44*p,sh=add(hip,[-46*Math.cos(theta),-46*Math.sin(theta)]),head=add(sh,[-25*Math.cos(theta),-25*Math.sin(theta)]);
   shadow(150,107);rig(hip,sh,head,[ft(199),ft(210)],[{e:add(sh,[-4,18]),h:add(sh,[13,5])},{e:add(sh,[2,19]),h:add(sh,[18,7])}],{far:[-4,-3]});
 }else if(a==='crossknee'||a==='stepjack'){
   const cycle=(clock/3)%1,side=cycle<.5?-1:1,q=Math.sin(Math.PI*((cycle*2)%1))**2,hip=[160,105],sh=[160,59],head=[160,34];
   let feet,arms;
   if(a==='stepjack'){
     feet=[{...ft(146-(side<0?40*q:0),181,137-(side<0?40*q:0),183),k:[149-(side<0?20*q:0),143]},{...ft(174+(side>0?40*q:0),181,183+(side>0?40*q:0),183),k:[171+(side>0?20*q:0),143]}];
     arms=[-1,1].map(s=>{let h=add(sh,[s*15,1]),r=.12+2.7*q,e=add(h,[s*Math.sin(r)*24,Math.cos(r)*24]);return {e,h:add(e,[s*Math.sin(r)*23,Math.cos(r)*23])}})
   }else{
     feet=[-1,1].map(s=>s===side?{...ft(160+s*13-s*9*q,181-30*q,160+s*16,183-30*q),k:[160+s*13-s*20*q,143-45*q]}:{...ft(160+s*14),k:[160+s*10,143]});
     arms=[-1,1].map(s=>s===-side?{e:[160+s*22*(1-q),83+11*q],h:[160+s*25*(1-q),50+17*q]}:hand(160+s*26,103));
   }
   shadow(160,66);frontRig(hip,sh,head,feet,arms);
 }else if(['runkick','marchkick','jogplace','highmarch','highknees','heelmarch','heelrun','recoverstep'].includes(a)){
   // Profile view: hip and knee articulation; alternate the support and moving leg.
   const combo=a==='runkick',kick=a==='marchkick',run=['runkick','jogplace','highknees','heelrun'].includes(a);
   const period=a==='recoverstep'?2.6:run?1.02:1.96;
   const beat=(clock/period)%1,side=beat<.5?0:1,u=(beat*2)%1;
   const comboCycle=clock%5.4,comboHalf=comboCycle%2.7,comboKick=combo&&comboHalf>=1.2;
   const comboStep=Math.floor(comboHalf/.4)%2;
   const q=combo?Math.sin(Math.PI*(comboKick?(comboHalf-1.2)/1.5:(comboHalf%.4)/.4))**2:Math.sin(Math.PI*u)**2;
   const isKick=kick||comboKick,high=a==='highknees'||a==='highmarch',heel=a==='heelmarch'||a==='heelrun';
   const active=combo?(comboKick?(comboCycle>=2.7?1:0):(comboStep+(comboCycle>=2.7?1:0))%2):side;
   const bounce=run&&!comboKick?3*q:0;
   const hip=[153,105-bounce],sh=[158,59-bounce],head=[165,34-bounce];
   function moving(){
     let thigh,shin;
     if(isKick){thigh=1.26*q;shin=(1.30*q-1.95*Math.sin(Math.PI*q));}
     else if(heel){thigh=-.16*q;shin=-1.72*q;}
     else if(high){thigh=1.42*q;shin=-.55*q;}
     else {thigh=(a==='recoverstep'?.30:.70)*q;shin=-(a==='recoverstep'?.35:1.04)*q;}
     let k=angle(hip,thigh,39),f=angle(k,shin,39);
     if(f[1]>181)f[1]=181;
     return {...ft(f[0],f[1],f[0]+12,f[1]+3),k};
   }
   const fixed={...ft(151,181,164,184),k:[151,145-bounce/2]},legs=active===0?[moving(),fixed]:[fixed,moving()];
   function swing(i){
     const sign=i===active?-1:1,e=angle(sh,.12+sign*.66*q,24),h=angle(e,1.5+sign*.48*q,23);
     if(isKick){return {e:add(sh,[6,22]),h:add(sh,[25,4])};}
     return {e,h};
   }
   shadow(155,51);rig(hip,sh,head,legs,[swing(0),swing(1)]);
 }else if(a==='jackjump'){
   const cycle=(clock/1.2)%1,open=Math.sin(Math.PI*cycle)**2,lift=7*Math.abs(Math.sin(2*Math.PI*cycle));
   const hip=[160,105-lift],sh=[160,59-lift],head=[160,34-lift];
   const legs=[-1,1].map(s=>{const x=160+s*(13+32*open),f=[x,181-lift*.66];return {...ft(...f,x+s*10,f[1]+2),k:[160+s*(11+16*open),143-lift*.7]}});
   const arms=[-1,1].map(s=>{const o=add(sh,[s*15,1]),r=.12+2.68*open,e=add(o,[s*Math.sin(r)*24,Math.cos(r)*24]);return {e,h:add(e,[s*Math.sin(r)*23,Math.cos(r)*23])}});
   shadow(160,70);frontRig(hip,sh,head,legs,arms);
 }else if(['lateralreach','skaterstep','skaterhop','shufflestep'].includes(a)){
   const period=a==='shufflestep'?2.8:a==='skaterhop'?1.75:2.8;
   const cycle=(clock/period)%1,side=cycle<.5?-1:1,u=(cycle*2)%1,q=Math.sin(Math.PI*u)**2;
   const skater=a==='skaterstep'||a==='skaterhop',hop=a==='skaterhop'?7*Math.sin(Math.PI*u):0;
   const dx=side*(a==='shufflestep'?46:30)*q,drop=(skater?13:4)*q,hip=[160+dx,105+drop-hop],sh=add(hip,[-(skater?side*7*q:0),-44]),head=add(sh,[0,-25]);
   const legs=[-1,1].map(s=>{
     const x=160+s*14+(s===side?dx+side*8*q:skater?dx-side*13*q:dx*.66);
     const y=s!==side&&skater?181-12*q:181-hop;
     return {...ft(x,y,x+s*11,y+2),k:[hip[0]+s*(11+8*q),144+drop*.5-hop]};
   });
   const arms=[-1,1].map(s=>{
     const o=add(sh,[s*15,1]);
     if(a==='lateralreach'&&side===s){const r=.2+2.5*q,e=add(o,[s*Math.sin(r)*24,Math.cos(r)*24]);return {e,h:add(e,[s*Math.sin(r)*23,Math.cos(r)*23])};}
     if(skater)return {e:add(o,[s*14*(1-q),23]),h:add(o,[-side*19*q+s*7,38-20*q])};
     return {e:add(o,[s*9,23]),h:add(o,[s*17,6+6*q])};
   });
   shadow(160+dx,58);frontRig(hip,sh,head,legs,arms);
 }else if(['shadowjab','shadowupper','squatpunch'].includes(a)){
   const squat=a==='squatpunch',cycle=(clock/(squat?4.6:2.4))%1,side=cycle<.5?0:1,u=(cycle*2)%1;
   const dip=squat&&u<.54?Math.sin(Math.PI*u/.54)**2:0;
   const reach=squat?(u<.54?0:Math.sin(Math.PI*(u-.54)/.46)**2):Math.sin(Math.PI*u)**2;
   const hip=[154-25*dip,105+20*dip],sh=add(hip,[5+18*dip,-44+4*dip]),head=add(sh,[7,-25]);
   const feet=[ft(146,181,158,184),ft(160,181,173,184)];
   const arms=[0,1].map(i=>{
     const o=i===0?add(sh,[-5,1]):sh;
     if(i!==side)return {e:add(o,[5,22]),h:add(o,[20,0])};
     if(a==='shadowupper')return {e:add(o,[8+9*reach,22-13*reach]),h:add(o,[20+3*reach,-22*reach])};
     return {e:add(o,[5+18*reach,22*(1-reach)]),h:add(o,[20+26*reach,0])};
   });
   shadow(155,55);rig(hip,sh,head,feet,arms);
 }else if(['kneepunch','squatreach','squatknee'].includes(a)){
   const squat=a==='squatpunch'||a==='squatreach'||a==='squatknee',cycle=(clock/(squat?4:2))%1,side=cycle<.5?-1:1,u=(cycle*2)%1;
   const dip=squat&&u<.54?Math.sin(Math.PI*u/.54)**2:0;
   const action=squat?(u<.54?0:Math.sin(Math.PI*(u-.54)/.46)**2):Math.sin(Math.PI*u)**2;
   const knee=a==='kneepunch'||a==='squatknee',drop=22*dip+(a==='shadowupper'?4*action:0);
   const hip=[160,105+drop],sh=[160+side*4*action,59+drop],head=[160+side*4*action,34+drop];
   const legs=[-1,1].map(s=>{
     const x=160+s*(squat?19:14);
     if(knee&&s===side)return {...ft(x-s*5*action,181-34*action,x+s*6,183-34*action),k:[x+s*2,144-42*action]};
     return {...ft(x,181,x+s*10,183),k:[x+s*5*dip,145+drop*.48]};
   });
   const arms=[-1,1].map(s=>{
     const o=add(sh,[s*15,0]);
     if(a==='squatreach'){const r=.35+2.75*action,e=add(o,[s*Math.sin(r)*24,Math.cos(r)*24]);return {e,h:add(e,[s*Math.sin(r)*23,Math.cos(r)*23])};}
     if(a==='squatknee')return {e:add(o,[s*8,23]),h:add(o,[s*10,5])};
     if(s===-side){
       if(a==='shadowupper')return {e:add(o,[s*(8-3*action),24-9*action]),h:add(o,[s*5,-3-25*action])};
       return {e:add(o,[s*7*(1-action)-s*12*action,23-15*action]),h:add(o,[s*6*(1-action)-s*32*action,3-2*action])};
     }
     return {e:add(o,[s*7,23]),h:add(o,[s*7,1])};
   });
   shadow(160,64);frontRig(hip,sh,head,legs,arms);
 }else if(a==='stepforward'){
   const cycle=(clock/3.2)%1,u=(cycle*2)%1,side=cycle<.5?0:1,q=Math.sin(Math.PI*u)**2,dx=25*q;
   const hip=[148+dx*.5,105-2*q],sh=add(hip,[5,-46]),head=add(sh,[6,-25]);
   const plant={...ft(145+dx*.35,181,158+dx*.35,184),k:[150+dx*.3,144]},move={...ft(148+dx,181-6*q,161+dx,184-6*q),k:[155+dx*.7,143-8*q]};
   const arms=[0,1].map(i=>{let e=angle(sh,(i===side?-.55:.55)*q,24);return {e,h:angle(e,.7+(i===side?0:1)*q,23)}});
   shadow(158,53);rig(hip,sh,head,side===0?[move,plant]:[plant,move],arms);
 }else if(a==='floorclimb'){
   // Side view: hands planted, alternating knee toward chest with stable trunk.
   const cycle=(clock/2.5)%1,side=cycle<.5?0:1,q=Math.sin(Math.PI*((cycle*2)%1))**2;
   const hip=[132,124],sh=[176,117],head=[200,111],plant={...ft(63,179,77,184),k:[100,151]};
   const k=[102+57*q,151-15*q],f=[63+80*q,179-22*q],moving={...ft(...f,f[0]+12,f[1]+5),k};
   const arms=[{e:[173,153],h:[182,184]},{e:[181,152],h:[190,184]}];
   shadow(144,99);rig(hip,sh,head,side===0?[moving,plant]:[plant,moving],arms,{far:[-4,-3]});
 }else if(a==='wallclimb'){
   const cycle=(clock/2.2)%1,side=cycle<.5?0:1,q=Math.sin(Math.PI*((cycle*2)%1))**2;
   const hip=[143,110],sh=[162,68],head=[174,45];
   g.fillStyle='#c5d0be';g.fillRect(224,12,8,176);
   const plant={...ft(114,181,128,184),k:[130,146]},k=[128+45*q,145-31*q],f=[114+52*q,181-30*q],moving={...ft(...f,f[0]+12,f[1]+3),k};
   shadow(141,67);rig(hip,sh,head,side===0?[moving,plant]:[plant,moving],[{e:[192,80],h:[224,62]},{e:[198,78],h:[224,62]}]);
 }else if(a==='openbook'){
   // Overhead view of the side-lying torso; knees stay stacked.
   const hip=[160,116],sh=[160,70],head=[160,45],r=.18+2.85*p;
   g.fillStyle='#c8d1ae';g.beginPath();safeRoundRect(90,15,140,175,11);g.fill();
   leg([158,118],[199,128],[197,164],[209,169],true);leg([162,115],[201,125],[200,160],[212,165]);
   frontTorso(hip,sh,head);arm([148,72],[172,72],[194,72],true);arm([169,72],[169+Math.cos(r)*24,72-Math.sin(r)*24],[169+Math.cos(r)*47,72-Math.sin(r)*47]);
 }else if(a==='anklemobility'){
   g.fillStyle='#a8ad99';g.fillRect(247,24,9,164);stroke([247,24],[247,188],ink,1);
   const hip=[159+16*p,106+4*p],sh=add(hip,[13,-44]),head=add(sh,[6,-24]);
   shadow(172,68);rig(hip,sh,head,[ft(131,181,145,183,1),{...ft(209,181,226,183),k:[193+24*p,143]}],[hand(241,78,1),hand(245,82,1)]);
 }else if(a==='angel'){
   // Overhead view of the prone movement, arms sweep symmetrically.
   g.fillStyle=dark?'#50725b':'#d0dfcc';g.beginPath();safeRoundRect(84,17,152,174,15);g.fill();let hip=[160,119],sh=[160,73],head=[160,47];let r=.35+2.35*p;
   leg([154,119],[150,156],[148,181],[147,186],true);leg([166,119],[170,156],[172,181],[173,186]);clothes(hip,sh,true);oval(160,47,10,12,ink);oval(160,43,6,6,'#42473f');oval(160,35,5,4,ink);stroke([156,45],[164,47],'#73796d',1);
   for(const side of [-1,1]){let s=[160+side*12,75],e=[s[0]+side*Math.sin(r)*24,s[1]+Math.cos(r)*24],h=[e[0]+side*Math.sin(r)*23,e[1]+Math.cos(r)*23];arm(s,e,h,side<0)}
 }
 if(['plank','fullplank','sideplank','wallsit','butterfly'].includes(a)){
   // A postura é estática. Apenas o indicador de respiração se move.
   const breath=(1-Math.cos(clock*Math.PI/3))/2;
   oval(43,36,11+6*breath,11+6*breath,'#16837d30');
   oval(43,36,5+3*breath,5+3*breath,'#167974');
   g.font='600 11px system-ui,sans-serif';g.textAlign='center';g.fillStyle='#344c30';
   g.fillText('Respire livremente',61,70);
 }
 if(a!=='angel')stroke([22,ground],[298,ground],'#52694888',1.3);
 g.restore();
}
let animationFrame=null;
 function queueFrame(){
  if(animationFrame===null&&!document.hidden)animationFrame=requestAnimationFrame(frame);
 }
 function frame(t){
  animationFrame=null;
  const canvas=$('modalContent').querySelector('canvas[data-anim]');
  if(document.hidden||$('modal').hidden||!canvas||!canvas.offsetWidth)return;
  draw(canvas,canvas.advance(t));
  if(canvas.running)queueFrame();
 }
 document.addEventListener('visibilitychange',()=>{
  if(animationFrame!==null)cancelAnimationFrame(animationFrame);
  animationFrame=null;
  const canvas=$('modalContent').querySelector('canvas[data-anim]');
  if(canvas){canvas.last=null;queueFrame()}
 });
 // Local atlas, shared by the entire catalog. The previous line-art rig remains a fallback.
 function loadShinobiAtlas(model){
  if(typeof Image==='undefined')return;
  const image=new Image();
  image.onload=()=>{
   try{
    const sheet=document.createElement('canvas');sheet.width=image.naturalWidth;sheet.height=image.naturalHeight;
    const ctx=sheet.getContext('2d');ctx.drawImage(image,0,0);
    const w=sheet.width,h=sheet.height,data=ctx.getImageData(0,0,w,h).data;
    const parts=[];
    for(let i=0;i<16;i++){
     const col=i%4,row=Math.floor(i/4),x0=Math.floor(col*w/4),x1=Math.floor((col+1)*w/4),y0=Math.floor(row*h/4),y1=Math.floor((row+1)*h/4);
     const cw=x1-x0,ch=y1-y0,seen=new Uint8Array(cw*ch),stack=new Int32Array(cw*ch);
     let best=0,box=null;
     for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){
      const k=yy*cw+xx;if(seen[k]||data[((yy+y0)*w+xx+x0)*4+3]<=96)continue;
      let n=1,count=0,minX=xx,maxX=xx,minY=yy,maxY=yy;stack[0]=k;seen[k]=1;
      while(n){const j=stack[--n],px=j%cw,py=Math.floor(j/cw);count++;minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
       for(const [nx,ny] of [[px-1,py],[px+1,py],[px,py-1],[px,py+1]]){if(nx<0||ny<0||nx>=cw||ny>=ch)continue;const q=ny*cw+nx;if(seen[q]||data[((ny+y0)*w+nx+x0)*4+3]<=96)continue;seen[q]=1;stack[n++]=q}
      }
      if(count>best){best=count;box=[x0+minX,y0+minY,maxX-minX+1,maxY-minY+1]}
     }
     if(!box||box[2]<10||box[3]<10)throw new Error('sprite vazio');
     parts.push(box);
    }
    // Both generated atlases include two front thighs joined at the waist.
    {const [x,y,w,h]=parts[14];parts[14]=[x+Math.floor(w/2),y,Math.ceil(w/2),h];parts[16]=[x,y,Math.ceil(w/2),h]}
    shinobiAtlases[model]={image,parts};cardioThumbs.clear();renderLibrary();queueFrame();
   }catch(err){console.warn('Ritmo: usando o desenho alternativo',err)}
  };
  image.src='demos/shinobi'+(model==='woman'?'female':'male')+'.webp';
 }
 loadShinobiAtlas('woman');loadShinobiAtlas('man');
 // Diary additions. The original keys and workout records are retained.
const mealNames=['Café da manhã','Lanche da manhã','Almoço','Lanche da tarde','Jantar','Ceia'];
const foods=[{name:'Arroz branco cozido',protein:2.5,qty:100},{name:'Feijão carioca cozido',protein:4.8,qty:100},{name:'Peito de frango grelhado',protein:32,qty:120},{name:'Arroz integral cozido',protein:2.6,qty:100},{name:'Ovo cozido',qty:1,unit:'unidade'},{name:'Maçã',qty:1,unit:'unidade'},{name:'Mamão',qty:150},{name:'Manga',qty:100},{name:'Laranja',qty:1,unit:'unidade'},{name:'Goma de tapioca hidratada',qty:30},{name:'Queijo minas frescal',qty:50},{name:'Sardinha',qty:100},{name:'Aveia',qty:30},{name:'Pão',qty:1,unit:'unidade'},{name:'Iogurte',qty:170},{name:'Leite',qty:200,unit:'mL'},{name:'Salada',qty:100},{name:'Carne',qty:100},{name:'Batata',qty:100},{name:'Batata-doce cozida',qty:150},{name:'Mamão papaia',qty:100},{name:'Maçã Fuji',qty:100},{name:'Iogurte natural',qty:170},{name:'Pão integral de forma',qty:50},{name:'Sardinha em conserva em óleo',qty:80},{name:'Tomate',qty:100},{name:'Cenoura ralada',qty:50}];
let diaryDate=today;
state.food=Array.isArray(state.food)?state.food:[];
state.water=Array.isArray(state.water)?state.water:[];
state.profile={name:'',sex:'Prefiro não informar',age:32,height:180,weight:86,waterGoal:2500,...state.profile};
const num=(v,n=1)=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:n});
function volume(v){return v>=1000?num(v/1000,2)+' L':num(v,0)+' mL'}
function sumWater(date,plain=false){return state.water.filter(x=>x.date===date&&(!plain||x.kind==='Água')).reduce((a,b)=>a+Number(b.ml),0)}
function foodStats(date){let f=state.food.filter(x=>x.date===date),known=f.filter(x=>x.protein!==null&&x.protein!==undefined).length;return {count:f.length,weight:f.filter(x=>x.unit==='g').reduce((a,b)=>a+Number(b.qty),0),protein:f.reduce((a,b)=>a+Number(b.protein||0),0),known}}
function renderNutritionHome(){let total=sumWater(today),goal=state.profile.waterGoal,f=foodStats(today);$('homeWater').textContent=volume(total);$('homeWaterBar').style.width=Math.min(100,total/goal*100)+'%';$('homeWaterGoal').textContent='Referência: '+volume(goal)+' em líquidos';$('homeFoods').textContent=f.count+' '+(f.count===1?'item':'itens');$('homeFoodDetail').textContent=f.count?(f.known?num(f.protein)+' g proteína estimada':'Refeições registradas'):'Registre suas refeições'}
function renderNutrition(){renderNutritionHome();$('foodDate').value=diaryDate;let p=state.profile,w=sumWater(diaryDate),goal=p.waterGoal,percent=Math.min(100,w/goal*100);$('profileLine').innerHTML=(p.name?'<span>'+esc(p.name)+'</span>':'')+'<span>'+num(p.age,0)+' anos</span><span>'+num(p.height/100,2)+' m</span><span>'+num(p.weight)+' kg</span><span>'+esc(p.sex||'Prefiro não informar')+'</span>';$('waterTotal').textContent=volume(w);$('waterGoalText').textContent='Referência ajustável: '+volume(goal)+' em líquidos';$('waterPlain').textContent='Água pura: '+volume(sumWater(diaryDate,true));$('waterBar').style.width=percent+'%';$('waterFill').style.height=percent+'%';let records=state.water.filter(x=>x.date===diaryDate).reverse().sort((a,b)=>b.created-a.created);$('undoWater').disabled=!records.length;$('waterEntries').innerHTML=records.length?'<details><summary style="font-size:13px;font-weight:700;cursor:pointer">Ver '+records.length+' registros de líquidos</summary>'+records.map(x=>'<div class="meal-entry"><div class="desc"><b>'+esc(x.kind)+'</b><small>'+volume(x.ml)+' · '+new Date(x.created).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small></div><button class="del" data-water-delete="'+esc(x.id)+'" aria-label="Excluir líquido">✕</button></div>').join('')+'</details>':'';let start=parseDate(diaryDate);start.setDate(start.getDate()-6);let dd=days(start),wv=dd.map(d=>sumWater(dateKey(d))),max=Math.max(goal,...wv);$('waterChart').innerHTML=dd.map((d,i)=>'<div class="barcol"><strong style="font-size:11px">'+num(wv[i]/1000,2)+'</strong><div class="bar" style="height:'+Math.max(3,wv[i]/max*70)+'px;background:#64a8b9"></div><small>'+d.getDate()+'/'+(d.getMonth()+1)+'</small></div>').join('');let f=foodStats(diaryDate);$('foodCount').textContent=f.count;$('foodWeight').textContent=num(f.weight,0)+' g registrados (itens em gramas)';$('foodProtein').textContent=f.known?num(f.protein)+' g':'—';$('proteinCoverage').textContent=f.known+' de '+f.count+' itens com proteína informada';$('mealList').innerHTML=mealNames.map(m=>{let entries=state.food.filter(x=>x.date===diaryDate&&x.meal===m);return '<div class="card"><div class="meal-title"><h3>'+m+'</h3><button class="btn ghost" data-meal="'+esc(m)+'">+ Adicionar</button></div>'+(entries.length?entries.map(x=>'<div class="meal-entry"><div class="desc"><b>'+esc(x.name)+'</b><small>'+num(x.qty,2)+' '+esc(x.unit)+(x.protein==null?'':' · '+num(x.protein)+' g proteína')+'</small>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</div><button class="iconbtn" data-food-edit="'+esc(x.id)+'" aria-label="Editar alimento">Editar</button><button class="del" data-food-delete="'+esc(x.id)+'" aria-label="Excluir alimento">✕</button></div>').join(''):'<p class="footertext">Nenhum alimento registrado.</p>')+'</div>'}).join('')}
function nutritionSave(message){const ok=save();renderNutrition();say(ok?message:'Não foi possível salvar; exporte o backup.')}
function addWater(ml,date=diaryDate,kind='Água'){if(!Number.isFinite(ml)||ml<=0||ml>2000)return;state.water.push({id:uid(),date,ml,kind,created:Date.now()});nutritionSave('+'+volume(ml)+' registrado')}
function drinkModal(){modal('Hidratação','<h2>Registrar bebida</h2><form class="stack" id="drinkForm"><label>Tipo<select id="drinkKind"><option>Água</option><option>Água com gás</option><option>Chá</option><option>Café</option><option>Leite</option><option>Outra bebida sem álcool</option></select></label><label>Volume em mL<input required type="number" min="1" max="2000" value="300" id="drinkMl"></label><button class="btn full" type="submit">Salvar bebida</button></form>');const clearDrink=rememberForm('drinkForm',diaryDate+'|drink');$('drinkForm').onsubmit=e=>{e.preventDefault();clearDrink();let ml=Number($('drinkMl').value),k=$('drinkKind').value;close();addWater(ml,diaryDate,k)}}
function profileModal(onlyWater=false){let p=state.profile;modal('Seu perfil','<h2>'+(onlyWater?'Meta de hidratação':'Editar perfil')+'</h2><form id="profileForm" class="stack">'+(onlyWater?'':'<label>Nome<input id="nameField" type="text" required maxlength="80" value="'+esc(p.name||'')+'"></label><label>Sexo (opcional)<select id="sexField">'+['Masculino','Feminino','Outro','Prefiro não informar'].map(v=>'<option '+(v===(p.sex||'Prefiro não informar')?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><div class="inputrow"><label>Idade (anos)<input id="ageField" type="number" required min="18" max="110" value="'+p.age+'"></label><label>Altura (cm)<input id="heightField" type="number" required min="100" max="230" value="'+p.height+'"></label></div><label>Peso (kg)<input id="weightField" type="number" required min="30" max="300" step=".1" value="'+p.weight+'"></label>')+'<label>Referência de líquidos (mL/dia)<input id="goalField" required type="number" min="500" max="4000" step="50" value="'+p.waterGoal+'"></label><p class="footertext">2.500 mL é um ponto de partida editável, não uma necessidade calculada pelo peso. Atividade, calor, suor, alimentação e condições de saúde mudam as necessidades. Não tente atingir a meta à força.</p><button class="btn full" type="submit">Salvar alterações</button></form>');$('profileForm').onsubmit=e=>{e.preventDefault();if(!onlyWater){p.name=$('nameField').value.trim();p.sex=$('sexField').value;p.age=Number($('ageField').value);p.height=Number($('heightField').value);p.weight=Number($('weightField').value)}p.waterGoal=Number($('goalField').value);close();renderLibrary();nutritionSave('Perfil atualizado')}}
function rememberForm(form,key,afterRestore){const f=$(form),fields=[...f.querySelectorAll('input[id],select[id],textarea[id]')];let previous=state.formDrafts[key];if(previous&&typeof previous==='object'){fields.forEach(el=>{if(typeof previous[el.id]==='string')el.value=previous[el.id]});if(afterRestore)afterRestore()}function stash(){if(!f.isConnected)return;state.formDrafts[key]=Object.fromEntries(fields.map(el=>[el.id,el.value]));save()}f.addEventListener('input',stash);f.addEventListener('change',stash);$('modalContent').querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',stash));return ()=>{delete state.formDrafts[key]}}
function guessMeal(){let h=new Date().getHours();return h<10?mealNames[0]:h<12?mealNames[1]:h<15?mealNames[2]:h<18?mealNames[3]:h<22?mealNames[4]:mealNames[5]}
function foodModal(meal=guessMeal(),item=null){modal('Diário alimentar','<h2>'+(item?'Editar alimento':'Adicionar alimento')+'</h2><p class="muted">Registre a quantidade que consumiu.</p><div class="quickfoods" style="margin:12px 0">'+foods.map((x,i)=>'<button data-preset="'+i+'">'+esc(x.name)+'</button>').join('')+'</div><form class="stack" id="foodForm"><label>Refeição<select id="mealField">'+mealNames.map(m=>'<option '+(m===meal?'selected':'')+'>'+m+'</option>').join('')+'</select></label><label>Alimento<input id="foodName" type="text" maxlength="100" required placeholder="Ex.: arroz, frango, fruta" value="'+esc(item?.name||'')+'"></label><div class="inputrow"><label>Quantidade<input id="foodQty" type="number" min=".01" max="5000" step=".01" required value="'+(item?.qty||'')+'" placeholder="100"></label><label>Unidade<select id="foodUnit">'+['g','mL','unidade','porção','colher','fatia','xícara'].map(u=>'<option '+(item?.unit===u?'selected':'')+'>'+u+'</option>').join('')+'</select></label></div><label>Proteína na porção (g, opcional)<input id="foodProt" type="number" min="0" max="500" step=".1" value="'+(item?.protein??'')+'" placeholder="Deixe vazio se não souber"></label><small id="proteinHint">Informe pelo rótulo caso saiba, ou escolha um alimento de referência.</small><details class="nutri-accordion" id="foodMacroDetails"><summary>Mais nutrientes (opcionais)</summary><div class="inputrow"><label>Carboidratos (g)<input id="foodCarbs" type="number" min="0" max="5000" step="0.1" value="'+(item?.carbs??'')+'"></label><label>Gorduras (g)<input id="foodFat" type="number" min="0" max="5000" step="0.1" value="'+(item?.fat??'')+'"></label></div><div class="inputrow"><label>Fibras (g)<input id="foodFiber" type="number" min="0" max="5000" step="0.1" value="'+(item?.fiber??'')+'"></label><label>Energia (kcal)<input id="foodKcal" type="number" min="0" max="30000" step="1" value="'+(item?.kcal??'')+'"></label></div><p class="nutri-subtle">Valores da porção consumida. Deixe vazio quando não souber. Ao mudar a quantidade de um alimento manual, revise os valores.</p></details><label>Observação (opcional)<input id="foodNote" type="text" maxlength="150" value="'+esc(item?.note||'')+'" placeholder="Ex.: com azeite"></label><button class="btn full" type="submit">'+(item?'Salvar alterações':'Salvar alimento')+'</button></form>');let preset=null,partial=!!item?.macroPartial;const fieldIds={protein:'foodProt',carbs:'foodCarbs',fat:'foodFat',fiber:'foodFiber',kcal:'foodKcal'};function estimate(){if(!preset)return;const n=referenceEstimate(preset.name,Number($('foodQty').value),$('foodUnit').value);Object.entries(fieldIds).forEach(([key,id])=>$(id).value=n&&n[key]!=null?(key==='kcal'?Math.round(n[key]):n[key].toFixed(1)):'');partial=false;$('proteinHint').textContent=n?'Estimativa de referência para '+num(Number($('foodQty').value),2)+' '+$('foodUnit').value+'. Ovo: ~50 g comestíveis por unidade; goma: rótulo de exemplo. Confira a marca e o preparo.':'Sem estimativa automática para esta unidade.'} $('modalContent').querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset=foods[Number(b.dataset.preset)];$('foodName').value=preset.name;$('foodQty').value=preset.qty;$('foodUnit').value=preset.unit||'g';estimate()});$('foodQty').oninput=estimate;$('foodUnit').onchange=estimate;$('foodName').oninput=()=>{preset=null;partial=false;Object.values(fieldIds).forEach(id=>$(id).value='');$('proteinHint').textContent='Informe os nutrientes pelo rótulo caso saiba.'};Object.values(fieldIds).forEach(id=>$(id).oninput=()=>preset=null);const clearFood=rememberForm('foodForm',diaryDate+'|food|'+(item?.id||meal),()=>{const candidate=foods.find(x=>x.name===$('foodName').value),n=candidate&&referenceEstimate(candidate.name,Number($('foodQty').value),$('foodUnit').value);if(n&&Object.entries(fieldIds).every(([key,id])=>$(id).value!==''&&Math.abs(Number($(id).value)-n[key])<=(key==='kcal'?.51:.051)))preset=candidate});$('foodForm').onsubmit=e=>{e.preventDefault();let name=$('foodName').value.trim();if(!name)return;clearFood();let raw=$('foodProt').value;const f={id:item?.id||uid(),date:diaryDate,meal:$('mealField').value,name,qty:Number($('foodQty').value),unit:$('foodUnit').value,protein:raw===''?null:Number(raw),carbs:readMacro('foodCarbs'),fat:readMacro('foodFat'),fiber:readMacro('foodFiber'),kcal:readMacro('foodKcal'),macroPartial:partial,recipeId:item?.name===name?item?.recipeId||null:null,note:$('foodNote').value.trim(),created:item?.created||Date.now()};state.food=state.food.filter(x=>x.id!==f.id);state.food.push(f);close();nutritionSave(item?'Alimento atualizado':'Alimento registrado')}}
function mergeNutrition(j){let validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);let merge=(a,b)=>{let map=new Map(a.map(x=>[x.id,x]));b.forEach(x=>map.set(x.id,x));return [...map.values()]};if(Array.isArray(j.food))state.food=merge(state.food,j.food.filter(x=>x&&typeof x.id==='string'&&validDate(x.date)&&mealNames.includes(x.meal)&&typeof x.name==='string'&&Number.isFinite(x.qty)&&x.qty>0&&['g','mL','unidade','porção','colher','fatia','xícara'].includes(x.unit)&&(x.protein==null||Number.isFinite(x.protein)&&x.protein>=0)));if(Array.isArray(j.water))state.water=merge(state.water,j.water.filter(x=>x&&typeof x.id==='string'&&validDate(x.date)&&typeof x.kind==='string'&&Number.isFinite(x.ml)&&x.ml>0&&x.ml<=2000&&Number.isFinite(x.created)));if(j.profile&&[j.profile.age,j.profile.height,j.profile.weight,j.profile.waterGoal].every(Number.isFinite)&&j.profile.age>=18&&j.profile.age<=110&&j.profile.height>=100&&j.profile.height<=230&&j.profile.weight>=30&&j.profile.weight<=300&&j.profile.waterGoal>=500&&j.profile.waterGoal<=4000)state.profile={...state.profile,age:j.profile.age,height:j.profile.height,weight:j.profile.weight,waterGoal:j.profile.waterGoal,name:typeof j.profile.name==='string'?j.profile.name.trim().slice(0,80):state.profile.name,sex:['Masculino','Feminino','Outro','Prefiro não informar'].includes(j.profile.sex)?j.profile.sex:state.profile.sex}}
$('foodDate').value=diaryDate;$('foodDate').onchange=e=>{if(e.target.value){diaryDate=e.target.value;renderNutrition()}};function shiftDay(n){let d=parseDate(diaryDate);d.setDate(d.getDate()+n);diaryDate=dateKey(d);renderNutrition()}$('dayPrev').onclick=()=>shiftDay(-1);$('dayNext').onclick=()=>shiftDay(1);$('editProfile').onclick=()=>profileModal();$('waterGoalEdit').onclick=()=>profileModal(true);$('customDrink').onclick=drinkModal;$('addFood').onclick=()=>foodModal();$('undoWater').onclick=()=>{let r=state.water.filter(x=>x.date===diaryDate).reverse().sort((a,b)=>b.created-a.created)[0];if(r){state.water=state.water.filter(x=>x.id!==r.id);nutritionSave('Último registro removido')}};
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.waterToday){addWater(Number(d.waterToday),today)}else if(d.water)addWater(Number(d.water));else if(d.meal)foodModal(d.meal);else if(d.foodEdit){let x=state.food.find(x=>x.id===d.foodEdit);if(x)foodModal(x.meal,x)}else if(d.foodDelete&&confirm('Excluir alimento?')){state.food=state.food.filter(x=>x.id!==d.foodDelete);nutritionSave('Alimento removido')}else if(d.waterDelete&&confirm('Excluir líquido?')){state.water=state.water.filter(x=>x.id!==d.waterDelete);nutritionSave('Líquido removido')}});
renderNutrition();setInterval(()=>{let now=dateKey();if(now!==today){let wasToday=diaryDate===today;today=now;if(wasToday)diaryDate=today;if(trainingDate!==today&&$('train').hidden){trainingDate=today;$('trainDate').value=today;renderDraftList()}if(runDay!==today&&!state.run.start&&$('run').hidden)loadRun(today);$('todayLabel').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});renderHome();renderNutrition()}},60000);

// Recipe guide and direct meal logging, without banana.
const recipes=[
{id:'crepe-base',name:'Crepioca de aveia e ovos',cat:'Café e lanche',icon:'🥞',time:8,p:16,meal:'Café da manhã',ingredients:[['Ovos',2,'unidade'],['Goma de tapioca hidratada',30,'g'],['Aveia em flocos',20,'g'],['Sal',null,'a gosto']],steps:['Bata os ovos com um garfo e misture a goma de tapioca, a aveia e o sal.','Aqueça uma frigideira antiaderente em fogo baixo; use um fio de azeite se necessário.','Despeje a massa e cozinhe dos dois lados até ficar firme e totalmente cozida.']},
{id:'crepe-frango',name:'Crepioca com frango',cat:'Café e lanche',icon:'🌯',time:12,p:48,meal:'Lanche da tarde',ingredients:[['Ovos',2,'unidade'],['Goma de tapioca hidratada',30,'g'],['Aveia em flocos',20,'g'],['Peito de frango grelhado desfiado',100,'g'],['Tomate e orégano',null,'a gosto']],steps:['Misture os ovos, a tapioca e a aveia.','Cozinhe a massa em frigideira antiaderente, dos dois lados.','Recheie com o frango já cozido, tomate e orégano; dobre e sirva.']},
{id:'crepe-queijo',name:'Crepioca com queijo minas',cat:'Café e lanche',icon:'🧀',time:10,p:25,meal:'Café da manhã',ingredients:[['Ovos',2,'unidade'],['Goma de tapioca hidratada',30,'g'],['Aveia em flocos',20,'g'],['Queijo minas frescal',50,'g'],['Orégano',null,'a gosto']],steps:['Bata os ovos com a tapioca e a aveia.','Cozinhe até firmar, vire e adicione o queijo.','Dobre e aqueça até o recheio ficar quente.']},
{id:'omelete',name:'Omelete de legumes',cat:'Almoço e jantar',icon:'🍳',time:10,p:13,meal:'Jantar',ingredients:[['Ovos',2,'unidade'],['Tomate',50,'g'],['Cenoura ralada',40,'g'],['Cebola e temperos',null,'a gosto']],steps:['Bata os ovos, misture os legumes e tempere.','Despeje em frigideira antiaderente em fogo baixo.','Cozinhe até os ovos firmarem completamente. Sirva com arroz e feijão, se desejar.']},
{id:'prato-frango',name:'Arroz, feijão e frango',cat:'Almoço e jantar',icon:'🍚',time:15,p:39,meal:'Almoço',ingredients:[['Arroz branco cozido',100,'g'],['Feijão carioca cozido',100,'g'],['Peito de frango grelhado',100,'g'],['Salada ou legumes',100,'g']],steps:['Use o arroz e o feijão já cozidos ou faça uma porção maior para outras refeições.','Grelhe o frango até ficar completamente cozido.','Monte o prato com legumes ou salada e tempere a gosto.']},
{id:'prato-ovo',name:'Arroz, feijão e ovos',cat:'Almoço e jantar',icon:'🍛',time:15,p:21,meal:'Almoço',ingredients:[['Arroz branco cozido',100,'g'],['Feijão carioca cozido',100,'g'],['Ovos',2,'unidade'],['Legumes e verduras',100,'g']],steps:['Aqueça o arroz e o feijão já cozidos.','Cozinhe ou prepare os ovos mexidos até firmarem.','Sirva com legumes e verduras.']},
{id:'iogurte',name:'Iogurte, aveia e mamão',cat:'Café e lanche',icon:'🥣',time:5,p:null,meal:'Lanche da tarde',ingredients:[['Iogurte natural',170,'g'],['Aveia em flocos',20,'g'],['Mamão papaia',100,'g']],steps:['Corte o mamão em cubos.','Coloque o iogurte em uma tigela e misture a aveia e a fruta.','Se preferir, use maçã ou outra fruta que tolere.']},
{id:'mingau',name:'Mingau de aveia com maçã',cat:'Café e lanche',icon:'🍎',time:8,p:null,meal:'Café da manhã',ingredients:[['Leite',200,'mL'],['Aveia em flocos',30,'g'],['Maçã Fuji',130,'g'],['Canela',null,'a gosto']],steps:['Misture o leite e a aveia em uma panela.','Cozinhe em fogo baixo, mexendo até engrossar.','Acrescente a maçã picada e canela.']},
{id:'sardinha',name:'Sanduíche de sardinha',cat:'Café e lanche',icon:'🥪',time:8,p:null,meal:'Lanche da tarde',ingredients:[['Pão integral de forma',50,'g'],['Sardinha em conserva em óleo',80,'g'],['Tomate',50,'g'],['Folhas e limão',null,'a gosto']],steps:['Escorra a sardinha e amasse com um garfo.','Recheie o pão com sardinha, folhas e tomate.','Tempere a gosto e sirva.']},
{id:'batata',name:'Batata-doce e ovos',cat:'Almoço e jantar',icon:'🍠',time:20,p:null,meal:'Jantar',ingredients:[['Batata-doce cozida',150,'g'],['Ovos',2,'unidade'],['Legumes',100,'g']],steps:['Cozinhe a batata-doce até ficar macia.','Cozinhe os ovos até a clara e a gema firmarem.','Sirva com legumes e temperos.']}
];
// Receitas modulares. Quantidades culinárias, sem metas de ingestão.
function addDish(id,name,icon,time,ingredients,steps,main=false){
 recipes.push({id:'sport-'+id,name,icon,time,ingredients,steps,cat:main?'Almoço e jantar':'Café e lanche',meal:main?'Almoço':'Lanche da tarde'});
}
const grams=(name,q)=>[name,q,'g'];
const bases=[
 ['Arroz integral cozido','Arroz integral','Solte o arroz aquecido com um garfo.',140],
 ['Batata-doce cozida','Purê de batata-doce','Amasse a batata quente com um pouco de água até formar um purê.',180],
 ['Cuscuz de milho cozido','Cuscuz','Esfarele o cuscuz aquecido e espalhe no prato.',150],
 ['Mandioca cozida','Mandioca dourada','Retire os fios centrais, corte em cubos e doure na frigideira antiaderente.',160],
 ['Quinoa cozida','Salada de quinoa','Solte a quinoa fria e misture com o tomate picado.',140],
 ['Arroz branco cozido','Arroz de frigideira','Aqueça o arroz na frigideira com a cenoura e um pouco de água.',150]
];
const fillings=[
 ['Feijão carioca cozido','feijão cremoso','Amasse parte do feijão e aqueça com o próprio caldo.',130],
 ['Lentilha cozida','lentilha ao limão','Escorra a lentilha e tempere com limão.',130],
 ['Grão-de-bico cozido','grão-de-bico dourado','Seque o grão-de-bico e doure em frigideira antiaderente.',130],
 ['Tofu grelhado','tofu em tiras','Fatie o tofu grelhado e regue com limão.',120],
 ['Ovo cozido','ovos picados','Descasque os ovos bem cozidos e pique grosseiramente.',2],
 ['Peito de frango grelhado','frango desfiado','Desfie o frango já grelhado e umedeça com gotas de limão.',110],
 ['Sardinha em conserva em óleo','sardinha','Escorra a sardinha e separe em lascas.',90],
 ['Patinho moído cozido','patinho moído','Aqueça a carne já cozida, soltando os pedaços com uma colher.',100]
];
function proteinItem(j){let [n,,,q]=fillings[j];return [n,q,j===4?'unidade':'g']}
bases.forEach(([n,title,prep,q],i)=>fillings.forEach(([,label,step],j)=>{
 addDish('p'+i+j,title+' com '+label,['🍚','🍠','🌽','🥘','🥗','🍳'][i],i===3?18:12,
 [grams(n,q),proteinItem(j),grams('Tomate',80),grams('Cenoura ralada',50),grams('Suco de limão',10)],
 ['Higienize os vegetais e pique o tomate. Use a base e o acompanhamento já cozidos ou prontos para consumo.',prep,step,'Junte os componentes, distribua os vegetais e finalize com o limão restante.'],true)
}));
const wraps=[
 ['Goma de tapioca hidratada','Tapioca','Peneire a goma sobre uma frigideira aquecida e espere os grãos se unirem. Recheie e dobre.',65],
 ['Cuscuz de milho cozido','Cuscuz recheado','Aqueça o cuscuz, abra uma cavidade no centro e acomode o recheio.',120],
 ['Batata-doce cozida','Batata recheada','Abra a batata quente ao meio, amasse o centro e cubra com o recheio.',150],
 ['Pão integral de forma','Torrada','Torre o pão e distribua a cobertura sobre as fatias.',55]
];
wraps.forEach(([n,title,prep,q],i)=>fillings.slice(0,7).forEach(([,label,step],j)=>{
 addDish('l'+i+j,title+' com '+label,['🌮','🌽','🍠','🍞'][i],10,[grams(n,q),proteinItem(j),grams('Tomate',45),grams('Suco de limão',5)],
 [step,'Misture com tomate higienizado e picado e ajuste o limão.',prep])
}));
const fruits=['Maçã Fuji','Mamão papaia','Manga','Morango','Pera','Abacaxi'];
fruits.forEach((fruit,i)=>[
 ['Iogurte natural','Taça de iogurte','Misture o iogurte com a aveia e cubra com a fruta.',170,'g'],
 ['Bebida de soja sem açúcar','Vitamina de soja','Bata a fruta com a bebida de soja e a aveia. Sirva em seguida.',220,'mL'],
 ['Leite','Mingau','Cozinhe o leite com a aveia em fogo baixo até engrossar. Sirva com a fruta.',200,'mL'],
 ['Pasta de amendoim integral','Aveia cremosa','Cozinhe a aveia com água até engrossar. Misture a pasta e finalize com a fruta.',20,'g']
].forEach(([n,title,prep,q,u],j)=>addDish('f'+i+j,title+' com '+fruit.toLowerCase(),['🥣','🥛','🥣','🥜'][j],j<2?5:10,
 [[n,q,u],grams('Aveia em flocos',30),grams(fruit,120),...(j===3?[['Água',160,'mL']]:[])],
 ['Higienize a fruta, retire as partes não comestíveis e corte em pedaços.',prep])));

const diet=()=>state.profile?.sportDiet||{};
function allowed(r,p=diet()){
 const names=recipeSearchText(r.ingredients.map(a=>a[0]).join(' '));
 const meat=/frango|patinho/.test(names),fish=names.includes('sardinha'),dairy=/leite|queijo|iogurte/.test(names);
 return !((p.noMilk||p.noEgg||p.mode===2)&&names.includes('pao integral')||p.noMilk&&dairy||p.noEgg&&names.includes('ovo')||p.noPeanut&&names.includes('amendoim')||
 (p.mode===1||p.mode===2)&&(meat||fish)||p.mode===3&&meat||p.mode===2&&(dairy||names.includes('ovo')));
}
function pool(i){return planChoices[i].filter(id=>allowed(recipes.find(r=>r.id===id)))}

let recipeFilter='Todas';
function recipeSearchText(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function renderRecipes(){let search=recipeSearchText($('recipeSearch').value||'');$('recipeTabs').innerHTML=['Todas','Café e lanche','Almoço e jantar'].map(x=>'<button data-recipe-filter="'+x+'" class="'+(recipeFilter===x?'active':'')+'">'+x+'</button>').join('');let list=recipes.filter(r=>allowed(r)&&(recipeFilter==='Todas'||recipeFilter===r.cat)&&recipeSearchText(r.name+' '+r.ingredients.map(i=>i[0]).join(' ')).includes(search));$('recipeGrid').innerHTML=list.length?list.map(r=>'<button class="recipe-card" data-recipe="'+r.id+'"><div class="recipe-art" aria-hidden="true">'+r.icon+'</div><div class="recipe-copy"><h3>'+r.name+'</h3><small>'+r.time+' min · '+r.cat+'</small>'+(r.p===null?'':'<span class="tag">'+(r.partial?'Subtotal ~':'~')+r.p+' g proteína</span>')+'</div></button>').join(''):'<div class="card empty" style="grid-column:1/-1">Nenhuma receita encontrada.</div>'}
function recipeModal(id,planMeal=null){let r=recipes.find(x=>x.id===id);if(!r)return;let servings=1;modal('Receita sem banana','<div class="recipe-hero"><div><h2>'+r.name+'</h2><small>'+r.time+' min · preparo caseiro</small></div><div class="symbol" aria-hidden="true">'+r.icon+'</div></div><div class="card section stack"><div class="row"><h3>Porções consumidas</h3><small>Ajuste a quantidade real</small></div><div class="portion-control"><button class="iconbtn" id="recipeMinus" aria-label="Diminuir porção">−</button><b id="recipePortion">1</b><button class="iconbtn" id="recipePlus" aria-label="Aumentar porção">+</button></div><label>Quantidade de porções<input id="recipeQty" type="number" min=".1" max="20" step=".1" value="1"></label><div id="recipeProtein" class="recipe-metric"></div><h3>Ingredientes proporcionais</h3><div class="ingredient-list" id="recipeIngredients"></div></div><div class="section"><h3>Modo de preparo</h3><ol class="recipe-steps">'+r.steps.map(x=>'<li>'+x+'</li>').join('')+'</ol></div><form id="recipeForm" class="card section stack"><h3>Registrar no diário</h3><label>Data<input id="recipeDate" type="date" required value="'+diaryDate+'"></label><label>Refeição<select id="recipeMeal">'+mealNames.map(m=>'<option '+(m===(planMeal||r.meal)?'selected':'')+'>'+m+'</option>').join('')+'</select></label><small>O registro usa as porções selecionadas, sem duplicar os ingredientes.</small><button class="btn full" type="submit">Salvar no diário</button></form>');function update(){const fmt=n=>num(n,2);$('recipePortion').textContent=fmt(servings);$('recipeIngredients').innerHTML=r.ingredients.map(([name,q,u])=>'<div class="ingredient-row"><span>'+name+'</span><strong>'+(q===null?'':fmt(q*servings)+' ')+u+'</strong></div>').join('');$('recipeProtein').innerHTML='<small>Nutrientes da porção (estimativa)</small>'+macroMarkup(recipeNutrients(r,servings),true)+'<p class="nutri-subtle">'+(recipeNutrients(r,servings).partial?'Subtotal dos ingredientes com referência. Ingredientes genéricos, marcas e óleo adicional podem mudar o resultado.':'Valores aproximados; marcas e preparo podem variar.')+'</p><p class="nutri-subtle">Energia conhecida: '+(recipeNutrients(r,servings).kcal==null?'não informada':num(recipeNutrients(r,servings).kcal,0)+' kcal')+'</p>' ;$('recipeMinus').disabled=servings<=.1;$('recipePlus').disabled=servings>=20}
const recipeKey=diaryDate+'|recipe|'+id+(planMeal?'|'+planMeal:''),previous=state.formDrafts[recipeKey];if(previous){const q=Number(previous.qty);if(q>=.1&&q<=20){servings=q;$('recipeQty').value=q}if(previous.date)$('recipeDate').value=previous.date;if(mealNames.includes(previous.meal))$('recipeMeal').value=previous.meal}function stashRecipe(){state.formDrafts[recipeKey]={qty:$('recipeQty').value,date:$('recipeDate').value,meal:$('recipeMeal').value};save()}$('recipeDate').addEventListener('change',stashRecipe);$('recipeMeal').addEventListener('change',stashRecipe);function shift(delta){servings=Math.round(Math.max(.1,Math.min(20,servings+delta))*10)/10;$('recipeQty').value=servings;update();stashRecipe()}$('recipeMinus').onclick=()=>shift(-.5);$('recipePlus').onclick=()=>shift(.5);$('recipeQty').oninput=e=>{let q=Number(e.target.value);if(q>=.1&&q<=20){servings=q;update()}stashRecipe()};update();$('recipeForm').onsubmit=e=>{e.preventDefault();let q=Number($('recipeQty').value);if(!Number.isFinite(q)||q<.1||q>20||!$('recipeDate').value)return;delete state.formDrafts[recipeKey];diaryDate=$('recipeDate').value;state.food.push({id:uid(),date:diaryDate,meal:$('recipeMeal').value,name:r.name,qty:q,unit:'porção',...recipeEntryNutrients(r,q),recipeId:r.id,note:r.ingredients.filter(x=>x[1]!==null).map(x=>num(x[1]*q,2)+' '+x[2]+' '+x[0]).join('; '),created:Date.now()});close();nav('nutrition');nutritionSave('Receita registrada!');$('mealList').scrollIntoView({behavior:'smooth',block:'start'})}}
$('homeRecipes').onclick=()=>{diaryDate=today;nav('nutrition');$('recipeSection').scrollIntoView({behavior:'smooth',block:'start'})};$('recipeSearch').oninput=renderRecipes;document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.recipeFilter){recipeFilter=b.dataset.recipeFilter;renderRecipes()}else if(b.dataset.recipe)recipeModal(b.dataset.recipe)});renderRecipes();renderDraftList();
// Nutrition companion. Educational guidance runs locally; no account or external AI.
const nutrientKeys=['protein','carbs','fat','fiber','kcal'];
const nutrientLabels={protein:'Proteínas',carbs:'Carboidratos',fat:'Gorduras',fiber:'Fibras',kcal:'Energia'};
// TACO 4th ed: per 100 g edible portion, preparation as specified. Goma: example label.
const nutrientReferences={
 'arroz branco cozido':[2.5,28.1,.2,1.6,128],
 'arroz integral cozido':[2.6,25.8,1,2.7,124],
 'feijao carioca cozido':[4.8,13.6,.5,8.5,76],
 'peito de frango grelhado':[32,0,2.5,0,159],
 'peito de frango grelhado desfiado':[32,0,2.5,0,159],
 'ovo cozido':[13.3,.6,9.5,0,146],
 'ovos':[13.3,.6,9.5,0,146],
 'aveia':[13.9,66.6,8.5,9.1,394],
 'aveia em flocos':[13.9,66.6,8.5,9.1,394],
 'goma de tapioca hidratada':[0,59,.1,0,237],
 'queijo minas frescal':[17.4,3.2,20.2,0,264],
 'iogurte natural':[4.1,1.9,3,0,51],
 'mamao papaia':[.5,10.4,.1,1,40],
 'maca fuji':[.3,15.2,0,1.3,56],
 'batata-doce cozida':[.6,18.4,.1,2.2,77],
 'batata-doce':[.6,18.4,.1,2.2,77],
 'tomate':[1.1,3.1,.2,1.2,15],
 'cenoura ralada':[1.3,7.7,.2,3.2,34],
 'pao integral de forma':[9.4,49.9,3.7,6.9,253],
 'sardinha em conserva em oleo':[15.9,0,24,0,285]
};
function referenceEstimate(name,qty,unit){
 const key=recipeSearchText(name).trim(),v=nutrientReferences[key];
 if(!v||!Number.isFinite(qty)||qty<=0)return null;
 // A reference egg is approximately 50 g edible weight. Other household units need a label.
 const grams=unit==='g'?qty:unit==='unidade'&&['ovo cozido','ovos'].includes(key)?qty*50:null;
 if(grams===null)return null;
 return Object.fromEntries(nutrientKeys.map((k,i)=>[k,v[i]*grams/100]));
}
function readMacro(id){const raw=$(id).value;if(raw==='')return null;const x=Number(raw);return Number.isFinite(x)&&x>=0?x:null}
function macroTotals(items){
 const out={count:items.length,known:{},partial:false};
 nutrientKeys.forEach(k=>{let valid=items.filter(x=>typeof x[k]==='number'&&Number.isFinite(x[k])&&x[k]>=0);out.known[k]=valid.length;out[k]=valid.length?valid.reduce((a,b)=>a+b[k],0):null});
 out.partial=items.some(x=>x.macroPartial===true)||nutrientKeys.some(k=>out.known[k]!==items.length);
 return out;
}
function recipeNutrients(recipe,qty=1){
 const entries=recipe.ingredients.filter(i=>i[1]!=null).map(([name,amount,unit])=>referenceEstimate(name,amount*qty,unit)||{});
 const result=macroTotals(entries);result.partial=result.partial||recipe.ingredients.some(i=>i[1]==null);return result;
}
function recipeEntryNutrients(r,q){const n=recipeNutrients(r,q);return {...Object.fromEntries(nutrientKeys.map(k=>[k,n[k]==null?null:Math.round(n[k]*10)/10])),macroPartial:n.partial}}
function macroMarkup(n,compact=false){
 const keys=nutrientKeys.slice(0,4);
 if(compact)return '<div class="coach-chips">'+keys.map(k=>'<span>'+nutrientLabels[k]+' '+(n[k]==null?'—':'~'+num(n[k])+' g')+'</span>').join('')+'</div>';
 return keys.map(k=>'<div class="nutri-metric"><small>'+nutrientLabels[k]+'</small><strong>'+(n[k]==null?'—':'~'+num(n[k])+' g')+'</strong><small>'+n.known[k]+' de '+n.count+' itens</small></div>').join('');
}
const planChoices=[
 ['crepe-base','crepe-queijo','mingau','iogurte'],
 ['iogurte','mingau','crepe-base'],
 ['prato-frango','prato-ovo','batata','omelete'],
 ['crepe-frango','iogurte','sardinha','crepe-queijo'],
 ['prato-ovo','prato-frango','omelete','batata'],
 ['iogurte','mingau','crepe-base']
];
const mealGuidance=[
 'Combine alimentos que fornecem energia com uma fonte de proteína; uma fruta que você tolera pode trazer variedade e fibras.',
 'Se sentir fome entre as refeições, uma fruta, iogurte ou aveia pode ser uma opção prática. Não é obrigatório fazer lanche.',
 'Arroz e feijão combinam bem com ovos, frango ou sardinha e verduras. Use as porções que satisfaçam sua fome.',
 'Antes ou depois de um treino liberado, escolha algo que você tolere bem, com carboidrato e proteína. Não precisa comer num horário rígido.',
 'Priorize uma refeição completa, com vegetais, carboidratos e alguma fonte de proteína. Não é necessário retirar arroz ou outros carboidratos à noite.',
 'Se houver fome à noite, escolha uma opção que seja confortável para você. Ceia é opcional.'
];
const recipeNotes={
 'crepe-base':'O ovo fornece proteína; aveia adiciona fibras e a tapioca contribui com carboidratos. Experimente acompanhar com fruta tolerada.',
 'crepe-frango':'Frango e ovos contribuem com proteínas; a massa oferece carboidratos. Tomate e folhas podem acrescentar variedade.',
 'crepe-queijo':'Ovos e queijo fornecem proteína; aveia e tapioca oferecem energia. Adapte o queijo à sua tolerância.',
 'omelete':'Ovos e vegetais são uma boa combinação. Arroz, feijão, batata ou pão podem complementar a refeição conforme sua fome.',
 'prato-frango':'Arroz e feijão fornecem energia e fibras; frango contribui com proteína. Inclua legumes da estação e varie os preparos.',
 'prato-ovo':'Arroz, feijão e ovos são uma combinação econômica. Acrescente os vegetais que tiver disponíveis.',
 'iogurte':'Iogurte, aveia e fruta combinam proteína, carboidratos e fibras. Escolha um iogurte que você tolere.',
 'mingau':'Aveia e maçã oferecem fibras, e leite acrescenta proteína. Use leite ou alternativa que você tolere.',
 'sardinha':'Sardinha fornece proteína e gorduras; pão fornece energia. Inclua folhas e tomate. A quantidade de óleo após escorrer pode mudar a estimativa; confira o rótulo.',
 'batata':'Batata-doce fornece carboidratos; ovos, proteína. Varie os legumes e ajuste a refeição conforme a fome.'
};
for(const r of recipes.slice(10)){
 const slots=r.cat==='Almoço e jantar'?[2,4]:[0,1,3,5];
 slots.forEach(i=>planChoices[i].push(r.id));
 recipeNotes[r.id]=r.steps[1];
}
function sportPlan(day,date=diaryDate){
 const recent=new Set(state.food.filter(f=>f.date<=date&&Date.parse(date)-Date.parse(f.date)<604800000).map(f=>f.recipeId));
 const chosen=[],old=state.mealPlans[date]||[];
 for(let i=0;i<6;i++){
  const rank=pool(i).map(id=>{
   const r=recipes.find(x=>x.id===id),t=recipeSearchText(r.ingredients.flat().join(' '));
   let score=Math.random()*3-(recent.has(id)?4:0)-(chosen.includes(id)?30:0)-(old.includes(id)?5:0);
   if(day===1&&/arroz|cuscuz|tapioca|batata|aveia/.test(t))score+=2;
   if(day===2&&/ovo|tofu|soja|lentilha|frango|sardinha|iogurte|grao-de-bico|feijao|patinho/.test(t))score+=3;
   if(day===3&&/tomate|cenoura|mamao|manga|morango|pera|abacaxi|maca/.test(t))score+=2;
   return {id,score};
  }).sort((a,b)=>b.score-a.score);
  chosen.push(rank[0].id)
 }
 return chosen;
}
function syncSport(){
 const p=diet();$('sportMode').selectedIndex=p.mode||0;
 for(const id of ['noMilk','noEgg','noPeanut'])$(id).checked=!!p[id];
 $('sportDay').selectedIndex=state.profile?.sportDays?.[diaryDate]||0;
 $('sportReason').textContent=recipes.filter(r=>allowed(r)).length+' receitas disponíveis · '+['Varie as combinações ao longo da semana.','Priorizei fontes de carboidratos, como arroz, aveia e cuscuz.','Priorizei refeições com fontes de proteína, como leguminosas.','Priorizei frutas e hortaliças.'][$('sportDay').selectedIndex];
}
$('sportBuild').onclick=()=>{
 if(state.mealPlans[diaryDate]&&!confirm('Trocar o cardápio salvo deste dia? O diário será mantido.'))return;
 state.profile.sportDiet={mode:$('sportMode').selectedIndex,noMilk:$('noMilk').checked,noEgg:$('noEgg').checked,noPeanut:$('noPeanut').checked};
 const day=$('sportDay').selectedIndex;
 state.profile.sportDays={...state.profile.sportDays,[diaryDate]:day};
 state.mealPlans[diaryDate]=sportPlan(day);const ok=save();renderNutrition();renderRecipes();syncSport();
 say(ok?'Preferências e cardápio salvos':'Alteração apenas nesta sessão');
};
function cleanMealPlans(raw){
 const result={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return result;
 for(const [date,ids] of Object.entries(raw).slice(-2000)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Array.isArray(ids)||ids.length!==6)continue;
  if(ids.every((id,i)=>planChoices[i].includes(id)))result[date]=ids.slice();
 }
 return result;
}
function cleanCheckins(raw){
 const result={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return result;
 for(const [date,value] of Object.entries(raw).slice(-2000)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!value||typeof value!=='object')continue;
  result[date]={energy:['Bem','Regular','Cansado'].includes(value.energy)?value.energy:'',note:typeof value.note==='string'?value.note.slice(0,300):''};
 }
 return result;
}
state.mealPlans=cleanMealPlans(state.mealPlans);state.checkins=cleanCheckins(state.checkins);
function currentPlan(date=diaryDate){
 if(state.mealPlans[date])return state.mealPlans[date].map((id,i)=>pool(i).includes(id)?id:pool(i)[0]);
 const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 return planChoices.map((_,i)=>pool(i)).map((choices,i)=>choices[((day+i)%choices.length+choices.length)%choices.length]);
}
function swapMeal(i){
 const ids=currentPlan(),choices=pool(i);if(!choices)return;
 ids[i]=choices[(choices.indexOf(ids[i])+1)%choices.length];state.mealPlans[diaryDate]=ids;
 const ok=save();renderPlan();say(ok?'Cardápio atualizado':'Alteração apenas nesta sessão');
}
function renderPlan(){
 syncSport();
 const ids=currentPlan();
 $('nutritionDayLabel').textContent=parseDate(diaryDate).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
 $('mealPlanList').innerHTML=ids.map((id,i)=>{
  const r=recipes.find(x=>x.id===id),m=mealNames[i],recorded=state.food.some(x=>x.date===diaryDate&&x.meal===m&&x.recipeId===id);
  const n=recipeNutrients(r);
  return '<article class="meal-plan-item"><div class="meal-icon" aria-hidden="true">'+r.icon+'</div><div><div class="meal-title">'+m+([1,3,5].includes(i)?' · opcional':'')+'</div><h3>'+r.name+'</h3><div class="meal-description">'+r.time+' min · '+(n.protein==null?'Nutrientes a informar':(n.partial?'Proteína conhecida ~':'Proteína ~')+num(n.protein)+' g')+'</div><div class="meal-actions"><button class="btn" data-plan-recipe="'+i+'">'+(recorded?'Ver / registrar outra porção':'Ver e registrar')+'</button><button class="btn ghost" data-swap-meal="'+i+'">Trocar</button></div><p class="meal-description">'+recipeNotes[id]+'</p>'+(recorded?'<small>✓ Receita já registrada nesta refeição</small>':'')+'</div></article>';
 }).join('');
 $('saveMealPlan').textContent=state.mealPlans[diaryDate]?'Cardápio salvo ✓':'Salvar cardápio deste dia';
}
function shoppingModal(){
 const totals=new Map(),ids=currentPlan();
 ids.forEach((id,i)=>{
  // Main meals only by default; users may include snacks separately.
  if([1,3,5].includes(i)&&!shoppingSnacks)return;
  const r=recipes.find(x=>x.id===id);r.ingredients.forEach(([name,q,unit])=>{
   const key=name+'|'+unit,old=totals.get(key);
   totals.set(key,{name,unit,q:q===null?null:(old?.q||0)+q});
  });
 });
 modal('Lista de compras','<h2>Ingredientes do cardápio</h2><p class="nutri-subtle">Quantidades das receitas-base selecionadas para '+parseDate(diaryDate).toLocaleDateString('pt-BR')+'. Não representam metas de consumo e não consideram o que você já tem em casa.</p><label class="habit" style="margin-top:12px"><span>Incluir lanches e ceia sugeridos</span><input type="checkbox" id="includeSnacks" '+(shoppingSnacks?'checked':'')+'></label><div class="nutri-ingredients" id="shoppingItems">'+[...totals.values()].map(x=>'<div class="row"><span>'+esc(x.name)+'</span><b>'+(x.q===null?'a gosto':num(x.q,2)+' '+esc(x.unit))+'</b></div>').join('')+'</div><button id="copyShopping" class="btn full" style="margin-top:14px">Copiar lista</button>');
 $('includeSnacks').onchange=e=>{shoppingSnacks=e.target.checked;shoppingModal()};
 $('copyShopping').onclick=async()=>{const text=[...totals.values()].map(x=>x.name+' — '+(x.q===null?'a gosto':num(x.q,2)+' '+x.unit)).join('\n');try{await navigator.clipboard.writeText(text);say('Lista copiada')}catch(e){let el=document.createElement('textarea');el.value=text;el.setAttribute('aria-label','Lista de compras para copiar');el.style.width='100%';$('shoppingItems').replaceChildren(el);el.focus();el.select();say('Selecione e copie sua lista.')}};
}
let shoppingSnacks=false;
function renderMealCoach(){
 const cards=[...$('mealList').children];
 mealNames.forEach((meal,i)=>{
  const entries=state.food.filter(x=>x.date===diaryDate&&x.meal===meal),n=macroTotals(entries);
  const card=cards[i];if(!card)return;
  let message=mealGuidance[i];
  if(entries.length){
   // Food names and recipe ingredient lists are only used as hints, not a clinical assessment.
   const text=recipeSearchText(entries.map(x=>x.name+' '+(x.note||'')).join(' '));
   const hasProtein=/ovo|frango|feijao|sardinha|iogurte|leite|queijo|carne|peixe|lentilha|tofu/.test(text);
   const hasPlant=/maca|mamao|fruta|legume|salada|verdura|tomate|cenoura|feijao|aveia|folha|brocolis/.test(text);
   if(hasProtein&&hasPlant)message='Seu registro menciona fontes de proteína e alimentos vegetais. Continue variando conforme o que você tolera e tem disponível.';
   else if(!hasProtein)message='Não identifiquei uma fonte de proteína pelos nomes registrados. Se fizer sentido para esta refeição, ovos, feijão, iogurte ou frango são alternativas.';
   else message='Você registrou uma possível fonte de proteína. Fruta, legumes, verduras ou aveia podem trazer variedade e fibras, conforme a refeição.';
  }
  card.insertAdjacentHTML('beforeend','<div class="coach-note"><b class="coach-title">Orientador da refeição</b><p>'+message+'</p>'+(entries.length?macroMarkup(n,true)+'<small>'+(n.partial?'Subtotal conhecido; pode faltar informação de ingredientes ou nutrientes.':'Estimativas dos alimentos registrados.')+'</small>':'')+'</div>');
  entries.forEach((x,j)=>{const row=card.querySelectorAll('.meal-entry')[j];if(!row)return;const n=macroTotals([x]);if(nutrientKeys.slice(1).some(k=>n[k]!=null))row.querySelector('.desc').insertAdjacentHTML('beforeend','<div class="coach-chips">'+['carbs','fat','fiber'].filter(k=>n[k]!=null).map(k=>'<span>'+nutrientLabels[k]+' '+num(n[k])+' g</span>').join('')+'</div>')});
 });
}
function renderMacros(){
 const f=state.food.filter(x=>x.date===diaryDate),n=macroTotals(f);
 $('macroDay').innerHTML=macroMarkup(n);
 $('macroCoverage').textContent=!f.length?'Sem registros':n.partial?'Dados parciais':'Dados informados';
 $('macroEnergy').textContent=n.kcal==null?'Energia não informada.':(n.partial?'Subtotal conhecido: ~':'Estimativa: ~')+num(n.kcal,0)+' kcal ('+n.known.kcal+' de '+n.count+' itens).';
}
function renderCheckin(){
 const date=diaryDate,c=state.checkins[date]||{energy:'',note:''};
 $('checkinDate').textContent=parseDate(date).toLocaleDateString('pt-BR');
 $('checkinOptions').innerHTML=['Bem','Regular','Cansado'].map(x=>'<button class="'+(x===c.energy?'active':'')+'" data-checkin-energy="'+x+'" aria-pressed="'+(x===c.energy)+'">'+x+'</button>').join('');
 if(document.activeElement!==$('checkinNote'))$('checkinNote').value=c.note;
 let start=parseDate(date);start.setDate(start.getDate()-6);const keys=days(start).map(dateKey);
 const workouts=state.records.filter(x=>keys.includes(x.date)).length,mealDays=keys.filter(k=>state.food.some(x=>x.date===k)).length,checkDays=keys.filter(k=>state.checkins[k]?.energy).length;
 $('routineReview').innerHTML='<b>Últimos 7 dias até esta data</b><p>'+workouts+' treino(s) registrado(s) · '+mealDays+' dia(s) com refeições · '+checkDays+' check-in(s).</p><small>Use esses dados para perceber sua rotina, sem compensar refeições com exercício.</small>';
}
function renderWellness(){renderPlan();renderMacros();renderMealCoach();renderCheckin();}
const baseRenderNutrition=renderNutrition;
renderNutrition=function(){baseRenderNutrition();renderWellness()};
const baseMergeNutrition=mergeNutrition;
mergeNutrition=function(j){
 baseMergeNutrition(j);
 state.food=state.food.map(x=>({...x,...Object.fromEntries(nutrientKeys.slice(1).map(k=>[k,typeof x[k]==='number'&&Number.isFinite(x[k])&&x[k]>=0?x[k]:null])),macroPartial:x.macroPartial===true,recipeId:recipes.some(r=>r.id===x.recipeId)?x.recipeId:null}));
 state.mealPlans={...state.mealPlans,...cleanMealPlans(j.mealPlans)};
 state.checkins={...state.checkins,...cleanCheckins(j.checkins)};
};
$('saveMealPlan').onclick=()=>{state.mealPlans[diaryDate]=currentPlan();const ok=save();renderPlan();say(ok?'Cardápio salvo':'Não foi possível salvar')};
$('shoppingList').onclick=()=>{shoppingSnacks=false;shoppingModal()};
$('checkinNote').oninput=()=>{const c=state.checkins[diaryDate]||{energy:'',note:''};state.checkins[diaryDate]={...c,note:$('checkinNote').value.slice(0,300)};save()};
$('saveCheckin').onclick=()=>{const c=state.checkins[diaryDate]||{energy:'',note:''};state.checkins[diaryDate]={...c,note:$('checkinNote').value.slice(0,300)};const ok=save();renderCheckin();say(ok?'Check-in salvo':'Não foi possível salvar')};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.nutriJump){$(d.nutriJump)?.scrollIntoView({behavior:'smooth',block:'start'})}
 else if(d.swapMeal!==undefined)swapMeal(Number(d.swapMeal));
 else if(d.planRecipe!==undefined){const i=Number(d.planRecipe);if(planChoices[i])recipeModal(currentPlan()[i],mealNames[i])}
 else if(d.checkinEnergy){const c=state.checkins[diaryDate]||{energy:'',note:''};state.checkins[diaryDate]={...c,energy:d.checkinEnergy};save();renderCheckin()}
});
$('homeAddFood').onclick=()=>{diaryDate=today;nav('nutrition');foodModal()};
$('homeRecipes').onclick=()=>{diaryDate=today;nav('nutrition');$('mealPlanner').scrollIntoView({behavior:'smooth',block:'start'})};
// Link the existing recipe library to the same nutrient estimates, including partial data.
recipes.forEach(r=>{const n=recipeNutrients(r);r.p=n.protein==null?null:Math.round(n.protein*10)/10;r.partial=n.partial});
renderRecipes();renderNutrition();

// RitmoCoach: a small, offline adaptive recommender. No LLM, network or API key.
// Historical effort is estimated by weighted nearest-neighbour regression;
// explicit readiness checks and bounded progression always take precedence.
function validRpe(n){return Number.isInteger(n)&&n>=1&&n<=10}
const RitmoCoach=(()=>{
 const patterns={push:['wallpush','push'],pull:['row','angel'],arms:['curl'],legs:['chairsquat','squat','lunge'],posterior:['bridge','calf'],core:['plank','birddog','deadbug']};
 const upper=new Set(['push','wallpush','row','angel','curl','floorpush','slowpush','bagrow']),lower=new Set(['squat','chairsquat','lunge','bridge','calf','pausesquat','bagsquat','baghinge']);
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const dayNum=date=>Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 const age=(record,date)=>dayNum(date)-dayNum(record.date);
 function recent(records,date,limit=7,includeToday=true){
  return records.filter(r=>r&&typeof r.date==='string'&&age(r,date)>= (includeToday?0:1)&&age(r,date)<limit).sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0));
 }
 function samples(records,date,id){
  return recent(records,date,120,true).filter(r=>r.type==='strength'&&Array.isArray(r.exercises)).flatMap(r=>r.exercises.filter(x=>x.id===id&&Number.isFinite(x.reps)&&x.reps>0&&Number.isInteger(x.done)&&x.done>0).map(x=>({...x,age:age(r,date),date:r.date})));
 }
 function predicted(samples,quantity){
  const neighbors=samples.filter(x=>validRpe(x.rpe)).map(x=>({x,d:Math.abs(x.reps-quantity)/Math.max(1,quantity)+x.age/60})).sort((a,b)=>a.d-b.d).slice(0,4);
  if(!neighbors.length)return null;
  let total=0,weight=0;for(const {x,d} of neighbors){const w=1/(.35+d);total+=x.rpe*w;weight+=w}return {value:Math.round(total/weight*10)/10,n:neighbors.length}
 }
 function sessionGroups(r){const ids=(r.exercises||[]).filter(x=>x.done>0).map(x=>x.id);return {upper:ids.some(x=>upper.has(x)),lower:ids.some(x=>lower.has(x))}}
 function build({records,date,check,energy,exercises}){
  const days=recent(records,date,7,true),strength=days.filter(strengthRecord),todayRecords=days.filter(r=>r.date===date);
  const ready=check.symptoms==='none'&&['Bem','Regular','Cansado'].includes(energy)&&['good','poor'].includes(check.sleep);
  if(check.symptoms==='yes')return {kind:'blocked',title:'Interrompa e cuide da recuperação',reason:'Não é seguro sugerir treino com sintomas. Procure avaliação de saúde antes de retomar a atividade que os provoca. Falta de ar, desmaio, dor no peito ou inchaço na garganta exigem atendimento urgente.'};
  if(!ready)return {kind:'check',title:'Como você está hoje?',reason:'Selecione disposição, sono e sintomas antes de gerar um treino adaptado.'};
  if(energy==='Cansado'||check.sleep==='poor')return {kind:'rest',title:'Recuperação primeiro',reason:'Você informou cansaço ou sono ruim. Não aumente o esforço hoje; priorize descanso e alimentação suficiente. Atividades leves são opcionais se estiver confortável e sem sintomas.'};
  if(todayRecords.some(r=>r.type==='strength'||r.type==='run'))return {kind:'rest',title:'Você já se movimentou hoje',reason:'Há uma atividade registrada nesta data. O orientador não acrescenta outra sessão automaticamente. Aproveite para recuperar.'};
  const hardRun=days.some(r=>r.type==='run'&&age(r,date)<=1&&(r.effort==='Intenso'||(validRpe(r.rpe)&&r.rpe>=8)));
  const hardStrength=days.filter(r=>r.type==='strength').some(r=>age(r,date)<=1&&r.exercises?.some(x=>validRpe(x.rpe)&&x.rpe>=8));
  if(hardRun||hardStrength)return {kind:'rest',title:'Dê tempo para recuperar',reason:'Seu registro recente indica esforço elevado. Descanse antes de tentar progredir.'};
  if(['fatloss','conditioning'].includes(check.goal)){
   const dynamic=check.impact==='dynamic'&&energy==='Bem';
   const minutes=[10,20,30].includes(check.minutes)?check.minutes:20,variation=Number.isInteger(check.variation)?clamp(check.variation,0,999):0;
   const groups=[
    dynamic?['runkick','jogplace','highknees','heelrun']:['marchkick','highmarch','heelmarch'],
    ['shadowjab','shadowupper','kneepunch'],
    dynamic?['jackjump','skaterhop','shufflestep']:['lateralreach','skaterstep','stepforward','shufflestep'],
    ['squatpunch','squatreach','squatknee','wallclimb'],
    ['stepforward','lateralreach','heelmarch','marchkick'],
    ['shadowupper','shadowjab','highmarch','wallclimb']
   ];
   const count=minutes===10?3:minutes===20?4:6,used=new Set(['recoverstep']);
   const items=[{id:'recoverstep',sets:1,reps:45,done:0,rpe:null,restSeconds:45,why:'Aquecimento confortável'}];
   for(let i=0;i<count;i++){
    const pool=groups[i].filter(id=>!used.has(id)).map(id=>{const e=exercises.find(x=>x.id===id),hs=samples(records,date,id),last=hs[0];return {e,last,score:(last?Math.min(last.age,14):15)-(validRpe(last?.rpe)&&last.rpe>=7?20:0)}}).filter(x=>x.e).sort((a,b)=>b.score-a.score||a.e.id.localeCompare(b.e.id));
    if(!pool.length)continue;
    const {e,last}=pool[(variation+i)%pool.length];used.add(e.id);
    const easy=energy==='Regular'||validRpe(last?.rpe)&&last.rpe>=7;
    items.push({id:e.id,sets:minutes===10||easy?1:2,reps:easy?Math.min(20,e.reps):e.reps,done:0,rpe:null,restSeconds:easy?90:60,why:easy?'Dose leve pelo esforço ou disposição':e.impact==='baixo'?'Movimento sem salto':'Impacto moderado selecionado'});
   }
   return {kind:'train',category:'Cardio',title:check.goal==='fatloss'?'Cardio em casa · reduzir gordura':'Cardio · condicionamento',reason:'Treino intervalado em ritmo confortável, conforme o tempo e impacto escolhidos. Descanse e desacelere no final. A intensidade é guiada pelo esforço, não pelo suor.',items,minutes,focus:'cardio'};
  }
  if(check.goal==='mobility'){
   const minutes=[10,20,30].includes(check.minutes)?check.minutes:20;
   const ids=['catcow','childpose','hipflexor','butterfly'];
   return {kind:'train',category:'Mobilidade',title:'Mobilidade e relaxamento',reason:'Amplitude confortável, sem dor nem pressa.',minutes,focus:'mobility',items:ids.map(id=>{let e=exercises.find(x=>x.id===id);return {id,sets:1,reps:e.reps,done:0,rpe:null,restSeconds:60,why:'Controle e mobilidade'}})};
  }
  if(strength.length>=3)return {kind:'rest',title:'Semana de força concluída',reason:'Você tem três ou mais sessões de força nos últimos sete dias. A recuperação também faz parte do progresso.'};
  const yesterday=strength.find(r=>age(r,date)===1),previousGroups=yesterday?sessionGroups(yesterday):null;
  if(previousGroups?.upper&&previousGroups?.lower)return {kind:'rest',title:'Recupere o corpo completo',reason:'Você trabalhou superiores e pernas ontem. O orientador evita repetir uma sessão completa em dias seguidos.'};
  const prior=strength[0],priorGroups=prior?sessionGroups(prior):null;
  let focus=previousGroups?.upper?'lower':previousGroups?.lower?'upper':priorGroups?.upper&&!priorGroups?.lower?'lower':priorGroups?.lower&&!priorGroups?.upper?'upper':'full';
  // Variety can change exercise selection but cannot bypass recovery or increase dose.
  const minutes=[10,20,30].includes(check.minutes)?check.minutes:20;
  const variety=Number.isInteger(check.variation)?clamp(check.variation,0,999):0;
  const main=focus==='upper'?['push','pull','arms','core']:focus==='lower'?['legs','posterior','core']:['push','pull','legs','posterior','core'];
  const short=focus==='upper'?['push','pull','core']:focus==='lower'?['legs','posterior','core']:['push','legs','core'];
  const groups=minutes===10?short:minutes===20&&focus==='full'?['push','pull','legs','core']:main;
  const count=minutes===10?1:2;
  const items=groups.map((group,idx)=>{
   const candidates=patterns[group].map(id=>{
    const ex=exercises.find(x=>x.id===id),hs=samples(records,date,id),estimate=predicted(hs,ex.reps);
    // Favor safe familiar movements, novelty and a comfortable effort estimate.
    const recency=hs.length?Math.min(7,hs[0].age):7;
    const difficulty=estimate?Math.max(0,estimate.value-5)*.65:0;
    const easeBias=(!hs.length&&['wallpush','chairsquat'].includes(id))?1:0;
    return {ex,hs,estimate,score:recency*.2-difficulty+easeBias};
   }).sort((a,b)=>b.score-a.score||a.ex.id.localeCompare(b.ex.id));
   const eligible=candidates.filter(x=>!x.estimate||x.estimate.value<8);
   const pool=eligible.length?eligible:candidates;
   const chosen=pool[(variety+idx*(variety%2))%pool.length],{ex,hs}=chosen;
   let reps=ex.reps,sets=count,why='Base inicial';
   const comparable=hs.filter(x=>!Number.isFinite(x.loadKg)||x.loadKg===0),last=comparable[0],prev=comparable[1],known=comparable.filter(x=>validRpe(x.rpe));
   if(last&&validRpe(last.rpe)&&last.rpe>=8){
    reps=Math.max(ex.unit==='seg'?10:4,Math.min(ex.reps,Math.floor(last.reps*.8)));sets=1;why='Menos esforço pelo último registro';
   }else if(last){
    // Never infer success from unreported effort or incomplete sets; avoid a dose jump.
    reps=Math.min(ex.reps+(ex.unit==='seg'?10:4),Math.max(ex.unit==='seg'?10:4,Math.min(ex.reps,last.reps)));
    const complete=x=>x&&Number.isInteger(x.sets)&&x.done>=x.sets&&validRpe(x.rpe)&&x.rpe<=5;
    if(energy==='Bem'&&count===2&&complete(last)&&complete(prev)&&last.date!==prev.date&&last.reps>=prev.reps&&last.reps<=ex.reps+(ex.unit==='seg'?10:4)){
     const step=ex.unit==='seg'?2:1;reps=Math.min(ex.reps+(ex.unit==='seg'?10:4),last.reps+step);why='Pequena evolução após 2 sessões confortáveis';
    }else{why=known.length?'Mantém uma dose confortável':'Sem esforço informado: mantém base conservadora'}
   }
   if(energy==='Regular'){sets=1;reps=Math.min(reps,ex.reps);why='Sessão leve conforme disposição'}
   const expected=predicted(hs,reps);
   return {id:ex.id,sets,reps,done:0,rpe:null,restSeconds:energy==='Regular'||(expected&&expected.value>6)?120:90,why,expected:expected?.value??null,sampleCount:expected?.n??0};
  });
  return {kind:'train',title:focus==='upper'?'Superiores + estabilidade':focus==='lower'?'Pernas + estabilidade':'Corpo completo',reason:previousGroups?'Alternância de grupos para não repetir o treino de ontem.':energy==='Regular'?'Versão mais leve conforme sua disposição.':'Seleção pelo histórico, esforço e alternância dos exercícios.',items,minutes,focus};
 }
 function stats(records,date){
  const week=recent(records,date,7,true),ex=week.filter(x=>x.type==='strength').flatMap(r=>(r.exercises||[]).filter(x=>x.done>0)),rpe=[...ex.filter(x=>validRpe(x.rpe)).map(x=>x.rpe),...week.filter(x=>x.type==='run'&&validRpe(x.rpe)).map(x=>x.rpe)];
  return {sessions:week.length,sets:ex.reduce((n,x)=>n+x.done,0),rpe:rpe.length?rpe.reduce((a,b)=>a+b,0)/rpe.length:null,n:rpe.length};
 }
 function recipeChoice({food,date,choices,meal}){
  const prior=recent(food,date,14,true);
  return choices.map(id=>({id,n:prior.filter(x=>x.recipeId===id).length,match:prior.filter(x=>x.recipeId===id&&x.meal===meal).length})).sort((a,b)=>a.match-b.match||a.n-b.n||a.id.localeCompare(b.id))[0]?.id;
 }
 return {build,predicted,samples,recent,stats,recipeChoice};
})();
function cleanCoachDays(raw){
 const result={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return result;
 for(const [date,d] of Object.entries(raw).slice(-2000)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!d||typeof d!=='object')continue;
  result[date]={sleep:['good','poor'].includes(d.sleep)?d.sleep:'',symptoms:['none','yes'].includes(d.symptoms)?d.symptoms:'',minutes:[10,20,30].includes(d.minutes)?d.minutes:20,variation:Number.isInteger(d.variation)?Math.max(0,Math.min(999,d.variation)):0,...(['balanced','fatloss','conditioning','mobility'].includes(d.goal)?{goal:d.goal}:{}),...(['low','dynamic'].includes(d.impact)?{impact:d.impact}:{})};
 }
 return result;
}
state.coachDays=cleanCoachDays(state.coachDays);
const cleanCoachPrefs=v=>({goal:['balanced','fatloss','conditioning','mobility'].includes(v?.goal)?v.goal:'balanced',impact:['low','dynamic'].includes(v?.impact)?v.impact:'low'});
state.coachPrefs=cleanCoachPrefs(state.coachPrefs);
const coachSettings=date=>({sleep:'',symptoms:'',minutes:20,variation:0,...state.coachPrefs,...state.coachDays[date]});
function recommendation(date){return RitmoCoach.build({records:state.records,date,check:coachSettings(date),energy:state.checkins[date]?.energy||'',exercises})}
function coachOption(date,key,options,selected){return '<div class="smart-options">'+options.map(([v,l])=>'<button class="'+(v==='yes'?'risk-option':'')+'" type="button" data-coach-date="'+date+'" data-coach-key="'+key+'" data-coach-value="'+esc(v)+'" aria-pressed="'+(String(v)===String(selected))+'">'+esc(l)+'</button>').join('')+'</div>'}
function renderAdaptive(date,id){
 const el=$(id);if(!el)return;
 const c=coachSettings(date),energy=state.checkins[date]?.energy||'',plan=recommendation(date),draft=state.drafts[date+'|coach'];
 const showDraft=draft&&plan.kind!=='blocked';
 let output='<div class="smart-output '+(plan.kind==='blocked'?'danger':'')+'"><h3>'+esc(plan.title)+'</h3><p>'+esc(plan.reason)+'</p>';
 if(plan.kind==='train'){
  output+='<div class="smart-list">'+plan.items.map(x=>{const e=exercises.find(y=>y.id===x.id);return '<div><strong>'+e.name+'</strong><small>'+x.sets+' × '+x.reps+' '+e.unit+'<br>'+esc(x.why)+'</small></div>'}).join('')+'</div><p>Faça em ritmo confortável, sem buscar exaustão. A duração é uma referência e inclui pausas.</p>';
  output+='<div class="buttonrow"><button class="btn" data-coach-start="'+date+'">'+(showDraft?'Continuar treino salvo':'Iniciar treino sugerido')+'</button><button class="btn ghost" data-coach-vary="'+date+'" '+(showDraft?'disabled':'')+'>Variar exercícios</button></div>';
 }else if(showDraft&&plan.kind==='check'){output+='<p style="margin-top:8px">Seu rascunho está preservado. Complete o check-in para retomar.</p>'}
 else if(showDraft){output+='<p style="margin-top:8px">Seu rascunho continua salvo; não é necessário terminá-lo hoje.</p>'}
 output+='</div>';
 el.innerHTML='<div class="smart-head"><div class="smart-symbol" aria-hidden="true">✦</div><div><h2>Coach Ritmo</h2><small>'+parseDate(date).toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'})+'</small></div><span class="tag">Local</span></div><div class="smart-controls"><div><span class="smart-label">Objetivo do treino</span>'+coachOption(date,'goal',[['balanced','Força + equilíbrio'],['fatloss','Reduzir gordura'],['conditioning','Condicionamento'],['mobility','Mobilidade']],c.goal)+'</div>'+(['fatloss','conditioning'].includes(c.goal)?'<div><span class="smart-label">Preferência de impacto</span>'+coachOption(date,'impact',[['low','Sem saltos'],['dynamic','Com saltos (familiar)']],c.impact)+'</div>':'')+'<div><span class="smart-label">Disposição</span>'+coachOption(date,'energy',[['Bem','Bem'],['Regular','Regular'],['Cansado','Cansado']],energy)+'</div><div><span class="smart-label">Como dormiu?</span>'+coachOption(date,'sleep',[['good','Bem'],['poor','Mal']],c.sleep)+'</div><div><span class="smart-label">Dor, coceira ou mal-estar agora?</span>'+coachOption(date,'symptoms',[['none','Não'],['yes','Sim']],c.symptoms)+'</div><div><span class="smart-label">Tempo disponível</span>'+coachOption(date,'minutes',[[10,'10 min'],[20,'20 min'],[30,'30 min']],c.minutes)+'</div></div>'+output+'<details class="smart-explain"><summary>Como funciona a inteligência local?</summary><p>O recomendador usa os registros recentes e uma média ponderada de até quatro esforços semelhantes para estimar dificuldade. As regras de descanso e segurança têm prioridade. Só propõe pequena progressão após sessões completas e confortáveis. Sem modelo generativo, Internet ou envio de dados. Não substitui avaliação profissional.</p><p>Referências: <a href="https://www.cdc.gov/physical-activity-basics/measuring/index.html" target="_blank" rel="noopener">CDC — intensidade percebida</a> · <a href="https://www.gov.br/saude/pt-br/composicao/saps/ecv/publicacoes/guia-de-atividade-fisica-para-populacao-brasileira" target="_blank" rel="noopener">Guia brasileiro de atividade física</a>.</p></details>';
}
function startAdaptive(date){
 const plan=recommendation(date);if(plan.kind!=='train'){say('Revise como você está antes de iniciar.');return}
 const key=date+'|coach';
 if(state.drafts[key]){state.draft=state.drafts[key];save();openSession();return}
 // Preserve fixed plans and all other day-specific drafts.
 state.draft={plan:'coach',name:'Coach · '+plan.title,date,started:Date.now(),coach:true,...(plan.category?{category:plan.category}:{}),items:plan.items.map(x=>({...x}))};
 save();openSession();renderHome();renderDraftList();
}
function showCoachFood(date,id){
 const list=state.food.filter(x=>x.date===date),keys=mealNames.filter(m=>list.some(x=>x.meal===m)),recent=RitmoCoach.recent(state.food,date,7),uniqueRecipes=new Set(recent.map(x=>x.recipeId).filter(Boolean)).size;
 const text=recipeSearchText(list.map(x=>x.name+' '+(x.note||'')).join(' '));
 const protein=/ovo|feijao|frango|carne|lentilha|peixe|sardinha|iogurte|leite|queijo|tofu/.test(text),plant=/fruta|maca|mamao|aveia|feijao|lentilha|salada|legume|verdura|cenoura|tomate|folha/.test(text);
 const tips=[];
 if(!list.length)tips.push(['Diário','Ainda não há alimentos registrados nesta data. Se quiser, registre o que realmente comeu; não interpreto falta de registro como falta de comida.']);
 else{tips.push(['Registro do dia',keys.length+' horário(s) de refeição registrado(s). '+(protein?'Os nomes incluem possíveis fontes de proteína.':'Se for útil para a próxima refeição, inclua uma fonte de proteína que você tolere, como ovos ou feijão.')]);tips.push(['Variedade',plant?'Há alimentos vegetais mencionados nos registros. Varie frutas toleradas, verduras e grãos conforme sua disponibilidade.':'Se houver espaço na próxima refeição, acrescente uma fruta tolerada, legumes ou feijão. O registro pode estar incompleto.'])}
 const records=state.records.filter(x=>x.date===date),session=records.some(x=>x.type==='strength'||x.type==='run');
 if(session)tips.push(['Recuperação','Após o exercício, faça uma refeição suficiente com carboidratos e proteína conforme fome e tolerância. Não precisa treinar nem comer para compensar.']);
 const water=sumWater(date);tips.push(['Hidratação',water?volume(water)+' em líquidos registrados. Beba ao longo do dia conforme sede, clima e suor, sem forçar volume.':'Nenhum líquido registrado ainda. Pode registrar a água ou bebidas que consumiu.']);
 const meal=date===today?guessMeal():'Almoço',i=Math.max(0,mealNames.indexOf(meal)),rid=RitmoCoach.recipeChoice({food:state.food,date,choices:pool(i),meal}),r=recipes.find(x=>x.id===rid);
 $(id).innerHTML='<div class="row"><div><h3>Dicas pelo seu diário</h3><small>'+uniqueRecipes+' receita(s) diferente(s) registrada(s) nos últimos 7 dias</small></div><span class="tag">Coach local</span></div>'+tips.map(([t,p])=>'<div class="smart-tip"><span>•</span><div><b>'+t+'</b><p>'+p+'</p></div></div>').join('')+(r?'<div class="coach-note"><b>Ideia para variar · '+meal+'</b><p>'+r.name+' — '+recipeNotes[r.id]+'</p><button class="btn ghost full" style="margin-top:10px" data-coach-meal="'+i+'" data-coach-recipe="'+r.id+'">Ver receita</button></div>':'')+'<button class="btn ghost full" style="margin-top:10px" id="coachMealVariety">Variar o cardápio pelo histórico</button><p class="smart-explain">Sugestões educativas, não metas de calorias, nem avaliação nutricional. Consulte um nutricionista para um plano individual.</p>';
}
function diversifyMeals(){
 const ids=currentPlan();if(state.mealPlans[diaryDate]&&!confirm('Substituir as sugestões salvas deste dia? Os alimentos já registrados não serão alterados.'))return;
 const chosen=ids.map((id,i)=>RitmoCoach.recipeChoice({food:state.food,date:diaryDate,choices:pool(i).filter(x=>x!==id),meal:mealNames[i]})||id);
 state.mealPlans[diaryDate]=chosen;const ok=save();renderNutrition();say(ok?'Cardápio variado salvo':'Alteração apenas nesta sessão');
}
function renderCoachProgress(){
 const date=histDate||today,s=RitmoCoach.stats(state.records,date);
 const week=RitmoCoach.recent(state.records,date,14),ids=exercises.map(x=>x.id).filter(id=>week.some(r=>r.type==='strength'&&r.exercises?.some(x=>x.id===id&&validRpe(x.rpe)&&x.done>0)));
 $('coachProgress').innerHTML='<div class="row"><div><h3>Evolução do esforço</h3><small>Últimos 7 dias até '+parseDate(date).toLocaleDateString('pt-BR')+'</small></div></div><div class="smart-trends"><div><strong>'+s.sessions+'</strong><small>Sessões</small></div><div><strong>'+s.sets+'</strong><small>Séries</small></div><div><strong>'+(s.rpe===null?'—':num(s.rpe,1)+'/10')+'</strong><small>Esforço médio*</small></div></div><p class="smart-explain">* '+s.n+' avaliações informadas. Registro parcial, não mede seu condicionamento clínico.</p>'+(ids.length?'<div class="smart-list">'+ids.slice(0,6).map(id=>{const e=exercises.find(x=>x.id===id),x=RitmoCoach.samples(state.records,date,id).find(x=>validRpe(x.rpe));return '<div><strong>'+e.name+'</strong><small>'+x.reps+' '+e.unit+' · '+x.rpe+'/10<br>'+parseDate(x.date).toLocaleDateString('pt-BR')+'</small></div>'}).join('')+'</div>':'<p class="smart-explain">Informe a dificuldade nos exercícios para que o coach consiga aprender com suas sessões.</p>');
}
function renderRunCoach(){
 const el=$('coachRunTip');if(!el)return;
 const recent=RitmoCoach.recent(state.records,runDay,14).filter(r=>r.type==='run'),last=recent[0],c=coachSettings(runDay);
 let message='Registre a percepção de esforço após a atividade. Mantenha um ritmo que permita conversar, se estiver liberado para correr.';
 if(last)message='Última atividade registrada: '+esc(last.name)+' · '+num(last.km,2)+' km · '+(validRpe(last.rpe)?last.rpe+'/10':esc(last.effort||'esforço não informado'))+'. '+((last.effort==='Intenso'||(validRpe(last.rpe)&&last.rpe>=8))?'Priorize recuperação, sem aumentar o ritmo automaticamente.':'Compare somente atividades semelhantes e não force velocidade ou distância.');
 if(c.symptoms==='yes')message='Você informou sintomas nesta data. Interrompa a atividade e procure avaliação antes de retomar o exercício que os desencadeia.';
 el.innerHTML='<b>Coach de corrida</b><p>'+message+'</p>';
}
function renderCoachPanels(){renderAdaptive(today,'coachHome');renderAdaptive(trainingDate,'coachTrain');renderCoachProgress();renderRunCoach();showCoachFood(diaryDate,'coachNutrition')}
function effortSection(x){
 const last=RitmoCoach.samples(state.records,state.draft.date,x.id),ex=exercises.find(y=>y.id===x.id),est=RitmoCoach.predicted(last,x.reps);
 return '<section class="smart-effort"><div class="row"><h3>Como foi o esforço?</h3><button class="iconbtn" id="clearRpe">Limpar</button></div><p class="smart-explain" style="margin:6px 0 9px">Informe após as séries: 1–3 leve, 4–6 moderado, 7–10 difícil a máximo. Não é uma meta para chegar ao máximo.</p><div class="effort-scale" id="rpeButtons">'+Array.from({length:10},(_,i)=>'<button type="button" data-rpe="'+(i+1)+'" aria-pressed="'+(x.rpe===i+1)+'">'+(i+1)+'</button>').join('')+'</div><p class="smart-explain" id="rpeHint"></p>'+(est?'<p class="smart-explain">Histórico semelhante: esforço estimado '+num(est.value)+'/10 ('+est.n+' registro(s)).</p>':'')+'<div style="margin-top:12px"><span class="smart-label">Intervalo entre séries</span><div class="smart-options" id="restOptions">'+(ex.cardio?[45,60,90,120]:[60,90,120]).map(t=>'<button type="button" data-rest-seconds="'+t+'" aria-pressed="'+((x.restSeconds||90)===t)+'">'+t+'s</button>').join('')+'</div></div><button class="smart-stop" id="symptomStop">Senti dor, coceira ou mal-estar</button></section>';
}
function mountEffort(i){
 const d=state.draft,x=d?.items[i];if(!x)return;
 const next=$('nextExercise');if(!next)return;next.insertAdjacentHTML('beforebegin',effortSection(x));
 function update(){
  $('rpeButtons').querySelectorAll('[data-rpe]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rpe)===x.rpe)));
  $('rpeHint').textContent=validRpe(x.rpe)?x.rpe>=8?'Esforço muito alto: descanse mais, não aumente a carga.':x.rpe>=6?'Esforço registrado. Priorize movimento controlado e descanso.':'Esforço leve registrado. A próxima sugestão usará seu histórico.':'Sem avaliação: o coach não aumenta a dose por falta de informação.';
  $('restOptions').querySelectorAll('[data-rest-seconds]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.restSeconds)===(x.restSeconds||90))));
  $('restBtn').textContent='Descanso '+(x.restSeconds||90)+'s';
 }
 $('rpeButtons').onclick=ev=>{const b=ev.target.closest('[data-rpe]');if(b){x.rpe=Number(b.dataset.rpe);save();update()}};
 $('clearRpe').onclick=()=>{x.rpe=null;save();update()};
 $('restOptions').onclick=ev=>{const b=ev.target.closest('[data-rest-seconds]');if(b){stopRest();x.restSeconds=Number(b.dataset.restSeconds);save();update()}};
 $('restBtn').onclick=()=>{if($('seriesStart')?.textContent==='Pausar')$('seriesStart').click();startRest(x.restSeconds||90)};
 $('symptomStop').onclick=()=>{if(!confirm('Interromper este exercício e preservar o que você já fez?'))return;state.coachDays[d.date]={...coachSettings(d.date),symptoms:'yes'};save();close();renderHome();renderCoachPanels();say('Sessão preservada. Procure avaliação antes de retomar a atividade que causou sintomas.')};
 update();
}
// Decorate existing screens and retain their data flow, records and timers.
const coachBaseHome=renderHome;renderHome=function(){
 coachBaseHome();const plan=recommendation(today),canvas=document.querySelector('.hero .comic-cover'),hero=canvas?.closest('.hero');
 if(hero)hero.classList.toggle('coach-rest',!state.draft&&plan.kind!=='train');
 if(canvas)canvas.hidden=!state.draft&&plan.kind!=='train';
 if(state.draft){
  if(coachSettings(state.draft.date).symptoms==='yes'){$('heroTitle').textContent='Revise seu registro.';$('heroDesc').textContent='Sessão preservada. Não retome a atividade que causou sintomas.';$('heroBtn').textContent='Ver registro →'}
 }else{
  $('heroTitle').textContent=plan.kind==='check'?'Como você está hoje?':plan.title;
  $('heroDesc').textContent=plan.kind==='train'?plan.minutes+' min disponíveis · '+plan.items.length+' exercícios selecionados':plan.reason;
  $('heroBtn').textContent=plan.kind==='train'?'Iniciar treino adaptado →':plan.kind==='check'?'Fazer check-in →':'Ver orientação →';
  $('heroBtn').onclick=()=>plan.kind==='train'?startAdaptive(today):$('coachHome').scrollIntoView({behavior:'smooth',block:'start'});
 }
 renderAdaptive(today,'coachHome');
};
const coachBaseDrafts=renderDraftList;renderDraftList=function(){coachBaseDrafts();renderAdaptive(trainingDate,'coachTrain')};
const coachBaseHistory=renderHistory;renderHistory=function(){coachBaseHistory();renderCoachProgress()};
const coachBaseNutrition=renderNutrition;renderNutrition=function(){coachBaseNutrition();showCoachFood(diaryDate,'coachNutrition');renderAdaptive(today,'coachHome');renderAdaptive(trainingDate,'coachTrain')};
const coachBaseSession=openSession;openSession=function(){coachBaseSession();if(state.draft&&coachSettings(state.draft.date).symptoms==='yes')$('modalContent').insertAdjacentHTML('afterbegin','<div class="notice" style="margin-bottom:12px">Sintomas informados. Não continue a atividade que os provoca. Você pode revisar e salvar apenas o que já realizou.</div>')};
const coachBaseExercise=openSessionExercise;openSessionExercise=function(i){coachBaseExercise(i);mountEffort(i);if(state.draft&&coachSettings(state.draft.date).symptoms==='yes')$('modalContent').insertAdjacentHTML('afterbegin','<div class="notice">Registre apenas o que já realizou. Não continue o exercício que desencadeou sintomas.</div>')};
const coachBaseCheckin=renderCheckin;renderCheckin=function(){coachBaseCheckin();renderHome();renderAdaptive(trainingDate,'coachTrain')};
const coachBaseLoad=loadRun;loadRun=function(date){coachBaseLoad(date);renderRunCoach()};
const coachBaseMerge=mergeNutrition;mergeNutrition=function(j){coachBaseMerge(j);state.coachDays={...state.coachDays,...cleanCoachDays(j.coachDays)};if(j.coachPrefs)state.coachPrefs=cleanCoachPrefs(j.coachPrefs)};
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.coachKey&&d.coachDate){
  const date=d.coachDate,k=d.coachKey,v=d.coachValue;
  if(k==='energy'){if(!['Bem','Regular','Cansado'].includes(v))return;state.checkins[date]={...(state.checkins[date]||{note:''}),energy:v}}
  else{const c={...coachSettings(date)};if(k==='minutes'&&[10,20,30].includes(Number(v)))c.minutes=Number(v);else if(k==='sleep'&&['good','poor'].includes(v))c.sleep=v;else if(k==='symptoms'&&['none','yes'].includes(v))c.symptoms=v;else if(k==='goal'&&['balanced','fatloss','conditioning','mobility'].includes(v)){c.goal=v;state.coachPrefs.goal=v}else if(k==='impact'&&['low','dynamic'].includes(v)){c.impact=v;state.coachPrefs.impact=v}else return;state.coachDays[date]=c}
  save();renderCheckin();renderRunCoach();
 }else if(d.coachVary){const date=d.coachVary;if(state.drafts[date+'|coach']){say('Finalize ou descarte o treino salvo antes de variar.');return}state.coachDays[date]={...coachSettings(date),variation:(coachSettings(date).variation+1)%1000};save();renderHome();renderAdaptive(trainingDate,'coachTrain')}
 else if(d.coachStart)startAdaptive(d.coachStart);
 else if(d.coachRecipe){recipeModal(d.coachRecipe,mealNames[Number(d.coachMeal)])}
 else if(b.id==='coachMealVariety')diversifyMeals();
});
renderHome();renderCoachPanels();


};
