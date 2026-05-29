import { ChecklistSection } from '../types';

export const checklistSections: ChecklistSection[] = [
  {
    id: 'decorrer_antes',
    title: 'Antes do Início da Viagem',
    items: [
      { id: 1, text: 'O motorista apresenta descansado / não possui sinais de fadiga ou distração.' },
      { id: 2, text: 'Realiza verificação diária do CT' },
      { id: 3, text: 'Consulta o rotograma / Smart tab e o mesmo está funcionando adequadamente' },
      { id: 4, text: 'Verifica em volta do CT antes do movimento' }
    ]
  },
  {
    id: 'respeito_procedimento',
    title: 'Respeito ao Procedimento da Empresa Quanto a',
    items: [
      { id: 5, text: 'Utilização de uniforme / EPI' },
      { id: 6, text: 'Utilização do cinto de segurança' },
      { id: 7, text: 'Proibição do telefone celular com o veículo ligado e/ou em movimento / fone de ouvido' },
      { id: 8, text: 'Proibição de carona' },
      { id: 9, text: 'Restrição do tabagismo ao dirigir' },
      { id: 10, text: 'Mantém a cabine livre de objetos soltos e/ou cortina aberta (prancheta, garrafas, malas, EPI e etc.)' },
      { id: 11, text: 'Proibição de álcool e drogas (em paradas intermediárias para descanso ou almoço)' }
    ]
  },
  {
    id: 'direcao_segura',
    title: 'Procedimento de Direção Segura',
    items: [
      { id: 12, text: 'Respeita os limites de velocidade máxima (75 km/h – Pista seca e 60 km/h em pista molhada)' },
      { id: 13, text: 'Respeita o limite legal de velocidade para o local (sinalização vertical)' },
      { id: 14, text: 'Praticas de velocidade compatível' },
      { id: 15, text: 'Em rodovias, trafega pela faixa de rolamento correta (em pista dupla deveria trafegar pela faixa da direita)' },
      { id: 16, text: 'Mantém correta a distância de seguimento' },
      { id: 17, text: 'Ultrapassa de forma segura' },
      { id: 18, text: 'Facilita a ultrapassagem de terceiros' },
      { id: 19, text: 'Utiliza corretamente o freio motor em descidas longas' },
      { id: 20, text: 'Sinaliza adequadamente todas as suas intenções' },
      { id: 21, text: 'Conduz com as duas mãos no volante' },
      { id: 22, text: 'Freia antecipadamente / suavemente' },
      { id: 23, text: 'Reduz velocidade ao passar por cruzamento / trechos em manutenção' },
      { id: 24, text: 'Utiliza os três pontos de apoio para subir e descer do CT' },
      { id: 25, text: 'Respeita o semáforo (sem aproveitar se "deu amarelo")' },
      { id: 26, text: 'Certifica-se de outros veículos estacionados ao lado do CT antes de iniciar uma conversão em esquinas / entrada de clientes / rotatórias' },
      { id: 27, text: 'É cortês com os demais motoristas / se comunica com usuários vulneráveis' },
      { id: 28, text: 'Aciona o freio de mão / calça o CT ao estacionar' },
      { id: 29, text: 'Respeita a sinalização de trânsito' },
      { id: 30, text: 'Respeita outros usuários vulneráveis' },
      { id: 31, text: 'Condutor pratica manobra certa (solicitando auxílio para manobras)' },
      { id: 32, text: 'Realiza cruzamento de pista' },
      { id: 33, text: 'Estaciona em local seguro / autorizado' }
    ]
  },
  {
    id: 'utilizacao_cameras',
    title: 'Utilização de Câmeras Embarcadas',
    items: [
      { id: 34, text: 'Durante observação do vídeo, não ocorre pulo no tempo de gravação' },
      { id: 35, text: 'Câmeras em posição correta e funcionando adequadamente' },
      { id: 36, text: 'Não houve danos nas câmeras ou o sistema foi burlado' }
    ]
  },
  {
    id: 'apos_viagem',
    title: 'Após a Viagem',
    items: [
      { id: 37, text: 'Trajeto do ponto A para o ponto B coincide com a programação de entrega' },
      { id: 38, text: 'Comunicam práticas inseguras / quase acidentes' }
    ]
  }
];
