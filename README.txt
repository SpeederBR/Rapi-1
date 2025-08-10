RAPI da Escola (PWA)
=====================
Este é um aplicativo web instalável (PWA) que funciona offline no Android e calcula o RAPI por professor.

Como instalar no celular:
1) Envie a pasta `rapi_pwa.zip` para o celular.
2) Extraia e hospede os arquivos em qualquer serviço estático (ou abra `index.html` direto no celular).
   Sugestões fáceis: GitHub Pages, Netlify, Vercel, ou até um servidor local.
3) Abra a URL no Chrome de Android > Menu (︙) > "Adicionar à tela inicial".
4) O app ficará como se fosse um aplicativo nativo e funcionará offline.

Fluxo de uso:
- Cadastre professores (ou importe CSV).
- Configure o calendário (gerar mês e marcar status ou importar CSV).
- Defina horários (aulas por dia da semana para cada professor).
- Lance faltas por data.
- Gere o relatório mensal e exporte em CSV.

Formato de CSV:
- professores.csv: nome
- calendario.csv: data (YYYY-MM-DD), status (letivo|sabado_letivo|feriado|nao_letivo)

Observações:
- Todos os dados ficam no dispositivo (localStorage). Use "Backup" e "Restaurar" para mover entre aparelhos.
- Se você quiser transformar em APK, recomendo usar o Capacitor ou Bubblewrap (TWA) para empacotar a PWA como app Android.
