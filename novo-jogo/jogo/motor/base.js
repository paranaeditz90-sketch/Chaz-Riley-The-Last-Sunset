// BASE: constantes que todo o resto usa.
// SPRITES e DADOS chegam prontos do construir.py (imagens ja embutidas).

const SPRITES = DADOS.imagens;          // nome -> imagem (data URI), na ordem de dados/personagens.json
const QL = DADOS.personagens.quadro.largura, QA = DADOS.personagens.quadro.altura;   // tamanho do quadro do sprite

const T = 16;                  // tamanho do bloco
const PASSO = 1 / 120;         // passo fixo da fisica
