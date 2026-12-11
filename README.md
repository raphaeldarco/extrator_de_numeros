# Extrator de Números — versão 2.0.3

Extensão para Google Chrome que extrai, valida, formata e organiza números diretamente no navegador. Também oferece gravação de tela e envio opcional das gravações ao Google Drive.

## Recursos

### Extração e validação
- Processos no padrão CNJ, com validação do dígito verificador.
- CPF, com validação dos dígitos verificadores.
- CNPJ numérico e alfanumérico, com validação dos dígitos verificadores.
- Sequências numéricas de 9 ou 10 dígitos.
- Identificação automática ou seleção do tipo de dado.
- Remoção de duplicidades, preservando a ordem da primeira ocorrência.
- Formatação com ou sem máscara.
- Cópia em linhas, em uma única linha separada por vírgulas, em linhas com vírgula final ou como lista SQL.

O processamento da extração ocorre localmente no navegador.

### Gravador de tela
- Captura de tela, janela ou guia disponibilizada pelo Chrome.
- Seleção da área que será gravada ou gravação da tela inteira.
- 30 ou 60 FPS e níveis de qualidade alto, médio ou baixo.
- Uso opcional do microfone, mediante autorização do navegador.
- Pausa, retomada, finalização e download do vídeo em WebM.

**Limitação de áudio:** o gravador não captura o áudio interno do computador. O áudio do microfone é opcional.

### Integração com Google Drive
O envio é voluntário e só acontece quando o usuário clica em **Enviar para Google Drive** após concluir uma gravação.

- A extensão autentica a conta por meio do fluxo de identidade do Chrome.
- Os vídeos são enviados para a pasta **Ext-gravações de tela**, criada na raiz do Drive quando necessário.
- Após o upload, a extensão tenta configurar a permissão **Leitor — qualquer pessoa com o link** e disponibiliza as ações **Copiar link** e **Abrir**.
- O objetivo dessa permissão é permitir que qualquer pessoa que tenha o link abra o vídeo, sem precisar receber autorização individual.
- Se a conta Google ou a política de um Google Workspace impedir o compartilhamento público, o upload pode ser concluído mesmo assim; a extensão informa separadamente que a permissão pública não foi aplicada. Nesse caso, o link não deve ser considerado público.

**Atenção ao compartilhamento:** quando a permissão “qualquer pessoa com o link” é aplicada, qualquer pessoa que obtenha o endereço pode acessar o vídeo. Não compartilhe gravações com informações confidenciais, pessoais, processuais ou restritas por meio desse tipo de link. Revise as permissões e remova o acesso pelo próprio Google Drive quando necessário.

### Permissões e OAuth
O manifesto solicita as permissões do Chrome necessárias para a interface, captura de tela, autenticação Google e gerenciamento da janela do gravador. A integração com o Drive utiliza o escopo:

`https://www.googleapis.com/auth/drive.file`

Esse escopo permite que a extensão trabalhe com arquivos criados ou utilizados por ela, sem solicitar acesso geral a todo o conteúdo do Drive. O OAuth Client ID está associado ao ID da extensão publicada. Se o ID da extensão mudar, a configuração OAuth correspondente também precisará ser atualizada no Google Cloud. A Google Drive API deve estar habilitada no projeto.

## Privacidade

- Os textos e números usados na extração são processados localmente.
- A gravação é iniciada somente após ação do usuário e autorização da fonte de captura.
- O microfone só é utilizado quando ativado pelo usuário e autorizado.
- Nenhum vídeo é enviado automaticamente.
- O upload para o Google Drive ocorre somente após solicitação explícita.
- O compartilhamento por link concede acesso a qualquer pessoa que possua o link, se a política do Google permitir a criação dessa permissão.

Leia a [Política de Privacidade](docs/privacidade.html) e os [Termos de Serviço](docs/termos.html).

## Testes automatizados

Os testes da lógica de extração usam o executor nativo `node:test`, sem dependências externas.

Requisitos: Node.js 20 ou superior.

Para executar localmente:

```bash
npm test
```

O GitHub Actions executa essa suíte em pushes para a branch principal e branches de qualidade, além de pull requests direcionados à branch principal.

A suíte automatiza cenários de extração, validação, formatação, duplicidades, ordenação e cópia. Também simula as respostas da API do Google Drive para verificar o pedido de permissão “qualquer pessoa com o link” e o aviso apresentado quando o compartilhamento público é bloqueado. Esses testes simulados não substituem testes manuais no Chrome para captura real de tela, permissões de microfone, OAuth com uma conta real, upload real e abertura do link em janela anônima. O compartilhamento público deve ser confirmado com uma conta/janela que não esteja autenticada na conta proprietária do arquivo.

## Compatibilidade

A extensão utiliza APIs específicas do Google Chrome, incluindo `chrome.desktopCapture` e `chrome.identity`. O fluxo de captura e a integração com o Google Drive devem ser verificados no Chrome com a extensão instalada e as permissões concedidas.

## Estrutura relevante

- `manifest.json`: manifesto Manifest V3, permissões e configuração OAuth.
- `popup.html` / `popup.js`: interface e extração de números.
- `recorder/`: gravador de tela e integração com o Google Drive.
- `docs/`: página do projeto, Política de Privacidade e Termos de Serviço.
- `tests/`: testes automatizados da lógica de extração.

## Versão

Versão atual do manifesto: **2.0.3**.
