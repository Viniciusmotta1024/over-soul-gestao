// Os textos da central de ajuda (/ajuda/) e das políticas (/politicas/<slug>/). scripts/paginas.mjs gera uma página
// para cada item de DOCS, com a faixa de avisos, a nav, o rodapé e os painéis da loja.
//
// Nada inventado: aqui só entra o que a OverSoul confirmou (preço, prazos, WhatsApp, pagamento, entrega do Vista o seu
// Ministério, tabela de medidas, cuidados, ficha da camisa) e o que a lei garante a quem compra: o arrependimento em 7
// dias (Código de Defesa do Consumidor, art. 49), os 90 dias para reclamar de defeito (CDC, arts. 18 e 26) e os
// direitos da LGPD (Lei 13.709/2018, art. 18). Regra de troca de tamanho, quem paga o frete da volta, CNPJ, endereço,
// e-mail e horário ficam de fora até a OverSoul confirmar (lista no fim do README.md).
// Mudou um texto de política? Atualize DATA.
import { WHATSAPP } from '../src/data/pecas.js';

export const DATA = '23 de dezembro de 2026';
export const WA = `https://wa.me/${WHATSAPP}`;
export const FONE = `(${WHATSAPP.slice(2, 4)}) ${WHATSAPP.slice(4, 9)}-${WHATSAPP.slice(9)}`;

// tabela de medidas: a mesma no painel de ajuda e na central de ajuda
const TAMS = ['P', 'M', 'G', 'GG', 'G1'];
const MEDIDAS = [
  ['Oversize americana', ['Largura', '49', '52', '55', '58', '61'], ['Comprimento', '68', '70', '72', '74', '77'], ['Mangas', '21', '22', '23', '24', '25']],
];
export const MEDIDAS_TXT = 'Em centímetros, com a camisa esticada na mesa: largura de uma axila à outra, comprimento do ombro à barra. As medidas podem variar 2 cm para mais ou para menos.';
export const tabela = (ind = '      ') => MEDIDAS.map(([t, ...rows]) => `${ind}<table><caption>${t}</caption><thead><tr><th></th>${TAMS.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, ...v]) => `<tr><th>${k}</th>${v.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('\n');

// links dentro dos textos (o gerador troca o endereço da própria página por âncora)
const a = (href, txt) => `<a class="ul is-line" href="${href}">${txt}</a>`;
const zap = a(WA, FONE);

// as páginas, na ordem da lista lateral e do rodapé
export const PAGS = [
  ['/ajuda/', 'Central de ajuda'],
  ['/politicas/trocas-e-devolucoes/', 'Trocas e devoluções'],
  ['/politicas/envio-e-entrega/', 'Envio e entrega'],
  ['/politicas/privacidade/', 'Privacidade'],
  ['/politicas/termos-de-uso/', 'Termos de uso'],
];

export const DOCS = [
  {
    path: '/ajuda/', k: 'Ajuda', t: 'Central de ajuda',
    desc: 'Como comprar na OverSoul: pedido pelo WhatsApp, pagamento, prazo de produção, tabela de medidas e cuidados com a camisa.',
    lead: 'Como comprar, pagar e receber a sua camisa. Se a resposta não estiver aqui, fale com a gente no WhatsApp.',
    secs: [
      ['como-comprar', 'Como comprar', `<ol class="doc__passos">
          <li>Escolha a camisa e o tamanho no catálogo e ponha na sacola. Na dúvida do tamanho, veja a ${a('/ajuda/#medidas', 'tabela de medidas')}.</li>
          <li>Abra a sacola e toque em “Finalizar pelo WhatsApp”: a mensagem já abre pronta com as camisas, os tamanhos e o total. É só enviar.</li>
          <li>A gente confirma o pedido na conversa e combina com você o pagamento e a entrega.</li>
          <li>A camisa é produzida e enviada: são cerca de 15 dias do pedido até o envio.</li>
        </ol>
        <p>Não precisa de cadastro nem de senha. A sacola fica guardada no seu navegador até você finalizar.</p>`],
      ['pagamento', 'Pagamento', `<p>Nas compras da loja, o pagamento é combinado na conversa do WhatsApp, depois que a gente confirma o pedido. O site não faz cobranças e não pede dados de cartão.</p>
        <p>Nos pedidos de igrejas, ministérios e eventos (${a('/vista-o-seu-ministerio/', 'Vista o seu Ministério')}), o pagamento é pelo Mercado Pago: Pix, cartão de crédito ou de débito.</p>`],
      ['prazos', 'Prazos de produção e entrega', `<p>As camisas são feitas sob demanda: depois do pedido, a camisa e a estampa são produzidas e a arte é prensada na peça. São cerca de <b>15 dias</b> do pedido até o envio.</p>
        <p>Nos pedidos de igrejas e ministérios, a produção leva de <b>20 a 25 dias úteis</b>.</p>
        <p>O tempo de entrega depende da sua cidade, e a gente informa no WhatsApp. Mais detalhes em ${a('/politicas/envio-e-entrega/', 'Envio e entrega')}.</p>`],
      ['medidas', 'Tabela de medidas', `<p>${MEDIDAS_TXT}</p>
${tabela('        ')}
        <p class="dim">Dica: compare com uma camisa que você já tem e de que gosta do caimento.</p>`],
      ['cuidados', 'Cuidados com a camisa', `<ul class="doc__lista">
          <li>Lave do avesso, com água fria e sabão neutro.</li>
          <li>Evite alvejante e secadora.</li>
          <li>Seque à sombra.</li>
          <li>Não passe o ferro em cima da estampa.</li>
        </ul>`],
      ['a-camisa', 'A camisa', `<dl class="doc__ficha">
          <div><dt>Tecido</dt><dd>100% algodão, fio 30.1, 160 g/m²</dd></div>
          <div><dt>Modelagem</dt><dd>Oversize americana, com reforço de ombro a ombro</dd></div>
          <div><dt>Gola</dt><dd>Alta canelada, 3 cm</dd></div>
          <div><dt>Estampa</dt><dd>DTF, prensada camisa por camisa</dd></div>
          <div><dt>Tamanhos</dt><dd>P, M, G, GG e G1</dd></div>
          <div><dt>Preço</dt><dd>R$ 89,90</dd></div>
          <div><dt>Origem</dt><dd>Feita no Rio de Janeiro</dd></div>
        </dl>`],
      ['trocas', 'Trocas e devoluções', `<p>Você pode desistir da compra em até 7 dias depois de receber a camisa e tem 90 dias para avisar se ela tiver algum defeito. O passo a passo está em ${a('/politicas/trocas-e-devolucoes/', 'Trocas e devoluções')}.</p>`],
      ['igrejas', 'Para igrejas e ministérios', `<p>Camisas com a arte da sua igreja, do seu ministério ou do seu evento, a partir de 20 camisas, em 11 cores. A criação da arte custa R$ 150, com duas correções; a arte pronta que vocês mandam vai para a camisa como foi recebida.</p>
        <p>${a('/vista-o-seu-ministerio/', 'Conheça o Vista o seu Ministério')}</p>`],
      ['atendimento', 'Atendimento', `<p>Pelo WhatsApp ${zap}: pedidos, dúvidas de tamanho, trocas e orçamentos.</p>`],
    ],
  },
  {
    path: '/politicas/trocas-e-devolucoes/', k: 'Políticas', t: 'Trocas e devoluções', data: true,
    desc: 'Como desistir da compra em até 7 dias ou avisar de um defeito em até 90 dias, pelo WhatsApp, como garante o Código de Defesa do Consumidor.',
    lead: 'O que fazer se você quiser desistir da compra ou se a camisa tiver algum defeito. Tudo começa por uma mensagem no WhatsApp.',
    secs: [
      ['arrependimento', 'Desistir da compra', `<p>A compra na OverSoul é feita a distância, pelo site e pelo WhatsApp. Por isso, você pode desistir dela em até <b>7 dias</b> a contar do dia em que recebeu a camisa, sem precisar dizer o motivo. É o direito de arrependimento do Código de Defesa do Consumidor (art. 49).</p>
        <p>Quando você desiste nesse prazo, tudo o que foi pago, inclusive o frete, é devolvido de imediato, com correção monetária.</p>`],
      ['defeito', 'Camisa com defeito', `<p>Se a camisa tiver um defeito de costura, de tecido ou de estampa, avise a gente em até <b>90 dias</b> a partir do recebimento (CDC, art. 26). Se o defeito só aparecer com o uso, os 90 dias contam do dia em que ele ficou evidente.</p>
        <p>A OverSoul tem até 30 dias para resolver o problema. Se não resolver nesse prazo, você escolhe entre outra camisa igual, em perfeitas condições, o dinheiro de volta com correção ou um desconto proporcional no preço (CDC, art. 18).</p>`],
      ['como-pedir', 'Como pedir', `<ol class="doc__passos">
          <li>Mande uma mensagem no WhatsApp ${zap} dizendo se é desistência ou defeito.</li>
          <li>Diga o seu nome e qual camisa e tamanho você recebeu. Se for defeito, mande uma foto dele.</li>
          <li>A gente combina com você, na conversa, como a camisa volta.</li>
        </ol>`],
      ['tamanho', 'Antes de pedir: o tamanho', `<p>As camisas são feitas sob demanda, uma a uma, depois do pedido. Para acertar no tamanho, compare a ${a('/ajuda/#medidas', 'tabela de medidas')} com uma camisa que você já tem, ou pergunte no WhatsApp antes de fechar o pedido.</p>`],
      ['igrejas', 'Pedidos de igrejas e ministérios', `<p>Quando a OverSoul cria a arte (R$ 150), a criação inclui duas correções. A arte pronta que vocês mandam vai para a camisa do jeito que foi recebida, sem correções.</p>`],
    ],
  },
  {
    path: '/politicas/envio-e-entrega/', k: 'Políticas', t: 'Envio e entrega', data: true,
    desc: 'Camisas feitas sob demanda no Rio de Janeiro: cerca de 15 dias do pedido até o envio. Prazo de entrega combinado pelo WhatsApp.',
    lead: 'Como a sua camisa é feita no Rio de Janeiro e chega até você.',
    secs: [
      ['producao', 'Produção sob demanda', `<p>Cada camisa é produzida depois do pedido: a camisa e a estampa são feitas e a arte é prensada na peça, no Rio de Janeiro. São cerca de <b>15 dias</b> do pedido até o envio.</p>
        <p>Nos pedidos de igrejas, ministérios e eventos, a produção leva de <b>20 a 25 dias úteis</b>.</p>`],
      ['entrega', 'Prazo de entrega', `<p>O tempo de entrega depende da sua cidade, e a gente informa no WhatsApp quando combina a entrega com você. O prazo total é o da produção somado ao do transporte.</p>`],
      ['como-enviamos', 'Como enviamos', `<p>Nas compras da loja, a forma de envio é combinada na conversa do WhatsApp, junto com o pagamento.</p>
        <p>Os pedidos de igrejas e ministérios vão pelo Melhor Envio, plataforma de fretes que trabalha com os Correios e com transportadoras.</p>`],
      ['endereco', 'Endereço de entrega', `<p>Na conversa, a gente pede o nome de quem recebe e o endereço completo, com CEP. Confira os dados antes de confirmar: é para esse endereço que a camisa vai.</p>`],
      ['problemas', 'Algum problema na entrega?', `<p>Se a camisa atrasar, não chegar ou chegar com a embalagem danificada, fale com a gente pelo WhatsApp ${zap}. Se ela chegar com defeito, veja ${a('/politicas/trocas-e-devolucoes/', 'Trocas e devoluções')}.</p>`],
    ],
  },
  {
    path: '/politicas/privacidade/', k: 'Políticas', t: 'Política de privacidade', data: true,
    desc: 'Quais dados a OverSoul recebe, para que usa e como pedir para ver, corrigir ou apagar os seus dados, como manda a LGPD.',
    lead: 'Quais dados a OverSoul recebe, para que usa e como você pode pedir para ver, corrigir ou apagar os seus dados, como manda a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).',
    secs: [
      ['quem', 'Quem cuida dos seus dados', `<p>A OverSoul, marca de camisas cristãs feitas no Rio de Janeiro. Para qualquer assunto sobre os seus dados, fale com a gente pelo WhatsApp ${zap}.</p>`],
      ['site', 'O que o site guarda', `<p>O site não tem cadastro, login nem pagamento, e não usa cookies, ferramentas de análise ou de anúncios. Ele guarda só duas coisas, no seu próprio navegador:</p>
        <ul class="doc__lista">
          <li>as camisas que você põe na sacola, para ela continuar lá quando você muda de página;</li>
          <li>uma marca de que você está trocando de página, para a animação da troca.</li>
        </ul>
        <p>Essas informações ficam no seu aparelho e não chegam até a gente. Para apagar, é só esvaziar a sacola ou limpar os dados do site no navegador.</p>`],
      ['conversa', 'O que a gente recebe', `<p>Quando você finaliza a sacola ou pede um orçamento, o site só abre o WhatsApp com a mensagem pronta: nada é enviado antes de você mandar. Na conversa, a gente recebe o seu número, o seu nome no WhatsApp e o que você escrever: as camisas e os tamanhos e, no orçamento, o seu nome, o da igreja, do ministério ou do evento, a quantidade, a arte e as cores.</p>
        <p>Para entregar o pedido, a gente precisa também do nome de quem recebe e do endereço com CEP.</p>`],
      ['uso', 'Para que a gente usa', `<p>Só para atender você: responder, produzir e entregar o pedido, combinar o pagamento e cumprir obrigações legais, como as fiscais. São as bases da LGPD para a execução de um contrato e o cumprimento de obrigação legal (art. 7º, incisos II e V).</p>`],
      ['compartilhamento', 'Com quem a gente compartilha', `<p>Só com quem é preciso para o pedido chegar até você:</p>
        <ul class="doc__lista">
          <li>a plataforma de envio e a transportadora, com o nome, o endereço e o telefone de quem recebe;</li>
          <li>o Mercado Pago, quando o pagamento é feito por ele.</li>
        </ul>
        <p>A conversa passa pelo WhatsApp, que tem a própria política de privacidade. A gente não vende os seus dados.</p>`],
      ['hospedagem', 'Hospedagem do site', `<p>O site fica hospedado na Hostinger. Como em qualquer site, o servidor pode registrar dados técnicos de cada acesso, como endereço IP, data e hora, para segurança e funcionamento.</p>`],
      ['tempo', 'Por quanto tempo', `<p>Pelo tempo necessário para atender o pedido e cumprir as obrigações legais. Depois disso, os dados são apagados (LGPD, art. 16).</p>`],
      ['direitos', 'Os seus direitos', `<p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
        <ul class="doc__lista">
          <li>a confirmação de que a gente tem dados seus e o acesso a eles;</li>
          <li>a correção de dados incompletos, errados ou desatualizados;</li>
          <li>a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desacordo com a lei;</li>
          <li>a portabilidade dos dados para outro fornecedor;</li>
          <li>a eliminação dos dados tratados com o seu consentimento e a revogação desse consentimento;</li>
          <li>a informação de com quem a gente compartilhou os seus dados.</li>
        </ul>
        <p>Peça pelo WhatsApp. Você também pode reclamar na Autoridade Nacional de Proteção de Dados (ANPD).</p>`],
      ['mudancas', 'Mudanças nesta política', `<p>Quando esta política mudar, a data no alto da página muda junto.</p>`],
    ],
  },
  {
    path: '/politicas/termos-de-uso/', k: 'Políticas', t: 'Termos de uso', data: true,
    desc: 'As regras para usar o site e comprar na OverSoul: pedidos pelo WhatsApp, preços, Vista o seu Ministério, direitos autorais e lei aplicável.',
    lead: 'As regras para usar o site e comprar na OverSoul.',
    secs: [
      ['site', 'O site', `<p>O site lojaoversoul.com.br é a vitrine da OverSoul: mostra as camisas, os preços, as medidas e o serviço Vista o seu Ministério. A compra é fechada pelo WhatsApp; o site não faz cobranças.</p>`],
      ['pedidos', 'Pedidos e preços', `<p>Cada camisa custa R$ 89,90. Ao finalizar a sacola, você manda o pedido pelo WhatsApp; a gente confirma e combina com você o pagamento e a entrega. Depois do pedido, a camisa é produzida e sai para entrega em cerca de 15 dias.</p>
        <p>As fotos mostram as camisas de verdade, mas a cor pode mudar um pouco de uma tela para outra. As medidas da tabela podem variar 2 cm para mais ou para menos.</p>`],
      ['ministerio', 'Vista o seu Ministério', `<p>Pedidos a partir de 20 camisas, em 11 cores. A criação da arte custa R$ 150 e inclui duas correções; a arte pronta que vocês mandam vai para a camisa como foi recebida, sem correções. O pagamento é pelo Mercado Pago (Pix, crédito ou débito), a produção leva de 20 a 25 dias úteis e o envio é pelo Melhor Envio. O valor de cada pedido sai no orçamento.</p>
        <p>Mandem só arte que vocês criaram ou que têm autorização para usar.</p>`],
      ['autoria', 'Artes, fotos e textos', `<p>As artes das camisas, as fotos e os textos do site são da OverSoul e são protegidos pela Lei de Direitos Autorais (Lei 9.610/1998). Não podem ser copiados nem usados sem autorização.</p>`],
      ['politicas', 'Trocas, entrega e privacidade', `<p>Valem as políticas de ${a('/politicas/trocas-e-devolucoes/', 'trocas e devoluções')}, de ${a('/politicas/envio-e-entrega/', 'envio e entrega')} e de ${a('/politicas/privacidade/', 'privacidade')}.</p>`],
      ['lei', 'Lei aplicável', `<p>Estes termos seguem as leis do Brasil, em especial o Código de Defesa do Consumidor. Você pode procurar a Justiça da cidade onde mora (CDC, art. 101).</p>`],
    ],
  },
];
