# Frontend — NATYELLE NAIL DESIGNER (React + Vite + TypeScript)

    npm install
    npm run dev        # http://localhost:5173  (proxy de /api e /uploads para o backend em :8080)
    npm test           # 43 testes (logica, paginas e login)
    npm run build      # tsc + build de producao em dist/

Variaveis (opcionais): `VITE_BACKEND_URL` (destino do proxy em dev), `VITE_API_URL` (URL da API em producao, se em outro dominio).

Contrato da API publica esperado (Modulo 3 do backend): `GET /api/public/servicos`, `/portfolio`, `/estabelecimento`.
O site nunca inventa dados: sem foto, endereco ou WhatsApp configurados, mostra espacos reservados ou oculta o botao.
