# Mão na Massa

Caderno de pizza em português para planejar o jantar, acompanhar a massa e comparar fornadas. Aplicação estática com Next.js, React, TypeScript, Tailwind CSS, componentes no padrão shadcn/ui, IndexedDB e React Three Fiber.

## Uso

1. Abra **Planejar fornada**. Escolha a massa ou crie uma receita no livro. As duas fórmulas iniciais são exemplos adaptáveis para forno doméstico. Os vídeos do YouTube são referências externas independentes.
2. Informe quantidade, gramas por pizza ou insumo disponível, equipamento, temperaturas e horário de servir. A fórmula usa percentuais sobre toda a farinha. Em Poolish e Biga o fermento seco entra no pré-fermento. Em Levain informe a farinha já fermentada e a hidratação do levain ativo. As quantidades da composição do levain já fazem parte do peso da massa.
3. Confira tempos e etapas. Ajuste fermentação conforme a temperatura e a evolução real da massa. O plano reserva uma cocção por pizza, em sequência. Importe o arquivo de agenda no seu calendário para lembretes de longa duração e confira os alarmes. Reimporte após mudar os horários.
4. Na bancada, ative a voz e permita o microfone. Experimente “próximo”, “voltar”, “repetir”, “iniciar timer”, “pausar”, “câmera lenta” ou “velocidade normal”. O navegador pode usar reconhecimento remoto. Nas técnicas, toque no nome do gesto para pausar a sequência. Alterne entre as fotos ilustrativas geradas por IA, o vídeo de seis segundos e o modelo 3D. As setas indicam o movimento da massa. Arraste o modelo para girar.
5. Avançar encerra o timer da etapa. O horário final fica salvo ao sair da tela. O alarme depende da página ativa. O sistema pode liberar o bloqueio da tela.
6. Registre o resultado, selecione um ajuste e use **Repetir com ajustes**. Edite o parâmetro sugerido antes de salvar. Compare duas versões concluídas em **Fornadas**.

## Dados no aparelho

Sem cadastro na aplicação ou backend de dados. As receitas, fotos e versões ficam no IndexedDB por navegador e domínio. Exportar o JSON em Configurações inclui as fotos. A restauração substitui todo o caderno após confirmação. Faça backup antes de mudar de domínio, aparelho ou navegador ou apagar os dados do site. Não há sincronização.

Na primeira visita, aguarde **Disponível offline** em Configurações. No Chrome do Android, use **Adicionar à tela inicial**. A voz e links externos podem exigir rede. Teste a voz com ruído e a leitura a 60 a 80 cm no aparelho real.

## Desenvolvimento

Use Node.js 24, npm e Python 3 (servidor local dos testes de navegador).

```sh
npm ci
npm run dev
```

## Verificação

```sh
npm run format
npm run lint
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
```

O Playwright abre o build de produção em uma janela móvel. O teste de backup inspeciona o arquivo em memória e importa esse conteúdo. Para usar outro Chromium local, defina CHROMIUM_PATH com o caminho do executável.

## Vercel

Importe este repositório na Vercel com a branch de produção `master`, a raiz padrão e o comando `npm run build`. O build exporta `out/` e gera o service worker. Não há variáveis de ambiente obrigatórias. Use HTTPS e um domínio estável para manter o caderno.

Consulte o [guia do template](docs/starter.md) para os controles de segurança originais.
