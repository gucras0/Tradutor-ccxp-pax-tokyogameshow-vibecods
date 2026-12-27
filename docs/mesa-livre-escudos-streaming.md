# Mesa Livre — escudos, Gravewright e streaming

Estado em 27/12/2026, v1.2.152. Escrito, testado local e publicado
são três coisas; provado no campo é a quarta e ainda falta: Moto G15
frio, câmera real, dois aparelhos e Pages do fork Togetherness.

## A mesa hoje (2D só)

Decisão do Gustavo depois do campo: o 3D não deu certo, então a mesa
é 2D, fundo verde de feltro, botões flutuantes (+, −, ⌂, 📷).

- 📷 Foto miniatura / Foto fundo: a câmera abre na hora
  (`capture="environment"`), a foto vira miniatura ou fundo.
- Payload pequeno antes de viajar para os outros jogadores: JPEG
  reduzido no aparelho — miniatura até 512px, fundo até 1280px,
  imagem até 1024px, com teto de bytes e o tamanho em KB nomeado
  no log da mesa. Foto grande nunca viaja inteira.
- Meu fundo / Minha miniatura / Imagem: arquivo salvo, mesmo payload.
- Gerar miniatura IA: descreve o bonequinho, gerador externo
  (Gemini/OpenAI) com a chave da própria pessoa, guardada só no
  aparelho; a imagem gerada também entra reduzida em JPEG.

## Três escudos do Mestre

Traduzidos em palavras próprias, nomes e números apenas — nenhum
texto, arte, carta, mapa ou aventura de livro no site público.
Botões em Regras: **Escudo SWADE**, **Escudo Savage Pathfinder** e
**Escudo Gêneros**; atalho 🛡️ no painel Savage.

1. **SWADE, todas as opções:** Alvo 4, Ampliação a cada 4, dado que
   explode, Dado Selvagem, Falha Crítica; Aparar, Resistência, dano,
   Penetração de Armadura e Absorção; estados Abalado, Distraído,
   Vulnerável, Atordoado, Agarrado, Caído, Fatigado/Exausto,
   Ferimento e Incapacitado; cobertura, iluminação, distância,
   ações múltiplas, mirar, defesa total, ataque localizado e
   agrupamento; Apoio, Teste e Truque; iniciativa por carta com
   Curinga e Benes; Perseguição, Tarefa Dramática, Interlúdio,
   Batalha em Massa, Conflito Social; poderes/Pontos de Poder e
   veículo. Modificadores e estados também em listas próprias, com
   calculadores de dano com PA, Absorção, custo de poder, estágio
   por Avanços e tabelas rápidas (Lesão 2d6, Medo d20, Reação 2d6).
2. **Savage Pathfinder:** mesmas rolagens; grade, Explosão Média,
   Modelo de Cone, névoa lisa e baralho com coringas no botão do
   painel; mapa da própria pessoa entra como foto de fundo.
3. **Gêneros:** Horror (Medo, iluminação, névoa), Ficção Científica
   (veículo, perseguição, distância) e Super-Poderes (poderes,
   explosões, Batalha em Massa).

## Gravewright e os outros VTT

- **Gravewright** (GPL-3.0): servidor Django/Python, não roda no
  GitHub Pages nem só no celular. Daqui aproveitamos só o que roda
  no aparelho, copiado com crédito e licença: cartas
  (`assets/gravewright-hand.js`) e desenho
  (`assets/gravewright-drawing.js`). Hospedar no celular via
  Termux é experimental e NÃO PROVADO.
- **Togetherness** (sjbrown, AGPL-3.0): fork inteiro na conta do
  Gustavo com mods (bandeja Savage, explosões/cone/névoa com
  textura própria, botão 📷). O Pages da cópia está desligado e dá
  404; por isso o botão grande abre a Mesa Livre 2D, que funciona.
- **Foundry, Owlbear Rodeo e Roll20:** fechados/pagos. Ideia se
  reimplementa em palavras próprias; código e arte não se copiam.
  Pacote oficial Savage Pathfinder é pago e a Fan License exclui
  cenários licenciados: nenhuma textura oficial no site.
- **Multi-jogador:** Trystero (MIT) sobre WebRTC, aparelho do
  Mestre hospeda, estado pequeno em JSON com revisão e hash,
  perfil e rolagem como evento. Dois aparelhos: NÃO PROVADO.

## Streaming

- **Modo Espectador:** só a mesa, sem botões (`?espectador=1` ou
  botão na aba Mesa), para transmitir a tela.
- **Discord: transmitir:** copia o código da sala e abre o Discord;
  a pessoa entra na chamada e transmite a tela.
- **Arrasto coalescido:** durante o arrasto o estado viaja no
  máximo a cada 80 ms; no fim do gesto, envia na hora.
- **Actual play SWADE:** botões abrem busca no YouTube, no Google e
  transcrições/legendas — só no toque, nada carrega sozinho.
- Próximo, a provar no campo: rolagem e iniciativa grandes na tela
  do espectador, câmera seguindo a peça da vez, música da banda
  baixa ao fundo.

## Roadmap da mesa

1. Provar no Moto G15 frio: abrir, 📷 foto miniatura e fundo,
   payload em KB, escudos, arrastar sem travar, celular frio.
2. Dois aparelhos: hospedar, entrar com código, foto e rolagem
   chegando do outro lado, sair e voltar sem duplicar.
3. Ligar Pages/Actions no fork Togetherness e conferir a cópia.
4. Marcadores de estado na peça (Abalado, Distraído, Vulnerável)
   com desenho e texto próprios.
5. Streaming: espectador com rolagem grande e câmera na peça da vez.
6. Só depois, qualquer oferta: decisão do Gustavo. AGPL, sem venda.

## Auditoria do JavaScript externo (27/12/2026)

Conferido arquivo a arquivo, licença e crédito na fonte:

| Peça | Origem | Licença | Como entra |
|---|---|---|---|
| `assets/gravewright-hand.js` | Gravewright, commit e6bc402 | GPL-3.0-only | copiado verbatim, crédito no arquivo |
| `assets/gravewright-drawing.js` | Gravewright, commit e6bc402 | GPL-3.0-only | copiado verbatim, crédito no arquivo |
| `assets/swade-initiative-tracker-cartas.js` | twistymaze/swade-initiative-tracker, commit 4f16f51 | GPL-3.0 | copiado, tipos removidos, crédito no arquivo |
| `assets/lipefl-ampliacao-calc.js` | lipefl/Macros-Swade-Foundry, commit e451558 | MIT | conta copiada, crédito no arquivo |
| Trystero 0.27.0 | dmotz/trystero | MIT | nenhum código copiado; adaptador próprio carrega da rede só por ação explícita, versão fixada |
| Togetherness | sjbrown/togetherness | AGPL-3.0 | fork inteiro na conta do Gustavo com mods; na Mesa, só conceito local-first, implementação própria |
| Geradores de imagem | Gemini / OpenAI | serviço externo | só com a chave da própria pessoa, guardada no aparelho; sem chave, nada chama |

Não copiado, por licença ou por ser fechado: Foundry, Owlbear
Rodeo, Roll20, pacote oficial Savage Pathfinder, Maeter/
savage-dashboard e lipefl/swade-tools (sem licença visível).
Ideia desses entra reimplementada em palavras próprias.
Links de Discord, YouTube e Google só abrem no toque da pessoa.
Registro completo em `licencas-js.html` e `THIRD-PARTY-LICENSES.md`.
