# Planner

Planner pessoal (PWA). Os dados ficam só no aparelho de quem usa; este repositório guarda apenas o código.

## Cereja

Em [`cereja/`](cereja/) fica o Cereja, um diário alimentar (PWA) independente: calorias, macros, água, peso, medidas, exercícios e receitas. Os dados também ficam só no aparelho.

- `js/foods.js`: 587 alimentos da Tabela TACO, 4ª edição (NEPA/UNICAMP), mais itens comuns com valores médios aproximados.
- Busca de marcas e código de barras: [Open Food Facts](https://world.openfoodfacts.org) (ODbL). O app envia só o termo buscado ou o código, e só quando a pessoa pede.
- `vendor/`: leitor de código de barras [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) 3.1.9 (MIT).
- Ao mudar arquivos do Cereja, aumente a versão `V` em `cereja/sw.js`.
