#!/usr/bin/env bash
# Reencoda os videos dos passos para o scrub e desfoca o que nao pode aparecer.
#
# Uso: FFMPEG=/caminho/ffmpeg scripts/encode-step-videos.sh <pasta-dos-originais>
# A pasta de entrada precisa ter Step_1..5.mp4 SEM desfoque (as gravacoes
# originais; a versao de 04/10/2026 esta no historico do git). A saida
# sobrescreve src/assets/videos.
#
# - GOP de 5 quadros, sem B-frames: cada seek do carrossel decodifica no maximo
#   4 quadros. Sem audio: o video roda mudo.
# - Desfoque (coordenadas e tempos das gravacoes de 04/10/2026; uma regravacao
#   exige conferir de novo, quadro a quadro):
#   passo 1: cartao "Destino da Carga" (nome da escola), 1,8 s a 3,2 s;
#   passo 4: fila do robo o tempo todo e tela de login do Atende.net (>= 4,45 s);
#   passo 5: fila do robo e janela do Atende.net o tempo todo.
set -euo pipefail

FF="${FFMPEG:-ffmpeg}"
IN="${1:?informe a pasta com os videos originais}"
OUT="$(cd "$(dirname "$0")/.." && pwd)/src/assets/videos"

ENC=(-c:v libx264 -preset slow -crf 24 -g 5 -keyint_min 5 -sc_threshold 0 -bf 0
  -pix_fmt yuv420p -movflags +faststart -an)

"$FF" -v error -y -i "$IN/Step_1.mp4" -filter_complex \
  "[0:v]split[a][b];[b]crop=360:112:100:893,boxblur=14:3[d];[a][d]overlay=100:893:enable='between(t,1.8,3.2)'" \
  "${ENC[@]}" "$OUT/Step_1.mp4"

for n in 2 3; do
  "$FF" -v error -y -i "$IN/Step_$n.mp4" "${ENC[@]}" "$OUT/Step_$n.mp4"
done

"$FF" -v error -y -i "$IN/Step_4.mp4" -filter_complex \
  "[0:v]split[a][b];[b]crop=340:330:840:140,boxblur=10:3[q];[a][q]overlay=840:140[o];[o]boxblur=18:3:enable='gte(t,4.45)'" \
  "${ENC[@]}" "$OUT/Step_4.mp4"

"$FF" -v error -y -i "$IN/Step_5.mp4" -filter_complex \
  "[0:v]split=3[a][b][c];[b]crop=340:330:840:140,boxblur=10:3[q];[c]crop=476:610:0:76,boxblur=14:3[e];[a][q]overlay=840:140[o];[o][e]overlay=0:76" \
  "${ENC[@]}" "$OUT/Step_5.mp4"

ls -l "$OUT"
