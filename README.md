# Gerador de Diagramas UML

Aplicativo web para criar diagramas UML baseados no padrão UML. Atualmente suporta **Diagramas de Sequência**.

## Características

- Interface web intuitiva e responsiva
- Criação de diagramas de sequência com:
  - Participantes (atores/objetos)
  - Mensagens síncronas, assíncronas e de retorno
  - Geração de código PlantUML

## Tecnologias

- **Backend:** Python + Flask
- **Frontend:** HTML, CSS, JavaScript vanilla
- **Formato de saída:** PlantUML

## Instalação

1. Certifique-se de ter Python 3.8+ instalado

2. Instale as dependências:
```bash
pip install -r requirements.txt
```

## Como Usar

1. Inicie o servidor:
```bash
python app.py
```

2. Abra o navegador em: `http://localhost:5000`

3. Crie seu diagrama de sequência:
   - Adicione participantes (atores, objetos, sistemas)
   - Adicione mensagens entre os participantes
   - Escolha o tipo de mensagem (síncrona, assíncrona, retorno)
   - Clique em "Gerar Diagrama"

4. O código PlantUML será gerado e pode ser usado em ferramentas como:
   - [PlantUML Online](http://www.plantuml.com/plantuml/uml/)
   - VS Code com extensão PlantUML
   - IntelliJ IDEA com plugin PlantUML

## Estrutura do Projeto

```
uml_diagrams/
├── app.py              # Aplicação Flask principal
├── requirements.txt    # Dependências Python
├── templates/
│   └── index.html     # Interface principal
└── static/
    ├── style.css      # Estilos
    └── script.js      # Lógica do frontend
```

## Exemplo de Uso

1. Adicione participantes: "Usuário", "Sistema", "Banco de Dados"
2. Adicione mensagens:
   - Usuário -> Sistema: "Login"
   - Sistema -> Banco de Dados: "Validar credenciais"
   - Banco de Dados --> Sistema: "Credenciais válidas"
   - Sistema --> Usuário: "Acesso permitido"
3. Gere o diagrama

## Tipos de Mensagens

- **Síncrona (->)**: Mensagem que espera resposta
- **Assíncrona (-->>)**: Mensagem sem espera de resposta
- **Retorno (-->)**: Mensagem de retorno/resposta

## Próximas Melhorias

- Renderização visual dos diagramas (sem necessidade de ferramentas externas)
- Exportação em diferentes formatos (PNG, SVG, PDF)
- Suporte para outros tipos de diagramas UML
- Salvamento e carregamento de diagramas
- Adição de mais elementos (ativações, notas, fragmentos)

## Contribuindo

Este projeto está em desenvolvimento ativo. Sugestões e contribuições são bem-vindas!
