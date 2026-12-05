# Play Store — o que fica com o Pedro (contrato 004)

Prazo: teste interno até 16/12, uso em campo 14/12, publicação até 23/12.

## Antes do build
1. Hospedar `docs/politica-de-privacidade.md` em URL pública HTTPS. O app aponta para
   `https://larvifort.online/privacidade`; se a URL for outra, definir `EXPO_PUBLIC_PRIVACY_URL`
   no perfil `production` do `eas.json`.
2. Preencher o e-mail do encarregado de dados na seção 1 da política.
3. Ícones finais (substituir placeholders): `assets/icon.png` e `assets/adaptive-icon.png` 1024x1024,
   ícone da loja 512x512, feature graphic 1024x500.

## Build e assinatura
4. `android/` está no `.gitignore`: o EAS roda prebuild e assina com keystore gerenciado pelo EAS
   (não com `debug.keystore`). Na primeira vez: `eas build -p android --profile production`
   e aceitar "Generate a new Android Keystore". Guardar backup (`eas credentials`).
5. Opcional: apagar o `android/` local (`rm -rf android`); é regenerado por `npx expo prebuild`.

## Play Console
6. Criar o app (pacote `com.larvifort.mobile`), aceitar Play App Signing.
7. Data Safety: localização precisa (coletada, não compartilhada, só em primeiro plano, obrigatória
   para check-in); fotos (opcional); nome/e-mail (conta); dados criptografados em trânsito;
   exclusão de dados mediante pedido. Sem anúncios.
8. Acesso ao app: criar login de teste (usuário/senha) para a revisão do Google.
9. Política de privacidade: colar a URL do item 1.
10. Classificação de conteúdo, público-alvo (adultos), categoria Empresa.
11. Teste interno: subir o AAB (`eas submit -p android` ou upload manual) e adicionar testadores até 16/12.
