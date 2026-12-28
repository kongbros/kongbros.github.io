#!/bin/zsh
# 시험 여럿을 차례로 돌려 한 줄씩 추린다. 자세한 글은 결과 폴더에 남는다(OUT으로 바꾼다).
# 쓰기: PLAYWRIGHT=... test/all.sh lobby regress shortcut offline
cd ${0:A:h}/..; O=${OUT:-$(mktemp -d)}; mkdir -p $O; bad=0
for t in $@; do
  s=$(date +%s); node test/$t.cjs > $O/$t.txt 2>&1; c=$?; [[ $c -ne 0 ]] && bad=1
  echo "$t 종료=$c 통과=$(grep -c '^통과' $O/$t.txt) 실패=$(grep -c '^실패' $O/$t.txt) $(( $(date +%s) - s ))초 $(grep -m1 -h '^실패' $O/$t.txt | cut -c1-120)"
done
echo "자세히: $O"; exit $bad
