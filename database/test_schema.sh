#!/usr/bin/env bash
# Testa as migrations e as regras de integridade do banco em um banco temporario.
# Uso: PGHOST=localhost PGUSER=natyelle PGPASSWORD=... ./test_schema.sh
set -u
MIG="$(dirname "$0")/../backend/src/main/resources/db/migration"
DB=natyelle_test
export PGHOST=${PGHOST:-localhost} PGUSER=${PGUSER:-natyelle}
PASS=0; FAIL=0
q() { psql -X -q -v ON_ERROR_STOP=1 -d $DB -tA -c "$1" 2>&1; }
ok()   { echo "  OK   $1"; PASS=$((PASS+1)); }
bad()  { echo "  FALHA $1  -> $2"; FAIL=$((FAIL+1)); }
expect_ok()   { out=$(q "$2") && ok "$1" || bad "$1" "$out"; }
expect_fail() { out=$(q "$2") && bad "$1" "deveria ter sido rejeitado" || ok "$1"; }

psql -X -q -d postgres -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB" || exit 1
echo "== Migrations"
for f in "$MIG"/V*.sql; do
  psql -X -q -v ON_ERROR_STOP=1 -d $DB -f "$f" >/dev/null && ok "$(basename "$f")" || { bad "$(basename "$f")" "erro ao aplicar"; exit 1; }
done

echo "== Dados iniciais"
[ "$(q 'select count(*) from horario_funcionamento')" = 7 ] && ok "7 dias de funcionamento" || bad "dias" "contagem errada"
[ "$(q 'select count(*) from estabelecimento')" = 1 ] && ok "estabelecimento unico" || bad "estab" "contagem errada"
[ "$(q 'select coalesce(endereco,whatsapp,'"''"') from estabelecimento')" = "" ] && ok "endereco/whatsapp NAO inventados" || bad "estab" "tem dados inventados"

echo "== Clientes"
expect_ok   "cria cliente" "insert into cliente(nome) values ('Juliana Santos')"
expect_fail "rejeita duplicada (maiusc./espacos)" "insert into cliente(nome) values ('  JULIANA santos ')"
expect_fail "rejeita nome vazio" "insert into cliente(nome) values ('   ')"
expect_ok   "telefone/email nao exigidos" "insert into cliente(nome) values ('Maria Costa')"

echo "== Servicos"
expect_fail "rejeita preco negativo" "insert into servico(nome,preco,duracao_minutos) values ('x',-1,30)"
expect_fail "rejeita duracao zero"   "insert into servico(nome,preco,duracao_minutos) values ('x',10,0)"

echo "== Agendamentos"
S=$(q "select id from servico limit 1 returning" 2>/dev/null || true); S=$(q "select id from servico order by id limit 1")
C1=$(q "select id from cliente where nome='Juliana Santos'"); C2=$(q "select id from cliente where nome='Maria Costa'")
ins() { echo "insert into agendamento(cliente_id,servico_id,data,hora_inicio,hora_fim,valor,status) values ($C1,$S,'$1','$2','$3',80,'$4')"; }
ins2() { echo "insert into agendamento(cliente_id,servico_id,data,hora_inicio,hora_fim,valor,status) values ($C2,$S,'$1','$2','$3',80,'$4')"; }
expect_ok   "cria 14:00-15:30" "$(ins 2026-12-01 14:00 15:30 CONFIRMADO)"
expect_fail "rejeita sobreposicao total"    "$(ins2 2026-12-01 14:00 15:30 PENDENTE)"
expect_fail "rejeita sobreposicao parcial (inicio)" "$(ins2 2026-12-01 13:00 14:30 PENDENTE)"
expect_fail "rejeita sobreposicao parcial (fim)"    "$(ins2 2026-12-01 15:00 16:00 PENDENTE)"
expect_fail "rejeita agendamento contido"           "$(ins2 2026-12-01 14:30 15:00 PENDENTE)"
expect_ok   "aceita encostado depois (15:30-16:30)" "$(ins2 2026-12-01 15:30 16:30 PENDENTE)"
expect_ok   "aceita encostado antes (13:00-14:00)"  "$(ins2 2026-12-01 13:00 14:00 PENDENTE)"
expect_ok   "aceita mesmo horario em outro dia"     "$(ins2 2026-12-02 14:00 15:30 PENDENTE)"
expect_fail "rejeita fim <= inicio"   "$(ins2 2026-12-03 15:00 15:00 PENDENTE)"
expect_fail "rejeita status invalido" "$(ins2 2026-12-03 10:00 11:00 TALVEZ)"
expect_ok   "CANCELADO nao bloqueia (mesmo periodo)" "$(ins2 2026-12-01 14:00 15:30 CANCELADO)"
expect_ok   "cancelar libera o horario" "update agendamento set status='CANCELADO' where data='2026-12-01' and hora_inicio='14:00' and status='CONFIRMADO'"
expect_ok   "horario liberado pode ser reocupado" "$(ins2 2026-12-01 14:00 15:30 PENDENTE)"
expect_fail "reativar cancelado em conflito e rejeitado" "update agendamento set status='PENDENTE' where status='CANCELADO' and data='2026-12-01' and hora_inicio='14:00'"
expect_ok   "cria atendimento CONCLUIDO (dia limpo)" "$(ins 2026-11-30 10:00 11:00 CONCLUIDO)"
expect_fail "CONCLUIDO tambem ocupa o horario" "$(ins2 2026-11-30 10:30 11:30 PENDENTE)"
expect_fail "FK: cliente inexistente" "insert into agendamento(cliente_id,servico_id,data,hora_inicio,hora_fim,valor) values (999999,$S,'2026-12-10','10:00','11:00',1)"
expect_fail "FK: nao apaga cliente com historico" "delete from cliente where id=$C1"

echo "== Concorrencia (2 sessoes simultaneas, mesmo horario)"
for i in 1 2; do ( psql -X -q -d $DB -c "$(ins2 2026-12-20 10:00 11:00 PENDENTE)" >/dev/null 2>&1; echo $? > /tmp/conc_$i ) & done; wait
n=$(q "select count(*) from agendamento where data='2026-12-20'")
[ "$n" = 1 ] && ok "apenas 1 das 2 requisicoes simultaneas gravou" || bad "concorrencia" "gravou $n"

echo "== Horarios de funcionamento e bloqueios"
expect_fail "dia ativo exige abertura/fechamento" "update horario_funcionamento set abertura=null where dia_semana=1"
expect_fail "intervalo fora do expediente"        "update horario_funcionamento set intervalo_inicio='07:00', intervalo_fim='08:00' where dia_semana=1"
expect_fail "dia_semana invalido"                 "insert into horario_funcionamento(dia_semana) values (8)"
expect_ok   "ferias (varios dias)"      "insert into bloqueio_agenda(tipo,data_inicio,data_fim,motivo) values ('FERIAS','2027-01-05','2027-01-20','Ferias')"
expect_ok   "bloqueio parcial com horas" "insert into bloqueio_agenda(data_inicio,data_fim,hora_inicio,hora_fim) values ('2026-12-05','2026-12-05','15:00','17:00')"
expect_fail "bloqueio data_fim < data_inicio" "insert into bloqueio_agenda(data_inicio,data_fim) values ('2026-12-05','2026-12-04')"
expect_fail "bloqueio com so uma hora"        "insert into bloqueio_agenda(data_inicio,data_fim,hora_inicio) values ('2026-12-05','2026-12-05','10:00')"

echo "== Outros"
expect_fail "estabelecimento: so id=1"  "insert into estabelecimento(id) values (2)"
expect_fail "latitude invalida"          "update estabelecimento set latitude=100"
expect_ok   "admin: email unico (1a)"    "insert into administrador(nome,email,senha_hash) values ('N','a@b.com','x')"
expect_fail "admin: email unico (2a, caixa diferente)" "insert into administrador(nome,email,senha_hash) values ('N','A@B.com','x')"

echo; echo "RESULTADO: $PASS ok, $FAIL falhas"
psql -X -q -d postgres -c "DROP DATABASE $DB"
[ $FAIL -eq 0 ]
