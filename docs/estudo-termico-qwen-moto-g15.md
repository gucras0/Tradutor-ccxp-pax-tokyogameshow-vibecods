# Estudo térmico Qwen no Moto G15 — 24/12/2026

Gustavo pediu descobrir como não superaquecer o celular e conectar melhor GPU e partes para o engenho Qwen funcionar. Sem campo quente, sem número inventado, GPU útil NÃO MEDIDA.

## LIDO (fontes oficiais/legais consultadas)
- Android Developers, Thermal API: Android nativo tem status térmico e headroom; throttling de CPU/GPU protege o aparelho. Isso é API nativa, não exposta ao JavaScript da página. https://developer.android.com/games/optimize/adpf/thermal
- Android Developers, Thermal NDK e PowerManager: estados none/light/moderate/severe/critical/emergency/shutdown no nativo. https://developer.android.com/ndk/reference/group/thermal
- MDN BatteryManager charging: Battery Status API é limitada, contexto seguro, nível/carregando quando existir. https://developer.mozilla.org/en-US/docs/Web/API/BatteryManager/charging
- wllama (GitHub/npm): WebGPU opcional, `n_gpu_layers` controla camadas na GPU, multithread exige COOP/COEP, inferência em worker. https://github.com/ngxson/wllama/tree/c878eeec15a03b2813acd7018de510e3e1f16787
- Arm Mali-G52 product support: Bifrost, AFBC/Transaction Elimination reduzem banda de memória e energia; DVFS é do SoC/fabricante, não da página. https://support.arm.com/compute-ip/mali-g52

## NÃO LIDO / NÃO MEDIDO
- Temperatura real do Moto G15 do Gustavo: NÃO MEDIDA (navegador não lê).
- GPU útil, tok/s com camadas GPU, DVFS do Helio G81 neste aparelho: NÃO MEDIDOS.
- Documentação interna MediaTek do Helio G81: NÃO LIDA nesta rodada.
- Sci-Hub pirata: não usado.

## Como o Tradutor aplica
Sinais reais da página: tempo de lote, tarefas longas, heap JS (não é RAM) e bateria quando a API existir. `planoTermicoQwen` junta esses sinais: pressão alta reduz pool/lote/batch, pausa após checkpoint, um motor residente, descarregar na troca, Parar cancela e descarrega. No fraco, `n_gpu_layers` continua 0 e um fio: memória CPU/GPU é compartilhada no celular, então jogar camadas na GPU sem medir pode só mover calor e memória. Comunicação de baixo nível honesta no navegador é worker + WebGPU/WASM quando provado, nunca acesso direto a DVFS, sensor térmico ou frequência.

Segurança física: celular muito quente, bateria inchada, cheiro ou fumaça é parar, desligar da tomada e procurar assistência; nenhum código substitui isso. Nenhum ticket fechado nesta rodada/pela IA; Gustavo decide.
