'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Home() {
  const [personagens, setPersonagens] = useState([]);

  useEffect(() => {
    fetch('http://localhost:3001/api/personagens')
      .then((res) => res.json())
      .then((data) => setPersonagens(data));
  }, []);

  return (
    <main className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold text-center mb-8">Escolha seu Personagem</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {personagens.map((p) => (
          <Link href={`/chat/${p.id}`} key={p.id}>
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 hover:border-purple-500 transition cursor-pointer flex items-center space-x-4">
              <img src={p.avatar_url} alt={p.nome} className="w-16 h-16 rounded-full object-cover" />
              <div>
                <h2 className="text-xl font-bold">{p.nome}</h2>
                <p className="text-sm text-gray-400">Clique para iniciar o chat</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}