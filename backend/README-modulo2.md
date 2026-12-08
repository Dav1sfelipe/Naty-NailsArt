# Rodar os testes do Modulo 2 (backend)

1. Crie o banco de testes (uma vez):
   createdb -U postgres natyelle_test   # ou: CREATE DATABASE natyelle_test OWNER natyelle;
2. Defina (se diferente do padrao): TEST_DB_URL, TEST_DB_USER, TEST_DB_PASSWORD
   ATENCAO: o banco de teste e APAGADO e recriado a cada execucao. Nunca aponte para natyelle_db.
3. cd backend && mvn test
