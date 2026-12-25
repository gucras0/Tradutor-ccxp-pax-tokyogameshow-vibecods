# GPU motorUsaGpu — verdade, camadas e fallback

Fato oficial: wllama documenta WebGPU com `n_gpu_layers`: 4 descarrega
4 camadas para a GPU e o resto roda na CPU; 0 desliga a inferência GPU.
Fonte: https://github.com/ngxson/wllama
Motorola confirma Moto G15 com Helio G81 Extreme, Mali-G52 MC2 e 4 GB.
Fonte: https://en-emea.support.motorola.com/app/answers/detail/a_id/183973/~/specifications---moto-g15

Regra do Tradutor:
- adaptador/device obtidos não provam uso pelo motor;
- antes da carga: `motorUsaGpu=nao-provado-motor-nao-carregado`;
- carga/inferência WebGPU concluída com camadas efetivas > 0:
  `motorUsaGpu=sim-parcial-N-camadas`;
- fallback CPU: `motorUsaGpu=nao-fallback-cpu-<motivo>`;
- `camadasGpuPedidas` e `camadasGpuEfetivas` vão no log/medição;
- `gpuUtil` sem instrumento continua não medido; GPU útil e ganho
  só com medição CPU x GPU no Moto G15 bem e celular frio.
