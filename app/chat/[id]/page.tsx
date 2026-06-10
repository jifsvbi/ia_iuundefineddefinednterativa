'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';

export default function Chat() {
  const { id } = useParams();
  const [mensagens, setMensagens] = useState([]);
  const [input, setInput] = useState('');
  const [carregando, setCarregando] = useState(false);
  const bottomRef = useRef(null);

  // Carrega o histórico ao entrar na tela
  useEffect(() => {
    fetch(`http://localhost:3001/api/chat/${id}`)
      .then((res) => res.json())
      .then((data) => setMensagens(data));
  }, [id]);

  // Rola a tela para baixo a cada nova mensagem
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensagens, carregando]);

  const enviarMensagem = async (e) => {
    e.preventDefault();
    if (!input.trim() || carregando) return;

    const mensagemUsuario = input;
    setInput('');
    // Adiciona instantaneamente o que o usuário digitou na tela
    setMensagens((prev) => [...prev, { remetente: 'usuario', conteudo: mensagemUsuario }]);
    setCarregando(true);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personagem_id: id, mensagem: mensagemUsuario }),
      });
      const data = await response.json();

      // Adiciona a resposta da IA na tela
      setMensagens((prev) => [...prev, { remetente: 'ia', conteudo: data.resposta }]);
    } catch (error) {
      console.error('Erro ao enviar mensagem', error);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      {/* Área das Mensagens */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {mensagens.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.remetente === 'usuario' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-md p-4 rounded-xl ${msg.remetente === 'usuario' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-200'}`}>
              {msg.conteudo}
            </div>
          </div>
        ))}
        
        {carregando && (
          <div className="flex justify-start">
            <div className="bg-gray-800 text-gray-400 p-4 rounded-xl animate-pulse">
              Digitando...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input de Envio */}
      <form onSubmit={enviarMensagem} className="p-4 bg-gray-900 border-t border-gray-800 flex space-x-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escreva sua mensagem..."
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-purple-500 text-white"
        />
        <button type="submit" className="bg-purple-600 hover:bg-purple-700 px-6 py-2 rounded-lg font-bold transition">
          Enviar
        </button>
      </form>
    </div>
  );
}