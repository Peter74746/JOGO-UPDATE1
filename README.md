# Arena dos Três Mestres (online + mobile)
Servidor Node autoritativo (60 Hz) + cliente HTML5. Krist, Thiago e Pedro; CPU, 2P local, online (sala/partida rápida), controles touch.

## Rodar
    npm install && npm start      # http://localhost:3000

## Deploy
- **Render / Railway / Fly.io:** suba a pasta (ou Dockerfile), comando `npm start`, usa a variável PORT. WebSocket funciona na mesma porta (https -> wss automático).
- **VPS:** `npm i -g pm2 && pm2 start server.js`; no nginx use `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`.
- Health check: `/health`.
