import express from 'express';
import mysql from 'mysql2/promise';
import { GoogleGenAI } from '@google/generative-ai';
import cors from 'cors';
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json());

// Conexão com o Banco de Dados
const db = await mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// Inicialização da API do Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Rota para listar todos os personagens
app.get('/api/personagens', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, nome, avatar_url FROM personagens');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar personagens' });
  }
});

// Rota para buscar o histórico de um personagem específico
app.get('/api/chat/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [messages] = await db.query(
      'SELECT remetente, conteudo FROM historico_mensagens WHERE personagem_id = ? ORDER BY criado_em ASC',
      [id]
    );
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar histórico' });
  }
});

// Rota Principal: Enviar mensagem e obter resposta da IA
app.post('/api/chat', async (req, res) => {
  const { personagem_id, mensagem } = req.body;

  if (!personagem_id || !mensagem) {
    return res.status(400).json({ error: 'Parâmetros ausentes' });
  }

  try {
    // 1. Salvar imediatamente a mensagem do usuário no banco
    await db.query(
      'INSERT INTO historico_mensagens (personagem_id, remetente, conteudo) VALUES (?, ?, ?)',
      [personagem_id, 'usuario', mensagem]
    );

    // 2. Buscar as diretrizes do personagem
    const [personagem] = await db.query('SELECT prompt_sistema FROM personagens WHERE id = ?', [personagem_id]);
    if (personagem.length === 0) return res.status(404).json({ error: 'Personagem não encontrado' });

    const systemInstruction = personagem[0].prompt_sistema;

    // 3. Buscar os últimos 20 registros do chat para dar contexto (memória)
    const [historico] = await db.query(
      'SELECT remetente, conteudo FROM historico_mensagens WHERE personagem_id = ? ORDER BY criado_em DESC LIMIT 20',
      [personagem_id]
    );
    
    // Inverter para ficar na ordem cronológica correta
    historico.reverse();

    // 4. Formatar o histórico para o formato que o Gemini exige
    const contents = historico.map(msg => ({
      role: msg.remetente === 'usuario' ? 'user' : 'model',
      parts: [{ text: msg.conteudo }]
    }));

    // 5. Instanciar o modelo com a personalidade injetada
    const model = ai.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      systemInstruction: systemInstruction 
    });

    // 6. Chamar a IA passando o histórico completo estruturado
    const chatSession = model.startChat({ history: contents });
    const result = await chatSession.sendMessage(mensagem);
    const respostaIA = result.response.text();

    // 7. Salvar a resposta da IA no banco
    await db.query(
      'INSERT INTO historico_mensagens (personagem_id, remetente, conteudo) VALUES (?, ?, ?)',
      [personagem_id, 'ia', respostaIA]
    );

    // 8. Responder o Front-end
    res.json({ resposta: respostaIA });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro interno no processamento da IA' });
  }
});

app.listen(process.env.PORT, () => console.log(`Servidor rodando na porta ${process.env.PORT}`));